"use client";

import { localizeMessage } from "@/i18n/messages";
import { useStudio } from "@/i18n/provider";
import { useRouter } from "next/navigation";
import { type RefObject, useEffect, useRef, useState } from "react";
import { StudioIcon } from "@/components/studio/icon";
import { imageAccept, maxImageBytes } from "@/features/main-image/contracts";
import { useImageUrl } from "@/components/studio/use-image-url";
import { studioApi } from "./studio-api";
import styles from "./studio.module.css";

export function ProjectCreate({
  dialog,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
}) {
  const { t, locale } = useStudio();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | undefined>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [hover, setHover] = useState(false);
  const url = useImageUrl(file);
  useEffect(() => () => request.current?.abort(), []);

  function selectFile(next: File) {
    if (!next.size || next.size > maxImageBytes) {
      setError("请选择一张不为空、大小不超过 8 MB 的图片。");
      return;
    }
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(next.type) &&
      !(next.type === "" && /\.(jpe?g|png|webp)$/i.test(next.name))
    ) {
      setError("支持 JPG、PNG、WebP 格式，请重新选择。");
      return;
    }
    setFile(next);
    setError("");
    setName((old) =>
      old.trim() ? old : next.name.replace(/\.[^.]+$/, "").slice(0, 100),
    );
  }

  async function submit() {
    if (request.current || !file || !name.trim()) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("name", name.trim());
      form.set("image", file);
      const response = await fetch(studioApi, {
        method: "POST",
        body: form,
        signal: controller.signal,
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || typeof body?.project?.id !== "string") {
        throw new Error(body?.error || "项目暂时无法创建，请重新提交。");
      }
      setName("");
      setFile(undefined);
      dialog.current?.close();
      router.push(`/projects/${encodeURIComponent(body.project.id)}`);
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(
          cause instanceof TypeError
            ? "无法连接工作室，请检查网络后重试。"
            : cause instanceof Error
              ? cause.message
              : "创建失败，请重试。",
        );
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <dialog
      className={styles.dialog}
      ref={dialog}
      aria-labelledby="new-project-title"
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
      onClose={() => {
        document.documentElement.classList.remove("studio-modal-open");
      }}
    >
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className={styles.dialogHead}>
          <div>
            <h2 id="new-project-title">{t.shared.newProject}</h2>
          </div>
          <button
            type="button"
            className={styles.iconButton}
            aria-label={t.create.close}
            disabled={busy}
            onClick={() => dialog.current?.close()}
          >
            <StudioIcon name="close" />
          </button>
        </div>
        <p>{t.create.description}</p>
        <input
          ref={input}
          className="hidden"
          type="file"
          aria-label={t.shared.choose}
          accept={imageAccept}
          disabled={busy}
          onChange={(e) => {
            const next = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (next) selectFile(next);
          }}
        />
        <button
          className={styles.drop}
          data-hover={hover}
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setHover(true);
          }}
          onDragLeave={() => setHover(false)}
          onDrop={(e) => {
            e.preventDefault();
            setHover(false);
            const next = e.dataTransfer.files[0];
            if (next && !busy) selectFile(next);
          }}
        >
          {url ? (
            <span
              className={styles.fileThumb}
              style={{ backgroundImage: `url("${url}")` }}
            />
          ) : (
            <StudioIcon name="upload" width="26" height="26" />
          )}
          <strong>{file ? file.name : t.create.drop}</strong>
          <small>{file ? t.create.change : t.create.formats}</small>
        </button>
        <label htmlFor="project-name">{t.create.name}</label>
        <input
          id="project-name"
          type="text"
          required
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          disabled={busy}
          placeholder={t.create.example}
          autoComplete="off"
        />
        {error && (
          <p className="workbench-error" role="alert">
            {localizeMessage(error, locale)}
          </p>
        )}
        <div className={styles.formFoot}>
          <span>{t.create.hint}</span>
          <button
            type="submit"
            className="studio-button"
            disabled={busy || !file || !name.trim()}
          >
            {busy ? t.create.busy : t.create.submit}
            <StudioIcon name="arrow" width="16" />
          </button>
        </div>
      </form>
    </dialog>
  );
}
