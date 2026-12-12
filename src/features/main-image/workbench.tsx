"use client";

import { localizeMessage } from "@/i18n/messages";
import type { Locale } from "@/i18n/locale";
import { useStudio } from "@/i18n/provider";
import { useImageUrl } from "@/components/studio/use-image-url";
import { Button } from "@heroui/react";
import { useEffect, useRef, useState } from "react";
import {
  imageAccept,
  maxImageBytes,
  maxRepairNoteLength,
  type ReviewResult,
} from "./contracts";
import { ImagePreview, ReviewReply, UploadPanel } from "./ui-parts";

type Stage = "review" | "repair" | "comparison";

type Session = {
  source: File;
  review?: ReviewResult;
  draft: string;
  candidate?: File;
  comparison?: ReviewResult;
  pending?: Stage;
  error?: { stage: Stage; status: number; message: string };
};

class OperationError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function postImage(
  path: "review" | "repair",
  data: FormData,
  locale: Locale,
  signal: AbortSignal,
) {
  const basePath = process.env.NEXT_PUBLIC_WORKBENCH_BASE_PATH ?? "";
  const response = await fetch(`${basePath}/api/main-image/${path}`, {
    method: "POST",
    body: data,
    headers: { "Accept-Language": locale },
    signal,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new OperationError(
      response.status,
      body?.error ?? "请求未完成，请重试。",
    );
  }
  return response;
}

async function sendReview(
  image: File,
  locale: Locale,
  signal: AbortSignal,
  reference?: File,
) {
  const form = new FormData();
  form.set("image", image);
  if (reference) form.set("reference", reference);
  const response = await postImage("review", form, locale, signal);
  return (await response.json()) as ReviewResult;
}

export function MainImageWorkbench() {
  const { t, locale } = useStudio();
  const [session, setSession] = useState<Session>();
  const [fileError, setFileError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const activeRequest = useRef<AbortController>(null);
  const originalUrl = useImageUrl(session?.source);
  const candidateUrl = useImageUrl(session?.candidate);

  useEffect(() => () => activeRequest.current?.abort(), []);

  function update(changes: Partial<Session>, signal?: AbortSignal) {
    setSession((current) =>
      current && !signal?.aborted ? { ...current, ...changes } : current,
    );
  }

  function startRequest(stage: Stage) {
    activeRequest.current?.abort();
    const request = new AbortController();
    activeRequest.current = request;
    update({ pending: stage, error: undefined });
    return request.signal;
  }

  function report(error: unknown, stage: Stage, signal: AbortSignal) {
    if (signal.aborted) return;
    update(
      {
        pending: undefined,
        error: {
          stage,
          status: error instanceof OperationError ? error.status : 0,
          message:
            error instanceof OperationError
              ? error.message
              : "连接暂时中断，请重试。",
        },
      },
      signal,
    );
  }

  async function reviewFile(file: File) {
    if (!file.size || file.size > maxImageBytes) {
      setFileError(
        file.size
          ? "单张图片不能超过 8 MB。"
          : "这张图片是空文件，请重新选择。",
      );
      return;
    }
    setFileError("");
    const signal = startRequest("review");
    setSession({ source: file, draft: "", pending: "review" });
    try {
      const review = await sendReview(file, locale, signal);
      update(
        { review, draft: review.repair?.note ?? "", pending: undefined },
        signal,
      );
    } catch (error) {
      report(error, "review", signal);
    }
  }

  async function compare(candidate: File, source: File, signal: AbortSignal) {
    try {
      const comparison = await sendReview(candidate, locale, signal, source);
      update({ comparison, pending: undefined }, signal);
    } catch (error) {
      report(error, "comparison", signal);
    }
  }

  async function confirmRepair() {
    const repair = session?.review?.repair;
    if (!session || !repair || session.pending || !session.draft.trim()) return;

    const { source, draft } = session;
    const signal = startRequest("repair");
    const form = new FormData();
    form.set("image", source);
    form.set("ticket", repair.ticket);
    form.set("note", draft.trim());

    try {
      const response = await postImage("repair", form, locale, signal);
      const blob = await response.blob();
      if (signal.aborted) return;
      if (blob.type !== "image/webp" || !blob.size) {
        throw new OperationError(502, "修复服务未返回图片，请重试。");
      }
      const candidate = new File([blob], t.quick.file, { type: blob.type });
      update({ candidate, pending: "comparison" }, signal);
      await compare(candidate, source, signal);
    } catch (error) {
      report(error, "repair", signal);
    }
  }

  function chooseImage() {
    input.current?.click();
  }

  const { candidate, comparison, draft, error, pending, review, source } =
    session ?? {};
  const canRetryReview =
    error?.stage === "review" && ![400, 413, 415, 422].includes(error.status);
  const reviewExpired = error?.stage === "repair" && error.status === 409;
  const showEditor = review?.repair && !candidate;

  return (
    <main className="workbench-width workbench-page">
      <div className="workbench-title">
        <div>
          <h1>{t.nav.review}</h1>
          <p>{t.quick.hint}</p>
        </div>
        {source && (
          <Button variant="outline" onPress={chooseImage}>
            {t.quick.another}
          </Button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={imageAccept}
        aria-label={t.shared.choose}
        className="hidden"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void reviewFile(file);
        }}
      />
      {fileError && (
        <p role="alert" className="workbench-error">
          {localizeMessage(fileError, locale)}
        </p>
      )}
      {!source ? (
        <UploadPanel
          onChoose={chooseImage}
          onDropFile={(file) => void reviewFile(file)}
        />
      ) : (
        <div className="main-image-session">
          <div className={candidate ? "image-comparison" : "image-message"}>
            <ImagePreview
              url={originalUrl}
              label={t.quick.original}
              description={source.name}
            />
            {candidate && (
              <ImagePreview url={candidateUrl} label={t.quick.result} />
            )}
          </div>
          {review && (
            <ReviewReply review={review}>
              {!review.repair && review.verdict === "fail" && (
                <div className="repair-actions">
                  <Button variant="outline" onPress={chooseImage}>
                    {t.quick.reshoot}
                  </Button>
                </div>
              )}
              {showEditor && (
                <div className="repair-composer">
                  <label htmlFor="repair-note">{t.quick.note}</label>
                  <p id="repair-help">{t.quick.edit}</p>
                  <textarea
                    id="repair-note"
                    aria-describedby="repair-help"
                    value={draft}
                    maxLength={maxRepairNoteLength}
                    rows={4}
                    disabled={pending === "repair"}
                    onChange={(event) =>
                      update({ draft: event.currentTarget.value })
                    }
                  />
                  {error?.stage === "repair" && (
                    <p role="alert" className="workbench-error">
                      {localizeMessage(error.message, locale)}
                    </p>
                  )}
                  <div className="repair-actions">
                    {reviewExpired ? (
                      <Button
                        variant="outline"
                        onPress={() => void reviewFile(source)}
                      >
                        {t.quick.reviewAgain}
                      </Button>
                    ) : (
                      <Button
                        className="workbench-primary"
                        isDisabled={!draft?.trim() || Boolean(pending)}
                        onPress={() => void confirmRepair()}
                      >
                        {pending === "repair"
                          ? t.quick.processing
                          : t.quick.confirm}
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </ReviewReply>
          )}
          {pending && (
            <p role="status" className="workbench-progress">
              <span className="workbench-spinner" aria-hidden="true" />
              {t.progress[pending]}
            </p>
          )}
          {error && error.stage !== "repair" && (
            <div className="workbench-error" role="alert">
              <p>{localizeMessage(error.message, locale)}</p>
              {canRetryReview && (
                <Button
                  variant="outline"
                  onPress={() => void reviewFile(source)}
                >
                  {t.quick.retry}
                </Button>
              )}
              {error.stage === "comparison" && candidate && (
                <Button
                  variant="outline"
                  onPress={() =>
                    void compare(candidate, source, startRequest("comparison"))
                  }
                >
                  {t.quick.retryComparison}
                </Button>
              )}
            </div>
          )}
          {comparison && (
            <ReviewReply review={comparison} comparison>
              {comparison.verdict === "fail" ? (
                <div className="repair-actions">
                  <Button variant="outline" onPress={chooseImage}>
                    {t.quick.another}
                  </Button>
                </div>
              ) : (
                candidateUrl && (
                  <a
                    className="workbench-download"
                    href={candidateUrl}
                    download={t.quick.file}
                  >
                    {t.quick.download}
                  </a>
                )
              )}
            </ReviewReply>
          )}
        </div>
      )}
    </main>
  );
}
