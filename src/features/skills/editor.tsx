"use client";

import { Button } from "@heroui/react";
import { useEffect, useState } from "react";
import Markdown from "react-markdown";
import { maxSkillMarkdownLength, type SkillView } from "./contracts";
import styles from "./editor.module.css";

type SkillList = { skills: SkillView[]; editable: boolean };
const skillApi = `${process.env.NEXT_PUBLIC_WORKBENCH_BASE_PATH ?? ""}/api/skills`;

async function loadSkills(signal?: AbortSignal): Promise<SkillList> {
  const response = await fetch(skillApi, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("载入失败");
  return response.json();
}

export function SkillEditor() {
  const [data, setData] = useState<SkillList>();
  const [activeId, setActiveId] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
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

  const selected =
    data?.skills.find(({ id }) => id === activeId) ?? data?.skills[0];
  const markdown = selected ? (drafts[selected.id] ?? selected.markdown) : "";
  const hasChanges = selected && markdown !== selected.markdown;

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
    if (!selected || !data?.editable || !hasChanges || saving) return;
    setSaving(true);
    setNotice(undefined);
    try {
      const response = await fetch(skillApi, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: selected.id,
          revision: selected.revision,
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
      const skill = body.skill as SkillView;
      setData({
        ...data,
        skills: data.skills.map((entry) =>
          entry.id === skill.id ? skill : entry,
        ),
      });
      setDrafts((previous) =>
        Object.fromEntries(
          Object.entries(previous).filter(([id]) => id !== skill.id),
        ),
      );
      setEditing(false);
      setNotice({ message: `已保存 v${skill.version}，下次调用生效。` });
    } catch {
      setNotice({ message: "暂时无法保存，草稿已保留。", error: true });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="workbench-width workbench-page">
      <div className="workbench-title">
        <div>
          <h1>Skill 管理</h1>
          <p>每个 Skill 是一份 Markdown 文档，保存后用于下一次模型调用。</p>
        </div>
      </div>
      {!selected &&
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
      {selected && (
        <div className={styles.layout}>
          <aside className={styles.list} aria-label="正在使用的 Skill">
            {data?.skills.map((skill) => (
              <button
                key={skill.id}
                type="button"
                aria-current={selected.id === skill.id ? "true" : undefined}
                className={styles.skillButton}
                disabled={saving}
                onClick={() => {
                  setActiveId(skill.id);
                  setEditing(false);
                  setNotice(undefined);
                }}
              >
                <span>{skill.label}</span>
                <span>v{skill.version}</span>
              </button>
            ))}
          </aside>
          <form
            key={selected.id}
            className={styles.editor}
            aria-label={selected.label}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <div className={styles.heading}>
              <p>
                {selected.description} <span>v{selected.version}</span>
              </p>
              {data?.editable && (
                <div className={styles.actions}>
                  <Button
                    type="button"
                    variant="outline"
                    isDisabled={saving}
                    onPress={() => setEditing(!editing)}
                  >
                    {editing ? "预览" : "编辑 Markdown"}
                  </Button>
                  {(editing || hasChanges) && (
                    <Button
                      type="submit"
                      className="workbench-primary"
                      isDisabled={saving || !hasChanges || !markdown.trim()}
                    >
                      {saving ? "正在处理…" : "保存修改"}
                    </Button>
                  )}
                </div>
              )}
            </div>
            {!data?.editable && (
              <p className={styles.readOnly}>在本地 dev 可以编辑 Skill。</p>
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
            {editing ? (
              <textarea
                aria-label="Skill Markdown 正文"
                className={styles.markdownInput}
                value={markdown}
                maxLength={maxSkillMarkdownLength}
                readOnly={saving}
                spellCheck={false}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setDrafts((previous) => ({
                    ...previous,
                    [selected.id]: value,
                  }));
                  setNotice(undefined);
                }}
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
