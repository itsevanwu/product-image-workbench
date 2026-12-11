"use client";

import { Button, Card } from "@heroui/react";
import Image from "next/image";
import { type ReactNode, useEffect, useState } from "react";
import type { Finding, ReviewResult } from "./contracts";

const checks = [
  ["主体完整", "检查裁切、遮挡和缺失部位。"],
  ["商品细节可辨认", "检查颜色、标识和关键包装文字。"],
  ["画面可复用", "检查背景、曝光和留白是否影响后续出图。"],
];

export function ImageUpload({
  onChoose,
  onDropFile,
}: {
  onChoose: () => void;
  onDropFile: (file: File) => void;
}) {
  const [dragging, setDragging] = useState(false);

  return (
    <section
      aria-label="上传区域"
      className="main-image-upload"
      data-dragging={dragging}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setDragging(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file) onDropFile(file);
      }}
    >
      <span className="upload-symbol" aria-hidden="true">
        ↑
      </span>
      <h2>上传商品原图</h2>
      <p>拖放一张图片，或从设备选择。</p>
      <Button className="workbench-primary" onPress={onChoose}>
        选择图片
      </Button>
      <span className="upload-formats">JPEG、PNG、WebP · 单张不超过 8 MB</span>
    </section>
  );
}

export function UploadPanel(props: Parameters<typeof ImageUpload>[0]) {
  return (
    <div className="main-image-start">
      <ImageUpload {...props} />
      <aside className="main-image-checks">
        <h2>审核标准</h2>
        <ul>
          {checks.map(([title, description]) => (
            <li key={title}>
              <span aria-hidden="true">✓</span>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

export function useImageUrl(file?: Blob) {
  const [preview, setPreview] = useState<{ file: Blob; url: string }>();
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return preview?.file === file ? preview?.url : undefined;
}

export function ImagePreview({
  label,
  url,
  description,
}: {
  label: string;
  url?: string;
  description?: string;
}) {
  return (
    <figure className="image-preview">
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          aria-label={`查看${label}大图`}
        >
          <Image src={url} alt={label} fill unoptimized />
        </a>
      )}
      <figcaption>
        <span>{label}</span>
        {description && (
          <span className="preview-filename" title={description}>
            {description}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

function Findings({
  action,
  findings,
  title,
}: {
  action: Finding["action"];
  findings: Finding[];
  title: string;
}) {
  const matching = findings.filter((finding) => finding.action === action);
  if (!matching.length) return null;

  return (
    <section className="finding-group">
      <h3>{title}</h3>
      <ul>
        {matching.map(({ location, reason, suggestion }) => (
          <li key={`${location}:${reason}:${suggestion}`}>
            <p>
              <strong>{location}</strong> {reason}
            </p>
            <p>{suggestion}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ReviewReply({
  review,
  comparison = false,
  children,
}: {
  review: ReviewResult;
  comparison?: boolean;
  children?: ReactNode;
}) {
  const passed = review.verdict === "pass";
  const needsRetake = review.findings.some(({ action }) => action === "retake");
  const title = passed
    ? "可作为商品基准图"
    : comparison
      ? "请换图再审"
      : needsRetake
        ? "需要补拍后再审"
        : "可修复后再审";

  return (
    <Card className="review-reply">
      <div className="review-meta">
        <span>{comparison ? "复审意见" : "审核意见"}</span>
        <span>
          {review.skill.label} v{review.skill.version}
        </span>
      </div>
      <div className="review-heading">
        <span className="review-status" data-pass={passed}>
          {passed ? "通过" : "未通过"}
        </span>
        <h2>{title}</h2>
      </div>
      <Findings
        action="retake"
        findings={review.findings}
        title={comparison ? "复审发现的问题" : "需要补拍"}
      />
      <Findings action="repair" findings={review.findings} title="可修复问题" />
      {children}
    </Card>
  );
}
