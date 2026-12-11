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
import { aspectRatios, type ProductImageSkill } from "./contracts";
import { readGenerationStream } from "./stream";
import styles from "./workbench.module.css";

const api = `${process.env.NEXT_PUBLIC_WORKBENCH_BASE_PATH ?? ""}/api/product-images`;

type ImageResult = { skill: ProductImageSkill } & (
  | { status: "pending" }
  | { status: "complete"; image: Blob }
  | { status: "error"; message: string }
);

function ResultCard({
  result,
  busy,
  retry,
}: {
  result: ImageResult;
  busy: boolean;
  retry: () => void;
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
      {result.status === "error" && (
        <Button variant="outline" isDisabled={busy} onPress={retry}>
          重试{label}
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
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const catalogRequest = useRef<AbortController>(null);
  const activeRequest = useRef<AbortController>(null);
  const originalUrl = useImageUrl(source);
  const finished = results.filter(({ status }) => status !== "pending").length;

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
    setBusy(false);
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

  function failPending(message: string) {
    setResults((current) =>
      current.map((result) =>
        result.status === "pending"
          ? { ...result, status: "error", message }
          : result,
      ),
    );
  }

  async function generate(retryId?: string) {
    if (!source || activeRequest.current) return;
    const request = new AbortController();
    activeRequest.current = request;
    setBusy(true);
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
      });
    } catch (cause) {
      if (request.signal.aborted) return;
      const message =
        cause instanceof Error && cause.name === "Error"
          ? cause.message
          : "连接中断，请重试未完成的图片。";
      failPending(message);
      setError(message);
    } finally {
      if (activeRequest.current === request) {
        activeRequest.current = null;
        setBusy(false);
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
          <p>上传一张商品原图，每个已启用的 Skill 生成一张图。</p>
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
              {busy
                ? "生成中…"
                : catalog?.length
                  ? `生成 ${catalog.length} 张`
                  : "生成套图"}
            </Button>
            {busy && (
              <Button
                variant="outline"
                onPress={() => {
                  cancelRequest();
                  failPending("已取消，可重试这张图。");
                }}
              >
                取消生成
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
            {busy
              ? results.length
                ? `已处理 ${finished} / ${results.length} 张`
                : "正在提交原图…"
              : `已生成 ${results.filter(({ status }) => status === "complete").length} / ${results.length} 张`}
          </p>
          <ul className={styles.gallery}>
            {results.map((result) => (
              <ResultCard
                key={result.skill.id}
                result={result}
                busy={busy}
                retry={() => void generate(result.skill.id)}
              />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
