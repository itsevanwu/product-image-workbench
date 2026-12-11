"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { StudioIcon } from "@/components/studio/icon";
import { ProjectArchive } from "./project-archive";
import { ProjectCreate } from "./project-create";
import styles from "./studio.module.css";

const steps = [
  {
    icon: "frame",
    title: "原图审核",
    text: "检查主体、标识与材质，确认商品基准图。",
  },
  {
    icon: "layers",
    title: "按用途出图",
    text: "选择主图、场景、横幅或社媒素材。",
  },
  {
    icon: "contact",
    title: "成片核对",
    text: "对照原图与终审意见，逐张检查细节。",
  },
  {
    icon: "check",
    title: "确认交付",
    text: "人工确认保留的成片，下载最终文件。",
  },
] as const;

export function StudioHome() {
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
          <span className={styles.overline}>
            <span aria-hidden="true" /> CREATIVE WORKSPACE
          </span>
          <h1 id="studio-title">
            从一张原图，
            <br />
            到一组成片<span className={styles.punctuation}>。</span>
          </h1>
          <p>
            在同一个项目里审核原图、生成套图，
            <br className={styles.wideOnly} />
            为每个渠道挑选可以交付的商品影像。
          </p>
          <div className={styles.heroActions}>
            <button
              type="button"
              className="studio-button"
              onClick={createProject}
            >
              <StudioIcon name="plus" width="16" height="16" />
              新建项目
            </button>
            <a href="#projects" className={styles.archiveLink}>
              查看项目档案 <StudioIcon name="arrow" width="16" height="16" />
            </a>
          </div>
        </div>
        <figure className={styles.cover}>
          <Image
            src={`${process.env.NEXT_PUBLIC_WORKBENCH_BASE_PATH ?? ""}/studio/amber-study.webp`}
            alt="暖色摄影棚中，琥珀色香水瓶立在石台上。"
            fill
            sizes="(max-width: 720px) 100vw, 55vw"
            preload
            unoptimized
          />
          <figcaption>
            <span>
              <i aria-hidden="true" />
              工作室样片
            </span>
            <b>STUDY N° 01</b>
          </figcaption>
        </figure>
      </section>
      <section className={styles.workflow} aria-labelledby="workflow-heading">
        <div className={styles.sectionHead}>
          <div>
            <span className="studio-kicker">THE WORKFLOW</span>
            <h2 id="workflow-heading">制作流程</h2>
          </div>
          <Link className={styles.guideLink} href="/skills">
            查看制作指南 <StudioIcon name="outward" width="15" height="15" />
          </Link>
        </div>
        <ol className={styles.steps}>
          {steps.map((step, index) => (
            <li key={step.title}>
              <div className={styles.stepTop}>
                <span>0{index + 1}</span>
                <StudioIcon name={step.icon} width="20" height="20" />
              </div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
      <ProjectArchive onCreate={createProject} />
      <ProjectCreate dialog={dialog} />
    </main>
  );
}
