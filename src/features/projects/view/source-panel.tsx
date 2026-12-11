import Image from "next/image";
import { imageAccept } from "@/features/main-image/contracts";
import { useState } from "react";
import type { ProjectAction, ProjectDetail, SourceStatus } from "../contracts";
import s from "../project.module.css";

const sourceLabels: Record<SourceStatus, string> = {
  uploaded: "待审核",
  reviewing: "正在审核",
  repairable: "可以修复",
  retake: "需要补拍",
  repairing: "正在修复",
  repaired: "待对照复审",
  ready: "基准图已就绪",
};

export type Act = (value: ProjectAction) => Promise<void>;

export function SourcePanel({
  project: p,
  disabled,
  act,
  replaceSource,
}: {
  project: ProjectDetail;
  disabled: boolean;
  act: Act;
  replaceSource: (file: File) => Promise<void>;
}) {
  const [note, setNote] = useState<string | null>(null);
  const [replacement, setReplacement] = useState<File>();
  const status = p.sourceStatus;
  const busy = ["repairing", "reviewing"].includes(status);
  return (
    <section className={s.panel} aria-labelledby="source-heading">
      <span className={s.eyebrow}>01 / SOURCE</span>
      <h2 id="source-heading" className={s.panelTitle}>
        核对商品基准图
      </h2>
      <div className={s.gallery}>
        <figure className={s.source}>
          <Image
            unoptimized
            width={640}
            height={640}
            src={p.sourceUrl}
            alt={`${p.name}的商品原图`}
          />
          <figcaption>商品原图</figcaption>
        </figure>
        {p.baseUrl && p.baseUrl !== p.sourceUrl && (
          <figure className={s.source}>
            <Image
              unoptimized
              width={640}
              height={640}
              src={p.baseUrl}
              alt="修复后供对照审核的商品基准图"
            />
            <figcaption>修复版本</figcaption>
          </figure>
        )}
      </div>
      <p
        className={s.badge}
        data-tone={status === "ready" ? "positive" : "warning"}
        role="status"
      >
        {sourceLabels[status]}
      </p>
      {p.sourceReview && (
        <div>
          <p className={s.meta}>
            {p.sourceReview.skill.label} · v{p.sourceReview.skill.version}
          </p>
          {p.sourceReview.findings.length > 0 && (
            <ul className={s.findings}>
              {p.sourceReview.findings.map((f) => (
                <li key={`${f.location}-${f.reason}-${f.suggestion}`}>
                  <strong>{f.location}</strong>
                  <p>{f.reason}</p>
                  <p>{f.suggestion}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {p.sourceError && (
        <p className={s.error} role="alert">
          {p.sourceError}
        </p>
      )}
      {busy && (
        <p className={s.note}>处理进度会保存在项目中，可以离开后回来查看。</p>
      )}
      {status === "ready" && (
        <p className={s.note}>
          后续成片会用这件商品作对照。请继续选择要制作的用途。
        </p>
      )}
      {["uploaded", "repaired"].includes(status) && (
        <button
          type="button"
          disabled={disabled}
          className={s.primary}
          onClick={() => void act({ action: "review-source" })}
        >
          {status === "repaired" ? "对照原图复审" : "开始原图审核"}
        </button>
      )}
      {status === "repairable" && (
        <div className={s.section}>
          <label htmlFor="repair-note">确认修复范围</label>
          <textarea
            id="repair-note"
            rows={3}
            maxLength={1200}
            value={note ?? p.repairNote ?? ""}
            onChange={(e) => setNote(e.target.value)}
          />
          <button
            type="button"
            className={s.primary}
            disabled={disabled || !(note ?? p.repairNote)?.trim()}
            onClick={() =>
              void act({
                action: "repair-source",
                note: (note ?? p.repairNote ?? "").trim(),
              })
            }
          >
            按说明修复
          </button>
        </div>
      )}
      {status === "retake" && (
        <div className={s.section}>
          <label htmlFor="reshoot">
            按审核意见补拍并替换原图，项目名称会保留。
          </label>
          <input
            type="file"
            id="reshoot"
            accept={imageAccept}
            onChange={(e) => setReplacement(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={disabled || !replacement}
            className={s.secondary}
            onClick={() => replacement && void replaceSource(replacement)}
          >
            换用补拍照片
          </button>
        </div>
      )}
    </section>
  );
}
