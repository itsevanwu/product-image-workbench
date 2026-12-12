import { localizeMessage } from "@/i18n/messages";
import { useStudio } from "@/i18n/provider";
import Image from "next/image";
import { imageAccept } from "@/features/main-image/contracts";
import { useState } from "react";
import type { ProjectAction, ProjectDetail } from "../contracts";
import s from "../project.module.css";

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
  const { t, locale } = useStudio();
  const [note, setNote] = useState<string | null>(null);
  const [replacement, setReplacement] = useState<File>();
  const status = p.sourceStatus;
  const busy = ["repairing", "reviewing"].includes(status);
  return (
    <section className={s.panel} aria-labelledby="source-heading">
      <span className={s.eyebrow}>{t.source.reference}</span>
      <h2 id="source-heading" className={s.panelTitle}>
        {t.source.title}
      </h2>
      <div className={s.gallery}>
        <figure className={s.source}>
          <Image
            unoptimized
            width={640}
            height={640}
            src={p.sourceUrl}
            alt={t.sourceAlt(p.name)}
          />
          <figcaption>{t.shared.original}</figcaption>
        </figure>
        {p.baseUrl && p.baseUrl !== p.sourceUrl && (
          <figure className={s.source}>
            <Image
              unoptimized
              width={640}
              height={640}
              src={p.baseUrl}
              alt={t.source.alt}
            />
            <figcaption>{t.shared.repaired}</figcaption>
          </figure>
        )}
      </div>
      <p
        className={s.badge}
        data-tone={status === "ready" ? "positive" : "warning"}
        role="status"
      >
        {t.sourceStatus[status]}
      </p>
      {p.sourceReview && p.sourceReview.findings.length > 0 && (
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
      {p.sourceError && (
        <p className={s.error} role="alert">
          {localizeMessage(p.sourceError, locale)}
        </p>
      )}
      {busy && <p className={s.note}>{t.source.busy}</p>}
      {status === "ready" && <p className={s.note}>{t.source.next}</p>}
      {["uploaded", "repaired"].includes(status) && (
        <button
          type="button"
          disabled={disabled}
          className={s.primary}
          onClick={() => void act({ action: "review-source" })}
        >
          {status === "repaired" ? t.source.compare : t.source.start}
        </button>
      )}
      {status === "repairable" && (
        <div className={s.section}>
          <label htmlFor="repair-note">{t.source.scope}</label>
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
            {t.source.repair}
          </button>
        </div>
      )}
      {status === "retake" && (
        <div className={s.section}>
          <label htmlFor="reshoot">{t.source.reshoot}</label>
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
            {t.source.replace}
          </button>
        </div>
      )}
    </section>
  );
}
