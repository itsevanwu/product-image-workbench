"use client";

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
type SkillDraft = Pick<GenerationSkillFields, "markdown"> &
  Partial<GenerationSkillFields>;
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
  if (!response.ok) throw new Error("载入失败");
  return response.json();
}

export function SkillEditor() {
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
  const fields = { ...blankDraft, ...generation, ...draft };
  const markdown = draft?.markdown ?? selected?.markdown ?? "";
  const hasChanges =
    creating ||
    Boolean(
      draft &&
        selected &&
        (markdown !== selected.markdown ||
          (generation &&
            (fields.label !== generation.label ||
              fields.description !== generation.description ||
              fields.size !== generation.size ||
              fields.enabled !== generation.enabled))),
    );
  const editingDocument = creating || editing;
  const canSave =
    hasChanges &&
    markdown.trim() &&
    (!(creating || generation) ||
      (fields.label.trim() && fields.description.trim()));

  function updateDraft(changes: Partial<GenerationSkillFields>) {
    setDrafts((previous) => ({
      ...previous,
      [draftId]: {
        ...(previous[draftId] ?? { markdown: selected?.markdown ?? "" }),
        ...changes,
      },
    }));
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
              label: fields.label,
              description: fields.description,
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
          markdown,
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
      setNotice({ message: `已保存 v${skill.version}，下次调用生效。` });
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
        <span>{skill.label}</span>
        <span>
          {"enabled" in skill && !skill.enabled
            ? "已停用"
            : `v${skill.version}`}
        </span>
      </button>
    );
  }

  return (
    <main className="workbench-width workbench-page">
      <div className="workbench-title">
        <div>
          <span className="studio-kicker">STUDIO GUIDE</span>
          <h1>制作指南</h1>
          <p>查阅原图审核、修复与各类成片使用的制作说明。</p>
        </div>
      </div>
      {!selected &&
        !creating &&
        (notice ? (
          <div className="workbench-error" role="alert">
            {notice.message}
            <Button variant="outline" onPress={() => void reload()}>
              重新载入
            </Button>
          </div>
        ) : (
          <p className="workbench-progress" role="status">
            正在载入 Skill…
          </p>
        ))}
      {data && (selected || creating) && (
        <div className={styles.layout}>
          <aside className={styles.list} aria-label="Skill 列表">
            <section aria-labelledby="review-skills">
              <h2 id="review-skills">审核与修复</h2>
              {data.skills.map(skillButton)}
            </section>
            <section aria-labelledby="generation-skills">
              <h2 id="generation-skills">商品套图</h2>
              {data.generationSkills.map(skillButton)}
              {data.editable && (
                <button
                  type="button"
                  className={`${styles.skillButton} ${styles.addSkillButton}`}
                  aria-current={creating || undefined}
                  disabled={saving}
                  onClick={() => select(newSkillId)}
                >
                  <span>+ 新增生成 Skill</span>
                </button>
              )}
            </section>
          </aside>
          <form
            key={draftId}
            className={styles.editor}
            aria-label={selected?.label ?? "新增生成 Skill"}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <div className={styles.heading}>
              {selected ? (
                <p>
                  {selected.description} <span>v{selected.version}</span>
                  {generation && (
                    <span>
                      {" "}
                      · {aspectRatios[generation.size]} ·{" "}
                      {generation.enabled ? "已启用" : "已停用"}
                    </span>
                  )}
                </p>
              ) : (
                <h2>新增生成 Skill</h2>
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
                        ? "预览"
                        : generation
                          ? "编辑 Skill"
                          : "编辑 Markdown"}
                    </Button>
                  )}
                  {(editingDocument || hasChanges) && (
                    <Button
                      type="submit"
                      className="workbench-primary"
                      isDisabled={saving || !canSave}
                    >
                      {saving
                        ? "正在处理…"
                        : creating
                          ? "新增 Skill"
                          : "保存修改"}
                    </Button>
                  )}
                </div>
              )}
            </div>
            {!data.editable && (
              <p className={styles.readOnly}>此环境提供规则预览，编辑功能在本地开发环境开放。</p>
            )}
            {notice && (
              <div
                className={notice.error ? "workbench-error" : styles.saved}
                role={notice.error ? "alert" : "status"}
              >
                {notice.message}
                {notice.reload && (
                  <Button variant="outline" onPress={() => void reload()}>
                    重新载入
                  </Button>
                )}
              </div>
            )}
            {editingDocument && (creating || generation) && (
              <fieldset className={styles.metadata} disabled={saving}>
                <label>
                  名称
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
                  用途说明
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
                  画幅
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
                  参与套图生成
                </label>
              </fieldset>
            )}
            {editingDocument ? (
              <textarea
                aria-label="Skill Markdown 正文"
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
