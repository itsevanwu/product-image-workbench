"use client";

import { skillText } from "@/i18n/skills";
import { useStudio } from "@/i18n/provider";
import { Button, Card } from "@heroui/react";
import Image from "next/image";
import { type ReactNode, useState } from "react";
import type { Finding, ReviewResult } from "./contracts";

export function ImageUpload({
  onChoose,
  onDropFile,
}: {
  onChoose: () => void;
  onDropFile: (file: File) => void;
}) {
  const { t } = useStudio();
  const [dragging, setDragging] = useState(false);

  return (
    <section
      aria-label={t.quick.area}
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
      <h2>{t.quick.upload}</h2>
      <p>{t.quick.drop}</p>
      <Button className="workbench-primary" onPress={onChoose}>
        {t.quick.choose}
      </Button>
      <span className="upload-formats">{t.quick.formats}</span>
    </section>
  );
}

export function UploadPanel(props: Parameters<typeof ImageUpload>[0]) {
  const { t } = useStudio();
  return (
    <div className="main-image-start">
      <ImageUpload {...props} />
      <aside className="main-image-checks">
        <h2>{t.quick.criteria}</h2>
        <ul>
          {t.quick.checks.map(([title, description]) => (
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

export function ImagePreview({
  label,
  url,
  description,
}: {
  label: string;
  url?: string;
  description?: string;
}) {
  const { t } = useStudio();
  return (
    <figure className="image-preview">
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          aria-label={t.openImage(label)}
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
  const { t, locale } = useStudio();
  const passed = review.verdict === "pass";
  const needsRetake = review.findings.some(({ action }) => action === "retake");
  const title = passed
    ? t.quick.passTitle
    : comparison
      ? t.quick.replace
      : needsRetake
        ? t.quick.retakeTitle
        : t.quick.repairTitle;

  return (
    <Card className="review-reply">
      <div className="review-meta">
        <span>{comparison ? t.quick.comparison : t.quick.review}</span>
        <span>{skillText(review.skill, locale).label}</span>
      </div>
      <div className="review-heading">
        <span className="review-status" data-pass={passed}>
          {passed ? t.quick.pass : t.quick.fail}
        </span>
        <h2>{title}</h2>
      </div>
      <Findings
        action="retake"
        findings={review.findings}
        title={comparison ? t.quick.issues : t.quick.retake}
      />
      <Findings
        action="repair"
        findings={review.findings}
        title={t.quick.repair}
      />
      {children}
    </Card>
  );
}
