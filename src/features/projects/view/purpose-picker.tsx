import { skillText } from "@/i18n/skills";
import { useStudio } from "@/i18n/provider";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  aspectRatios,
  type ProductImageSkill,
} from "@/features/product-images/contracts";
import type { ProjectDetail } from "../contracts";
import { apiRoot, readJson } from "../project-client";
import s from "../project.module.css";
import type { Act } from "./source-panel";

export function PurposePicker({
  project,
  disabled,
  act,
}: {
  project: ProjectDetail;
  disabled: boolean;
  act: Act;
}) {
  const { t, locale } = useStudio();
  const [skills, setSkills] = useState<ProductImageSkill[]>();
  const [failed, setFailed] = useState(false);
  const current = useRef<AbortController | null>(null);
  const [selection, setSelection] = useState<string[]>([]);
  const load = useCallback(() => {
    current.current?.abort();
    setFailed(false);
    const controller = new AbortController();
    current.current = controller;
    void fetch(`${apiRoot}/product-images`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(readJson<{ skills: ProductImageSkill[] }>)
      .then(({ skills: entries }) => {
        if (!controller.signal.aborted) {
          setSkills(entries);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
  }, []);
  useEffect(() => {
    load();
    return () => current.current?.abort();
  }, [load]);
  const existing = new Set(project.outputs.map((x) => x.skill.id));
  const ids = selection.filter((id) => !existing.has(id));
  return (
    <section className={s.panel} aria-labelledby="purpose-heading">
      <span className={s.eyebrow}>{t.shared.production}</span>
      <h2 id="purpose-heading" className={s.panelTitle}>
        {t.picker.title}
      </h2>
      <p className={s.subtitle}>{t.picker.subtitle}</p>
      {failed ? (
        <div role="alert">
          {t.picker.error}{" "}
          <button type="button" className={s.secondary} onClick={load}>
            {t.shared.reload}
          </button>
        </div>
      ) : !skills ? (
        <p role="status">{t.picker.loading}</p>
      ) : skills.length === 0 ? (
        <p>{t.picker.empty}</p>
      ) : (
        <fieldset className={s.options} aria-label={t.picker.title}>
          {skills.map((entry) => {
            const skill = skillText(entry, locale);
            return (
              <label className={s.option} key={skill.id}>
                <input
                  type="checkbox"
                  checked={existing.has(skill.id) || ids.includes(skill.id)}
                  disabled={disabled || existing.has(skill.id)}
                  onChange={(e) =>
                    setSelection(
                      e.target.checked
                        ? [...ids, skill.id]
                        : ids.filter((id) => id !== skill.id),
                    )
                  }
                />
                <span>
                  <strong>{skill.label}</strong>{" "}
                  <small>
                    {aspectRatios[skill.size]}
                    {existing.has(skill.id) ? t.picker.added : ""}
                  </small>
                  <br />
                  {skill.description}
                </span>
              </label>
            );
          })}
        </fieldset>
      )}
      {(skills?.length ?? 0) > 0 && (
        <button
          type="button"
          className={s.primary}
          disabled={disabled || !ids.length}
          onClick={() => void act({ action: "generate", skillIds: ids })}
        >
          {ids.length ? t.generate(ids.length) : t.picker.select}
        </button>
      )}
    </section>
  );
}
