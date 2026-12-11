import Image from "next/image";
import { useId, useRef } from "react";
import s from "../project.module.css";
import c from "./compare.module.css";

export function CompareImages({
  source,
  candidate,
  name,
}: {
  source: string;
  candidate: string;
  name: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  return (
    <>
      <button
        type="button"
        className={s.secondary}
        onClick={() => dialog.current?.showModal()}
      >
        对照原图
      </button>
      <dialog ref={dialog} className={c.dialog} aria-labelledby={heading}>
        <div className={c.heading}>
          <div>
            <span className={s.eyebrow}>CONTACT SHEET / 成片核对</span>
            <h3 id={heading}>{name}</h3>
          </div>
          <button
            type="button"
            className={s.secondary}
            onClick={() => dialog.current?.close()}
          >
            关闭对照
          </button>
        </div>
        <div className={c.pair}>
          {[
            [source, "商品原图"],
            [candidate, "待核对成片"],
          ].map(([url, label]) => (
            <figure key={label}>
              <figcaption>{label}</figcaption>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                aria-label={`新窗口打开${label}大图`}
              >
                <Image
                  unoptimized
                  src={url}
                  alt={label}
                  width={1000}
                  height={1000}
                />
              </a>
            </figure>
          ))}
        </div>
        <p className={s.note}>
          点击图片可查看大图，核对外形比例、材质、商标和包装小字。
        </p>
      </dialog>
    </>
  );
}
