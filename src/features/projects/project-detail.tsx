"use client";

import Link from "next/link";
import type { ProjectStage } from "./contracts";
import { useProject } from "./project-client";
import s from "./project.module.css";
import { OutputCard } from "./view/output-card";
import { PurposePicker } from "./view/purpose-picker";
import { SourcePanel } from "./view/source-panel";

const steps: [ProjectStage, string][] = [
  ["source", "原图审核"],
  ["production", "按用途制作"],
  ["review", "成片确认"],
  ["delivered", "交付"],
];

export function ProjectDetailView({ id }: { id: string }) {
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
        ← 返回项目档案
      </Link>
      {connectionError && (
        <p className={s.error} role="alert">
          {connectionError}{" "}
          <button
            type="button"
            className={s.secondary}
            onClick={() => void refresh()}
          >
            重新载入
          </button>
        </p>
      )}
      {!project ? (
        <p role="status">
          {connectionError
            ? "请检查连接，并确认使用创建该项目的浏览器。"
            : "正在打开项目…"}
        </p>
      ) : (
        <>
          <header className={s.header}>
            <span className={s.eyebrow}>PROJECT / 商品摄影项目</span>
            <h1 className={s.title}>{project.name}</h1>
            <p className={s.meta}>
              建于 {new Date(project.createdAt).toLocaleDateString("zh-CN")}
              　·　{project.outputCount} 张成片任务　·　{project.approvedCount}{" "}
              张已确认
            </p>
          </header>
          <ol className={s.steps} aria-label="项目进度">
            {steps.map(([stage, label], i) => {
              const currentIndex = steps.findIndex(
                ([stageKey]) => stageKey === project.stage,
              );
              const isCompleted = i < currentIndex;
              return (
                <li
                  className={s.step}
                  key={stage}
                  aria-current={stage === project.stage ? "step" : undefined}
                  data-completed={isCompleted || undefined}
                >
                  <span className={s.stepIndex}>0{i + 1}</span>
                  <span>{label}</span>
                </li>
              );
            })}
          </ol>
          {error && (
            <p role="alert" className={s.error}>
              {error}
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
                <span className={s.eyebrow}>02 / PRODUCTION</span>
                <h2 className={s.panelTitle}>准备制作</h2>
                <p className={s.note}>
                  基准图通过审核后，即可选择主图、场景图、横幅等用途。每张成片都可以单独审核和交付。
                </p>
              </section>
            )}
          </div>
          {project.outputs.length > 0 && (
            <section className={s.section} aria-labelledby="outputs-heading">
              <span className={s.eyebrow}>03—04 / REVIEW &amp; DELIVERY</span>
              <h2 id="outputs-heading" className={s.panelTitle}>
                核对成片与交付
              </h2>
              <p className={s.subtitle}>
                对照商品原图核对外观、文字和用途，逐张确认后即可下载。
              </p>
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
