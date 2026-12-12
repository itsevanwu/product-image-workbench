"use client";

import { localizeMessage } from "@/i18n/messages";
import { useStudio } from "@/i18n/provider";
import Link from "next/link";
import type { ProjectStage } from "./contracts";
import { useProject } from "./project-client";
import s from "./project.module.css";
import { OutputCard } from "./view/output-card";
import { PurposePicker } from "./view/purpose-picker";
import { SourcePanel } from "./view/source-panel";

const steps: ProjectStage[] = ["source", "production", "review", "delivered"];

export function ProjectLoading() {
  const { t } = useStudio();
  return (
    <main className="workbench-width" aria-busy="true">
      {t.shared.open}
    </main>
  );
}

export function ProjectDetailView({ id }: { id: string }) {
  const { t, locale } = useStudio();
  const {
    project,
    error,
    connectionError,
    refresh,
    submitting,
    perform,
    replaceSource,
  } = useProject(id);
  return (
    <main className={s.page}>
      <Link href="/#projects" className={s.back}>
        {t.project.back}
      </Link>
      {connectionError && (
        <p className={s.error} role="alert">
          {localizeMessage(connectionError, locale)}{" "}
          <button
            type="button"
            className={s.secondary}
            onClick={() => void refresh()}
          >
            {t.shared.reload}
          </button>
        </p>
      )}
      {!project ? (
        <p role="status">{connectionError ? t.project.hint : t.shared.open}</p>
      ) : (
        <>
          <header className={s.header}>
            <span className={s.eyebrow}>{t.project.title}</span>
            <h1 className={s.title}>{project.name}</h1>
            <p className={s.meta}>
              {t.summary(
                new Date(project.createdAt).toLocaleDateString(locale),
                project.outputCount,
                project.approvedCount,
              )}
            </p>
          </header>
          <ol className={s.steps} aria-label={t.project.progress}>
            {steps.map((stage, i) => {
              const currentIndex = steps.indexOf(project.stage);
              const isCompleted = i < currentIndex;
              return (
                <li
                  className={s.step}
                  key={stage}
                  aria-current={stage === project.stage ? "step" : undefined}
                  data-completed={isCompleted || undefined}
                >
                  <span className={s.stepIndex}>0{i + 1}</span>
                  <span>{t.steps[stage]}</span>
                </li>
              );
            })}
          </ol>
          {error && (
            <p role="alert" className={s.error}>
              {localizeMessage(error, locale)}
            </p>
          )}
          <div className={s.layout}>
            <SourcePanel
              key={project.sourceUrl}
              replaceSource={replaceSource}
              project={project}
              disabled={submitting}
              act={perform}
            />
            {project.sourceStatus === "ready" ? (
              <PurposePicker
                project={project}
                disabled={submitting}
                act={perform}
              />
            ) : (
              <section className={s.panel}>
                <span className={s.eyebrow}>{t.shared.production}</span>
                <h2 className={s.panelTitle}>{t.project.ready}</h2>
                <p className={s.note}>{t.project.next}</p>
              </section>
            )}
          </div>
          {project.outputs.length > 0 && (
            <section className={s.section} aria-labelledby="outputs-heading">
              <span className={s.eyebrow}>{t.project.outputs}</span>
              <h2 id="outputs-heading" className={s.panelTitle}>
                {t.project.review}
              </h2>
              <p className={s.subtitle}>{t.project.compare}</p>
              <div className={s.gallery}>
                {project.outputs.map((o) => (
                  <OutputCard
                    key={`${o.skill.id}-${o.version}`}
                    source={project.sourceUrl}
                    output={o}
                    disabled={submitting}
                    act={perform}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
