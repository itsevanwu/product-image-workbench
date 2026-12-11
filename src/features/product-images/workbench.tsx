"use client";

import { Button } from "@heroui/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { imageAccept, maxImageBytes } from "@/features/main-image/contracts";
import {
  ImagePreview,
  ImageUpload,
  useImageUrl,
} from "@/features/main-image/ui-parts";
import {
  aspectRatios,
  type ProductImageReview,
  type ProductImageSkill,
} from "./contracts";
import { readGenerationStream } from "./stream";
import styles from "./workbench.module.css";

const api = `${process.env.NEXT_PUBLIC_WORKBENCH_BASE_PATH ?? ""}/api/product-images`;

type ReviewState =
  | { status: "pending" }
  | { status: "complete"; result: ProductImageReview }
  | { status: "error"; message: string };

type ImageResult = { skill: ProductImageSkill } & (
  | { status: "pending" }
  | { status: "complete"; image: Blob; review: ReviewState }
  | { status: "error"; message: string }
);

const verdictLabels = {
  pass: "审核通过",
  reject: "建议退回",
  manual: "待人工确认",
} satisfies Record<ProductImageReview["verdict"], string>;

function ReviewDetails({ review }: { review: ReviewState }) {
  if (review.status === "pending") {
    return (
      <p className={styles.reviewStatus} role="status">
        正在审核成片…
      </p>
    );
  }
  if (review.status === "error") {
    return (
      <div className={styles.review} role="status">
        <strong>审核未完成</strong>
        <p>{review.message}</p>
      </div>
    );
  }

  const { verdict, findings, skill } = review.result;
  return (
    <div className={styles.review}>
      <div className={styles.reviewHeading} role="status">
        <strong data-verdict={verdict}>{verdictLabels[verdict]}</strong>
        <span>
          {skill.label} v{skill.version}
        </span>
      </div>
      {findings.length > 0 && (
        <ul className={styles.findings}>
          {findings.map(({ severity, location, evidence, suggestion }) => (
            <li key={`${severity}-${location}-${evidence}-${suggestion}`}>
              <strong>
                {severity === "blocking" ? "退回项" : "待确认"} · {location}
              </strong>
              <p>{evidence}</p>
              <p>建议 {suggestion}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ResultCard({
  result,
  busy,
  retryGeneration,
  retryReview,
}: {
  result: ImageResult;
  busy: boolean;
  retryGeneration: () => void;
  retryReview: () => void;
}) {
  const url = useImageUrl(
    result.status === "complete" ? result.image : undefined,
  );
  const { label, size } = result.skill;
  const filename = label.replace(/[<>:"/\\|?*]/g, "-");

  return (
    <li className={styles.result}>
      {result.status === "complete" ? (
        <ImagePreview
          label={label}
          url={url}
          description={size.replace("x", " × ")}
        />
      ) : (
        <div className={styles.placeholder}>
          <h3>{label}</h3>
          {result.status === "pending" ? (
            <p>等待成片…</p>
          ) : (
            <p className={styles.failure}>{result.message}</p>
          )}
        </div>
      )}
      {url && (
        <a
          className="workbench-download"
          href={url}
          download={`${filename}.webp`}
        >
          下载{label}
        </a>
      )}
      {result.status === "complete" && <ReviewDetails review={result.review} />}
      {result.status === "error" && (
        <Button variant="outline" isDisabled={busy} onPress={retryGeneration}>
          重试{label}
        </Button>
      )}
      {result.status === "complete" && result.review.status === "error" && (
        <Button
          variant="outline"
          isDisabled={busy}
          aria-label={`重新审核${label}`}
          onPress={retryReview}
        >
          重新审核
        </Button>
      )}
    </li>
  );
}

export function ProductImagesWorkbench() {
  const [catalog, setCatalog] = useState<ProductImageSkill[]>();
  const [catalogError, setCatalogError] = useState("");
  const [source, setSource] = useState<File>();
  const [error, setError] = useState("");
  const [results, setResults] = useState<ImageResult[]>([]);
  const [activity, setActivity] = useState<"generation" | "review" | null>(
    null,
  );
  const input = useRef<HTMLInputElement>(null);
  const catalogRequest = useRef<AbortController>(null);
  const activeRequest = useRef<AbortController>(null);
  const originalUrl = useImageUrl(source);
  const busy = activity !== null;
  const generated = results.filter((result) => result.status === "complete");
  const reviewed = generated.filter(
    ({ review }) => review.status === "complete",
  );

  const loadCatalog = useCallback(async () => {
    catalogRequest.current?.abort();
    const controller = new AbortController();
    catalogRequest.current = controller;
    setCatalogError("");
    try {
      const response = await fetch(api, {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const { skills } = (await response.json()) as {
        skills: ProductImageSkill[];
      };
      if (!controller.signal.aborted) setCatalog(skills);
    } catch {
      if (!controller.signal.aborted)
        setCatalogError("暂时无法载入生成 Skill。");
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
    return () => catalogRequest.current?.abort();
  }, [loadCatalog]);

  useEffect(() => () => activeRequest.current?.abort(), []);

  function cancelRequest() {
    activeRequest.current?.abort();
    activeRequest.current = null;
    setActivity(null);
  }

  function selectImage(file: File) {
    if (!file.size || file.size > maxImageBytes) {
      setError(
        file.size
          ? "单张图片不能超过 8 MB。"
          : "这张图片是空文件，请重新选择。",
      );
      return;
    }
    cancelRequest();
    setResults([]);
    setError("");
    setSource(file);
  }

  function stopPending(generationMessage: string, reviewMessage: string) {
    setResults((current) =>
      current.map((result) => {
        if (result.status === "pending") {
          return { ...result, status: "error", message: generationMessage };
        }
        if (
          result.status === "complete" &&
          result.review.status === "pending"
        ) {
          return {
            ...result,
            review: { status: "error", message: reviewMessage },
          };
        }
        return result;
      }),
    );
  }

  function setImageReview(id: string, review: ReviewState) {
    setResults((previous) =>
      previous.map((result) =>
        result.skill.id === id && result.status === "complete"
          ? { ...result, review }
          : result,
      ),
    );
  }

  async function generate(retryId?: string) {
    if (!source || activeRequest.current) return;
    const request = new AbortController();
    activeRequest.current = request;
    setActivity("generation");
    setError("");
    const form = new FormData();
    form.set("image", source);
    if (retryId) form.set("skillId", retryId);

    try {
      const response = await fetch(api, {
        method: "POST",
        body: form,
        signal: request.signal,
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? "生成请求暂未完成，请重试。");
      }
      await readGenerationStream(response, (event) => {
        if (request.signal.aborted) return;
        if (event.type === "start") {
          const pending = event.skills.map((skill) => ({
            skill,
            status: "pending" as const,
          }));
          if (retryId) {
            const [single] = pending;
            if (single)
              setResults((previous) =>
                previous.map((result) =>
                  result.skill.id === retryId ? single : result,
                ),
              );
          } else {
            setCatalog(event.skills);
            setResults(pending);
          }
        }
        if (event.type === "result" || event.type === "error") {
          const outcome =
            event.type === "result"
              ? {
                  status: "complete" as const,
                  review: { status: "pending" as const },
                  image: new Blob(
                    [
                      Uint8Array.from(atob(event.image), (byte) =>
                        byte.charCodeAt(0),
                      ),
                    ],
                    { type: "image/webp" },
                  ),
                }
              : { status: "error" as const, message: event.message };
          setResults((previous) =>
            previous.map((result) =>
              result.skill.id === event.id
                ? { skill: result.skill, ...outcome }
                : result,
            ),
          );
        }
        if (event.type === "review") {
          setImageReview(event.id, {
            status: "complete",
            result: event.review,
          });
        }
        if (event.type === "review-error") {
          setImageReview(event.id, { status: "error", message: event.message });
        }
      });
      if (!request.signal.aborted) {
        stopPending("未收到成片，可重试这张图。", "未收到审核结论，可重新审核。");
      }
    } catch (cause) {
      if (request.signal.aborted) return;
      const message =
        cause instanceof Error && cause.name === "Error"
          ? cause.message
          : "连接中断，请重试未完成的图片。";
      stopPending(message, "连接中断，可重新审核这张图。");
      setError(message);
    } finally {
      if (activeRequest.current === request) {
        activeRequest.current = null;
        setActivity(null);
      }
    }
  }

  async function retryReview(result: ImageResult) {
    if (
      !source ||
      activeRequest.current ||
      result.status !== "complete" ||
      result.review.status !== "error"
    )
      return;

    const request = new AbortController();
    const id = result.skill.id;
    activeRequest.current = request;
    setActivity("review");
    setError("");
    setImageReview(id, { status: "pending" });

    const form = new FormData();
    form.set("image", source);
    form.set("candidate", result.image, "candidate.webp");
    form.set("skillId", id);
    try {
      const response = await fetch(`${api}/review`, {
        method: "POST",
        body: form,
        signal: request.signal,
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error ?? "审核请求暂未完成。");
      if (!request.signal.aborted) {
        setImageReview(id, {
          status: "complete",
          result: body as ProductImageReview,
        });
      }
    } catch (cause) {
      if (!request.signal.aborted) {
        const message =
          cause instanceof Error && cause.name === "Error"
            ? cause.message
            : "审核连接中断，可重新审核这张图。";
        setImageReview(id, { status: "error", message });
      }
    } finally {
      if (activeRequest.current === request) {
        activeRequest.current = null;
        setActivity(null);
      }
    }
  }

  function chooseImage() {
    input.current?.click();
  }

  return (
    <main className="workbench-width workbench-page">
      <div className="workbench-title">
        <div>
          <h1>商品套图</h1>
          <p>
            上传一张商品原图，每个已启用的 Skill
            生成一张图，成片自动对照原图审核。
          </p>
        </div>
        {source && (
          <Button variant="outline" onPress={chooseImage}>
            更换原图
          </Button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={imageAccept}
        aria-label="选择商品原图"
        className="hidden"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) selectImage(file);
        }}
      />
      {error && (
        <p role="alert" className="workbench-error">
          {error}
        </p>
      )}
      <div className={styles.layout}>
        {source ? (
          <ImagePreview
            label="商品原图"
            url={originalUrl}
            description={source.name}
          />
        ) : (
          <ImageUpload onChoose={chooseImage} onDropFile={selectImage} />
        )}
        <section className={styles.options} aria-labelledby="generation-types">
          <h2 id="generation-types">生成图种</h2>
          {catalogError ? (
            <div className={styles.catalogNotice}>
              <p role="alert">{catalogError}</p>
              <Button variant="outline" onPress={() => void loadCatalog()}>
                重新载入
              </Button>
            </div>
          ) : catalog?.length ? (
            <ul className={styles.types}>
              {catalog.map((skill) => (
                <li key={skill.id}>
                  <div>
                    <strong>{skill.label}</strong>
                    <p>{skill.description}</p>
                  </div>
                  <span>{aspectRatios[skill.size]}</span>
                </li>
              ))}
            </ul>
          ) : catalog ? (
            <p className={styles.catalogNotice}>
              请在 <Link href="/skills">Skill 管理</Link> 启用至少一个生成
              Skill。
            </p>
          ) : (
            <p className={styles.catalogNotice} role="status">
              正在载入生成 Skill…
            </p>
          )}
          <div className={styles.actions}>
            <Button
              className="workbench-primary"
              isDisabled={!source || !catalog?.length || busy}
              onPress={() => void generate()}
            >
              {activity === "generation"
                ? "生成与审核中…"
                : catalog?.length
                  ? `生成 ${catalog.length} 张`
                  : "生成套图"}
            </Button>
            {busy && (
              <Button
                variant="outline"
                onPress={() => {
                  cancelRequest();
                  stopPending(
                    "已取消，可重试这张图。",
                    "已取消，可重新审核这张图。",
                  );
                }}
              >
                {activity === "review" ? "取消审核" : "取消生成与审核"}
              </Button>
            )}
          </div>
        </section>
      </div>
      {(busy || results.length > 0) && (
        <section
          className={styles.results}
          aria-labelledby="generation-results"
        >
          <h2 id="generation-results">生成结果</h2>
          <p className="workbench-progress" role="status">
            {results.length
              ? `已出图 ${generated.length} / ${results.length} 张 · 已终审 ${reviewed.length} 张`
              : "正在提交原图…"}
          </p>
          <ul className={styles.gallery}>
            {results.map((result) => (
              <ResultCard
                key={result.skill.id}
                result={result}
                busy={busy}
                retryGeneration={() => void generate(result.skill.id)}
                retryReview={() => void retryReview(result)}
              />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
