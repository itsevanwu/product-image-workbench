"use client";

import { useStudio } from "@/i18n/provider";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { StudioIcon } from "@/components/studio/icon";
import { useProjectArchive } from "./use-project-archive";
import styles from "./studio.module.css";

export function ProjectArchive({ onCreate }: { onCreate: () => void }) {
  const { t, locale } = useStudio();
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
          <h2 id="projects-heading">{t.nav.projects}</h2>
        </div>
        <button
          type="button"
          className="studio-quiet-button"
          onClick={onCreate}
        >
          <StudioIcon name="plus" width="15" height="15" />
          {t.shared.newProject}
        </button>
      </div>
      {(archive.hasProjects || archive.query) && (
        <search aria-label={t.archive.searchLabel}>
          <form
            className={styles.searchForm}
            onSubmit={(event) => {
              event.preventDefault();
              archive.search(draft);
            }}
          >
            <label className="sr-only" htmlFor="project-search">
              {t.archive.searchName}
            </label>
            <input
              type="search"
              id="project-search"
              placeholder={t.archive.searchName}
              value={draft}
              maxLength={100}
              onChange={(event) => setDraft(event.currentTarget.value)}
            />
            <button type="submit" className="studio-quiet-button">
              {t.archive.search}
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
                {t.archive.clear}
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
                  <span>{t.stages[project.stage]}</span>
                </div>
                <div className={styles.projectBody}>
                  <h3>{project.name}</h3>
                  <p>
                    <time dateTime={project.updatedAt}>
                      {new Date(project.updatedAt).toLocaleDateString(locale, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </time>
                    <span>
                      {t.approved(project.approvedCount, project.outputCount)}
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
                ? t.archive.loading
                : archive.error
                  ? t.archive.unavailable
                  : archive.query
                    ? t.archive.noResults
                    : t.archive.empty}
            </h3>
            <p>
              {archive.error
                ? t.archive.check
                : archive.query
                  ? t.archive.tryAgain
                  : t.archive.hint}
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
              {t.shared.reload}
            </button>
          )}
        </div>
      )}
      {archive.projects.length > 0 && (
        <div className={styles.archiveFoot}>
          <span aria-live="polite">
            {archive.loading
              ? t.archive.moreLoading
              : archive.error
                ? t.archive.moreError
                : t.shown(archive.projects.length)}
          </span>
          {archive.nextCursor && (
            <button
              type="button"
              className="studio-quiet-button"
              disabled={archive.loading}
              onClick={archive.nextPage}
            >
              {archive.error ? t.archive.retry : t.archive.more}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
