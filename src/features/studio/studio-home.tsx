"use client";

import { useStudio } from "@/i18n/provider";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { StudioIcon } from "@/components/studio/icon";
import { ProjectArchive } from "./project-archive";
import { ProjectCreate } from "./project-create";
import styles from "./studio.module.css";

const icons = ["frame", "layers", "contact", "check"] as const;

export function StudioHome() {
  const { t, locale } = useStudio();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(
    () => () => document.documentElement.classList.remove("studio-modal-open"),
    [],
  );
  function createProject() {
    dialog.current?.showModal();
    document.documentElement.classList.add("studio-modal-open");
  }
  return (
    <main className={`workbench-width ${styles.home}`}>
      <section aria-labelledby="studio-title" className={styles.hero}>
        <div className={styles.intro}>
          <h1 id="studio-title">
            {t.home.headline}
            <br />
            {t.home.lineTwo}
            <span className={styles.punctuation}>{t.home.period}</span>
          </h1>
          <p>
            {t.home.lead}
            {locale === "zh-CN" && <br className={styles.wideOnly} />}
            {t.home.leadEnd}
          </p>
          <div className={styles.heroActions}>
            <button
              type="button"
              className="studio-button"
              onClick={createProject}
            >
              <StudioIcon name="plus" width="16" height="16" />
              {t.shared.newProject}
            </button>
            <a href="#projects" className={styles.archiveLink}>
              {t.home.archive}{" "}
              <StudioIcon name="arrow" width="16" height="16" />
            </a>
          </div>
        </div>
        <figure className={styles.cover}>
          <Image
            src={`${process.env.NEXT_PUBLIC_WORKBENCH_BASE_PATH ?? ""}/studio/amber-study.webp`}
            alt={t.home.sampleAlt}
            fill
            sizes="(max-width: 720px) 100vw, 55vw"
            preload
            unoptimized
          />
          <figcaption>
            <span>
              <i aria-hidden="true" />
              {t.home.sample}
            </span>
          </figcaption>
        </figure>
      </section>
      <section className={styles.workflow} aria-labelledby="workflow-heading">
        <div className={styles.sectionHead}>
          <div>
            <h2 id="workflow-heading">{t.home.workflow}</h2>
          </div>
          <Link className={styles.guideLink} href="/skills">
            {t.home.guide} <StudioIcon name="outward" width="15" height="15" />
          </Link>
        </div>
        <ol className={styles.steps}>
          {t.home.steps.map(([title, text], index) => (
            <li key={title}>
              <div className={styles.stepTop}>
                <span>0{index + 1}</span>
                <StudioIcon name={icons[index]} width="20" height="20" />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>
      <ProjectArchive onCreate={createProject} />
      <ProjectCreate dialog={dialog} />
    </main>
  );
}
