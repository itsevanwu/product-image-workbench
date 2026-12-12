import { useStudio } from "@/i18n/provider";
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
  const { t } = useStudio();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  return (
    <>
      <button
        type="button"
        className={s.secondary}
        onClick={() => dialog.current?.showModal()}
      >
        {t.output.compare}
      </button>
      <dialog ref={dialog} className={c.dialog} aria-labelledby={heading}>
        <div className={c.heading}>
          <div>
            <span className={s.eyebrow}>{t.output.heading}</span>
            <h3 id={heading}>{name}</h3>
          </div>
          <button
            type="button"
            className={s.secondary}
            onClick={() => dialog.current?.close()}
          >
            {t.output.close}
          </button>
        </div>
        <div className={c.pair}>
          {[
            [source, t.shared.original],
            [candidate, t.output.candidate],
          ].map(([url, label]) => (
            <figure key={label}>
              <figcaption>{label}</figcaption>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                aria-label={t.openImage(label)}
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
        <p className={s.note}>{t.output.hint}</p>
      </dialog>
    </>
  );
}
