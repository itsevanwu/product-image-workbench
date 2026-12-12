import { skillText } from "@/i18n/skills";
import { localizeMessage } from "@/i18n/messages";
import { useStudio } from "@/i18n/provider";
import Image from "next/image";
import { CompareImages } from "./compare-images";
import type { ProjectOutput } from "../contracts";
import s from "../project.module.css";
import type { Act } from "./source-panel";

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
  const { t, locale } = useStudio();
  const { id, label } = skillText(o.skill, locale);
  const image = o.imageUrl;
  const canDecide =
    o.status === "reviewed" && o.review && o.decision !== "approved";
  const canRegenerate =
    o.status === "generation-error" ||
    o.decision === "rejected" ||
    (o.decision === "pending" && o.review?.verdict === "reject");
  return (
    <article className={s.card} aria-label={label}>
      {image && (
        <Image
          unoptimized
          width={900}
          height={900}
          className={s.preview}
          src={image}
          alt={t.preview(label)}
          loading="lazy"
        />
      )}
      <h3>{label}</h3>
      <p className={s.meta}>
        {o.skill.size.replace("x", " × ")} · {t.outputStatus[o.status]}
      </p>
      {image && (
        <CompareImages source={source} candidate={image} name={label} />
      )}
      {o.error && (
        <p className={s.error} role="alert">
          {localizeMessage(o.error, locale)}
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
            {t.verdicts[o.review.verdict]}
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
        </div>
      )}
      {canDecide && (
        <div className={s.section}>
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
                })
              }
            >
              {o.review?.verdict === "reject"
                ? t.output.override
                : t.output.approve}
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
                  })
                }
              >
                {t.output.reject}
              </button>
            )}
          </div>
        </div>
      )}
      {o.decision !== "pending" && (
        <p className={s.note}>
          {o.decision === "approved" ? t.output.approved : t.output.rejected}
          {o.decidedAt && ` · ${new Date(o.decidedAt).toLocaleString(locale)}`}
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
            {t.output.regenerate}
          </button>
        )}
        {o.status === "review-error" && (
          <button
            type="button"
            className={s.secondary}
            disabled={disabled}
            onClick={() => void act({ action: "retry-review", skillId: id })}
          >
            {t.output.retry}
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
              })
            }
          >
            {t.output.revoke}
          </button>
        )}
        {o.decision === "approved" && o.downloadUrl && (
          <a className={s.download} href={o.downloadUrl} download>
            {t.output.download}
          </a>
        )}
      </div>
    </article>
  );
}
