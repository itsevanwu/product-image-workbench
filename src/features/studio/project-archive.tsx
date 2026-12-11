"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { StudioIcon } from "@/components/studio/icon";
import type { ProjectStage } from "@/features/projects/contracts";
import { useProjectArchive } from "./use-project-archive";
import styles from "./studio.module.css";

const stageNames: Record<ProjectStage, string> = {
  source: "原图审核",
  production: "套图制作",
  review: "成片审核",
  delivered: "已交付",
};
const date = new Intl.DateTimeFormat("zh-CN", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
export function ProjectArchive({ onCreate }: { onCreate: () => void }) {
  const [draft, setDraft] = useState("");
  const archive = useProjectArchive();

  return (
    <section
      id="projects"
      className={styles.archive}
      aria-labelledby="projects-heading"
    >
      <div className={styles.sectionHead}>
        <div>
          <span className="studio-kicker">PROJECT ARCHIVE</span>
          <h2 id="projects-heading">项目档案</h2>
        </div>
        <button
          type="button"
          className="studio-quiet-button"
          onClick={onCreate}
        >
          <StudioIcon name="plus" width="15" height="15" />
          新建项目
        </button>
      </div>
      {(archive.hasProjects || archive.query) && (
        <search aria-label="搜索项目档案">
          <form
            className={styles.searchForm}
            onSubmit={(event) => {
              event.preventDefault();
              archive.search(draft);
            }}
          >
            <label className="sr-only" htmlFor="project-search">
              按项目名称搜索
            </label>
            <input
              type="search"
              id="project-search"
              placeholder="按项目名称搜索"
              value={draft}
              maxLength={100}
              onChange={(event) => setDraft(event.currentTarget.value)}
            />
            <button type="submit" className="studio-quiet-button">
              搜索
            </button>
            {(archive.query || draft) && (
              <button
                type="button"
                className={styles.clearSearch}
                onClick={() => {
                  setDraft("");
                  archive.search("");
                }}
              >
                清除
              </button>
            )}
          </form>
        </search>
      )}
      {archive.projects.length > 0 ? (
        <ul className={styles.archiveGrid}>
          {archive.projects.map((project) => (
            <li key={project.id}>
              <Link
                className={styles.projectTile}
                href={`/projects/${encodeURIComponent(project.id)}`}
              >
                <div className={styles.projectPhoto}>
                  <Image
                    src={project.sourceUrl}
                    unoptimized
                    fill
                    sizes="(max-width: 720px) 100vw, 30vw"
                    alt=""
                  />
                  <span>{stageNames[project.stage]}</span>
                </div>
                <div className={styles.projectBody}>
                  <h3>{project.name}</h3>
                  <p>
                    <time dateTime={project.updatedAt}>
                      {date.format(new Date(project.updatedAt))}
                    </time>
                    <span>
                      已确认 {project.approvedCount} / {project.outputCount} 张
                    </span>
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.archiveEmpty}>
          <span className={styles.emptyIcon}>
            <StudioIcon name="folder" width="26" height="26" />
          </span>
          <div aria-live="polite">
            <h3>
              {archive.loading
                ? "正在打开项目档案…"
                : archive.error
                  ? "项目档案暂时无法载入"
                  : archive.query
                    ? "没有找到匹配的项目"
                    : "还没有项目"}
            </h3>
            <p>
              {archive.error
                ? "请检查连接后重新载入。"
                : archive.query
                  ? "试试更短的名称，或清除搜索查看全部项目。"
                  : "项目保存在当前浏览器对应的工作区，可随时回来继续制作。"}
            </p>
          </div>
          {archive.error && (
            <button
              type="button"
              className="studio-quiet-button"
              onClick={() => {
                archive.search(archive.query);
              }}
            >
              重新载入
            </button>
          )}
        </div>
      )}
      {archive.projects.length > 0 && (
        <div className={styles.archiveFoot}>
          <span aria-live="polite">
            {archive.loading
              ? "正在载入更多项目…"
              : archive.error
                ? "下一页暂时无法载入，已显示的项目仍可打开。"
                : `已显示 ${archive.projects.length} 个项目`}
          </span>
          {archive.nextCursor && (
            <button
              type="button"
              className="studio-quiet-button"
              disabled={archive.loading}
              onClick={archive.nextPage}
            >
              {archive.error ? "重试加载" : "加载更多"}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
