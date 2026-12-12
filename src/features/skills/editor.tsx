"use client";

import { skillText } from "@/i18n/skills";
import { localizeMessage } from "@/i18n/messages";
import { guideText } from "./guide-text";
import { useStudio } from "@/i18n/provider";
import { Button } from "@heroui/react";
import { useEffect, useState } from "react";
import Markdown from "react-markdown";
import {
  aspectRatios,
  type GenerationSkill,
  type GenerationSkillFields,
  maxSkillDescriptionLength,
  maxSkillLabelLength,
  type ProductImageSize,
  productImageSizes,
} from "@/features/product-images/contracts";
import { maxSkillMarkdownLength, type SkillView } from "./contracts";
import styles from "./editor.module.css";

type SkillList = {
  skills: SkillView[];
  generationSkills: GenerationSkill[];
  editable: boolean;
};
type SkillDraft = Partial<GenerationSkillFields>;
const newSkillId = "new-generation-skill";
const blankDraft: GenerationSkillFields = {
  label: "",
  description: "",
  size: "1024x1024",
  enabled: true,
  markdown: "",
};
const skillApi = `${process.env.NEXT_PUBLIC_WORKBENCH_BASE_PATH ?? ""}/api/skills`;

async function loadSkills(signal?: AbortSignal): Promise<SkillList> {
  const response = await fetch(skillApi, { signal, cache: "no-store" });
  if (!response.ok) throw new Error();
  return response.json();
}

export function SkillEditor() {
  const { t, locale } = useStudio();
  const [data, setData] = useState<SkillList>();
  const [activeId, setActiveId] = useState("");
  const [drafts, setDrafts] = useState<Record<string, SkillDraft>>({});
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    message: string;
    error?: boolean;
    reload?: boolean;
  }>();

  useEffect(() => {
    const controller = new AbortController();
    void loadSkills(controller.signal)
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) {
          setNotice({
            message: "暂时无法载入 Skill。",
            error: true,
            reload: true,
          });
        }
      });
    return () => controller.abort();
  }, []);

  const creating = activeId === newSkillId;
  const generation = data?.generationSkills.find(({ id }) => id === activeId);
  const selected = creating
    ? undefined
    : (generation ??
      data?.skills.find(({ id }) => id === activeId) ??
      data?.skills[0]);
  const draftId = creating ? newSkillId : (selected?.id ?? "");
  const draft = drafts[draftId];
  const display = selected && skillText(selected, locale);
  const original = {
    ...blankDraft,
    ...(generation && skillText(generation, locale)),
    markdown: selected ? guideText(selected, locale) : "",
  };
  const fields = { ...original, ...draft };
  const { markdown } = fields;
  const hasChanges = creating || Boolean(draft && Object.keys(draft).length);
  const editingDocument = creating || editing;
  const canSave =
    hasChanges &&
    markdown.trim() &&
    (!(creating || generation) ||
      (fields.label.trim() && fields.description.trim()));

  function updateDraft(changes: Partial<GenerationSkillFields>) {
    // A translation is a view of the shared rule. Only persist edited fields.
    setDrafts((previous) => {
      const next = { ...previous[draftId], ...changes };
      for (const key of Object.keys(changes) as (keyof SkillDraft)[]) {
        if (changes[key] === original[key]) delete next[key];
      }
      return { ...previous, [draftId]: next };
    });
    setNotice(undefined);
  }

  function select(id: string) {
    setActiveId(id);
    setEditing(false);
    setNotice(undefined);
  }

  async function reload() {
    setSaving(true);
    setNotice(undefined);
    try {
      const latest = await loadSkills();
      setData(latest);
      if (selected) {
        setDrafts((previous) =>
          Object.fromEntries(
            Object.entries(previous).filter(([id]) => id !== selected.id),
          ),
        );
      }
    } catch {
      setNotice({ message: "暂时无法载入 Skill。", error: true, reload: true });
    } finally {
      setSaving(false);
    }
  }

  async function save() {
    if ((!selected && !creating) || !data?.editable || !canSave || saving)
      return;
    setSaving(true);
    setNotice(undefined);
    try {
      const details =
        creating || generation
          ? {
              label: draft?.label ?? generation?.label,
              description: draft?.description ?? generation?.description,
              size: fields.size,
              enabled: fields.enabled,
            }
          : {};
      const response = await fetch(skillApi, {
        method: creating ? "POST" : "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...(selected && { id: selected.id, revision: selected.revision }),
          ...details,
          markdown: draft?.markdown ?? selected?.markdown,
        }),
      });
      const body = await response.json();
      if (!response.ok) {
        setNotice({
          message: body.error || "保存失败，请重试。",
          error: true,
          reload: response.status === 409,
        });
        return;
      }
      const skill = body.skill as SkillView | GenerationSkill;
      setData(
        "size" in skill
          ? {
              ...data,
              generationSkills: creating
                ? [...data.generationSkills, skill]
                : data.generationSkills.map((entry) =>
                    entry.id === skill.id ? skill : entry,
                  ),
            }
          : {
              ...data,
              skills: data.skills.map((entry) =>
                entry.id === skill.id ? skill : entry,
              ),
            },
      );
      setDrafts((previous) =>
        Object.fromEntries(
          Object.entries(previous).filter(([id]) => id !== draftId),
        ),
      );
      setActiveId(skill.id);
      setEditing(false);
      setNotice({ message: "已保存，下次调用生效。" });
    } catch {
      setNotice({ message: "暂时无法保存，草稿已保留。", error: true });
    } finally {
      setSaving(false);
    }
  }

  function skillButton(skill: SkillView | GenerationSkill) {
    return (
      <button
        key={skill.id}
        type="button"
        aria-current={selected?.id === skill.id ? "true" : undefined}
        className={styles.skillButton}
        disabled={saving}
        onClick={() => select(skill.id)}
      >
        <span>{skillText(skill, locale).label}</span>
        {"enabled" in skill && !skill.enabled && (
          <span>{t.guide.disabled}</span>
        )}
      </button>
    );
  }

  return (
    <main className="workbench-width workbench-page">
      <div className="workbench-title">
        <div>
          <h1>{t.nav.guide}</h1>
          <p>{t.guide.description}</p>
        </div>
      </div>
      {!selected &&
        !creating &&
        (notice ? (
          <div className="workbench-error" role="alert">
            {localizeMessage(notice.message, locale)}
            <Button variant="outline" onPress={() => void reload()}>
              {t.shared.reload}
            </Button>
          </div>
        ) : (
          <p className="workbench-progress" role="status">
            {t.guide.loading}
          </p>
        ))}
      {data && (selected || creating) && (
        <div className={styles.layout}>
          <aside className={styles.list} aria-label={t.guide.list}>
            <section aria-labelledby="review-skills">
              <h2 id="review-skills">{t.guide.review}</h2>
              {data.skills.map(skillButton)}
            </section>
            <section aria-labelledby="generation-skills">
              <h2 id="generation-skills">{t.guide.shots}</h2>
              {data.generationSkills.map(skillButton)}
              {data.editable && (
                <button
                  type="button"
                  className={`${styles.skillButton} ${styles.addSkillButton}`}
                  aria-current={creating || undefined}
                  disabled={saving}
                  onClick={() => select(newSkillId)}
                >
                  <span>+ {t.guide.new}</span>
                </button>
              )}
            </section>
          </aside>
          <form
            key={draftId}
            className={styles.editor}
            aria-label={display?.label ?? t.guide.new}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <div className={styles.heading}>
              {selected ? (
                <div>
                  <h2>{display?.label}</h2>
                  {generation && (
                    <p>
                      {aspectRatios[generation.size]} ·{" "}
                      {generation.enabled ? t.guide.enabled : t.guide.disabled}
                    </p>
                  )}
                </div>
              ) : (
                <h2>{t.guide.new}</h2>
              )}
              {data.editable && (
                <div className={styles.actions}>
                  {!creating && (
                    <Button
                      type="button"
                      variant="outline"
                      isDisabled={saving}
                      onPress={() => setEditing(!editing)}
                    >
                      {editing
                        ? t.guide.preview
                        : generation
                          ? t.guide.edit
                          : t.guide.markdown}
                    </Button>
                  )}
                  {(editingDocument || hasChanges) && (
                    <Button
                      type="submit"
                      className="workbench-primary"
                      isDisabled={saving || !canSave}
                    >
                      {saving
                        ? t.guide.saving
                        : creating
                          ? t.guide.add
                          : t.guide.save}
                    </Button>
                  )}
                </div>
              )}
            </div>
            {editingDocument && (
              <p className={styles.readOnly}>{t.guide.shared}</p>
            )}
            {!data.editable && (
              <p className={styles.readOnly}>{t.guide.readOnly}</p>
            )}
            {notice && (
              <div
                className={notice.error ? "workbench-error" : styles.saved}
                role={notice.error ? "alert" : "status"}
              >
                {localizeMessage(notice.message, locale)}
                {notice.reload && (
                  <Button variant="outline" onPress={() => void reload()}>
                    {t.shared.reload}
                  </Button>
                )}
              </div>
            )}
            {editingDocument && (creating || generation) && (
              <fieldset className={styles.metadata} disabled={saving}>
                <label>
                  {t.guide.name}
                  <input
                    value={fields.label}
                    maxLength={maxSkillLabelLength}
                    required
                    onChange={(event) =>
                      updateDraft({ label: event.currentTarget.value })
                    }
                  />
                </label>
                <label>
                  {t.guide.purpose}
                  <input
                    value={fields.description}
                    maxLength={maxSkillDescriptionLength}
                    required
                    onChange={(event) =>
                      updateDraft({ description: event.currentTarget.value })
                    }
                  />
                </label>
                <label>
                  {t.guide.ratio}
                  <select
                    value={fields.size}
                    onChange={(event) =>
                      updateDraft({
                        size: event.currentTarget.value as ProductImageSize,
                      })
                    }
                  >
                    {productImageSizes.map((size) => (
                      <option key={size} value={size}>
                        {aspectRatios[size]} · {size.replace("x", " × ")}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={styles.enabled}>
                  <input
                    type="checkbox"
                    checked={fields.enabled}
                    onChange={(event) =>
                      updateDraft({ enabled: event.currentTarget.checked })
                    }
                  />
                  {t.guide.use}
                </label>
              </fieldset>
            )}
            {editingDocument ? (
              <textarea
                aria-label={t.guide.body}
                className={styles.markdownInput}
                value={markdown}
                maxLength={maxSkillMarkdownLength}
                readOnly={saving}
                spellCheck={false}
                onChange={(event) =>
                  updateDraft({ markdown: event.currentTarget.value })
                }
              />
            ) : (
              <div className={styles.document}>
                <Markdown skipHtml disallowedElements={["img"]}>
                  {markdown}
                </Markdown>
              </div>
            )}
          </form>
        </div>
      )}
    </main>
  );
}
