import Image from "next/image";
import { CompareImages } from "./compare-images";
import { useState } from "react";
import type { ProjectOutput } from "../contracts";
import s from "../project.module.css";
import type { Act } from "./source-panel";

const statuses = {
  queued: "等待制作",
  generating: "正在生成",
  reviewing: "正在终审",
  reviewed: "终审完成",
  "generation-error": "生成中断",
  "review-error": "终审中断",
} as const;
const verdicts = {
  pass: "模型审核通过",
  manual: "模型提示人工核对",
  reject: "模型建议退回",
} as const;

export function OutputCard({
  output: o,
  source,
  disabled,
  act,
}: {
  output: ProjectOutput;
  source: string;
  disabled: boolean;
  act: Act;
}) {
  const [note, setNote] = useState(o.note ?? "");
  const id = o.skill.id;
  const image = o.imageUrl;
  const canDecide =
    o.status === "reviewed" && o.review && o.decision !== "approved";
  const canRegenerate =
    o.status === "generation-error" ||
    o.decision === "rejected" ||
    o.review?.verdict === "reject";
  return (
    <article className={s.card} aria-label={o.skill.label}>
      {image && (
        <Image
          unoptimized
          width={900}
          height={900}
          className={s.preview}
          src={image}
          alt={`${o.skill.label}预览`}
          loading="lazy"
        />
      )}
      <h3>{o.skill.label}</h3>
      <p className={s.meta}>
        {o.skill.size.replace("x", " × ")} · {statuses[o.status]}
      </p>
      {image && (
        <CompareImages source={source} candidate={image} name={o.skill.label} />
      )}
      {o.error && (
        <p className={s.error} role="alert">
          {o.error}
        </p>
      )}
      {o.review && (
        <div>
          <strong
            className={s.badge}
            data-tone={
              o.review.verdict === "pass"
                ? "positive"
                : o.review.verdict === "reject"
                  ? "negative"
                  : "warning"
            }
          >
            {verdicts[o.review.verdict]}
          </strong>
          {o.review.findings.length > 0 && (
            <ul className={s.findings}>
              {o.review.findings.map((f) => (
                <li key={`${f.location}-${f.evidence}-${f.suggestion}`}>
                  <strong>{f.location}</strong>
                  <p>{f.evidence}</p>
                  <p>{f.suggestion}</p>
                </li>
              ))}
            </ul>
          )}
          <p className={s.meta}>
            {o.review.skill.label} · v{o.review.skill.version}
          </p>
        </div>
      )}
      {canDecide && o.review?.verdict !== "reject" && (
        <div className={s.section}>
          <label htmlFor={`decision-${id}`}>人工核对记录（选填）</label>
          <textarea
            id={`decision-${id}`}
            maxLength={500}
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="例如：颜色与商标已与原图核对。"
          />
          <div className={s.actions}>
            <button
              type="button"
              className={s.primary}
              disabled={disabled}
              onClick={() =>
                void act({
                  action: "approve",
                  skillId: id,
                  expectedVersion: o.version,
                  note: note.trim(),
                })
              }
            >
              确认可交付
            </button>
            {o.decision !== "rejected" && (
              <button
                type="button"
                className={s.secondary}
                disabled={disabled}
                onClick={() =>
                  void act({
                    action: "reject",
                    skillId: id,
                    expectedVersion: o.version,
                    note: note.trim(),
                  })
                }
              >
                退回此图
              </button>
            )}
          </div>
        </div>
      )}
      {o.decision !== "pending" && (
        <p className={s.note}>
          {o.decision === "approved" ? "人工已确认交付" : "人工已退回"}
          {o.decidedAt && ` · ${new Date(o.decidedAt).toLocaleString("zh-CN")}`}
          {o.note && ` · ${o.note}`}
        </p>
      )}
      <div className={s.actions}>
        {canRegenerate && (
          <button
            type="button"
            className={s.secondary}
            disabled={disabled}
            onClick={() =>
              void act({ action: "retry-generation", skillId: id })
            }
          >
            重新生成此图
          </button>
        )}
        {o.status === "review-error" && (
          <button
            type="button"
            className={s.secondary}
            disabled={disabled}
            onClick={() => void act({ action: "retry-review", skillId: id })}
          >
            仅重试终审
          </button>
        )}
        {o.decision === "approved" && (
          <button
            type="button"
            className={s.secondary}
            disabled={disabled}
            onClick={() =>
              void act({
                action: "reject",
                skillId: id,
                expectedVersion: o.version,
                note: note.trim(),
              })
            }
          >
            撤回交付
          </button>
        )}
        {o.decision === "approved" && o.downloadUrl && (
          <a className={s.download} href={o.downloadUrl} download>
            下载交付图
          </a>
        )}
      </div>
    </article>
  );
}
