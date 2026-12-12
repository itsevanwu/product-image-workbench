"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useStudio } from "@/i18n/provider";
import type { ProjectAction, ProjectDetail } from "./contracts";

export const apiRoot = `${process.env.NEXT_PUBLIC_WORKBENCH_BASE_PATH ?? ""}/api`;

export async function readJson<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok || !data)
    throw new Error(data?.error || "暂时无法连接工作室，请重试。");
  return data as T;
}

function message(error: unknown) {
  return error instanceof Error && !(error instanceof TypeError)
    ? error.message
    : "连接中断，请重试。";
}

function isProcessing(project?: ProjectDetail) {
  return (
    project &&
    (["reviewing", "repairing"].includes(project.sourceStatus) ||
      project.outputs.some(({ status }) =>
        ["queued", "generating", "reviewing"].includes(status),
      ))
  );
}

export function useProject(id: string) {
  const { locale } = useStudio();
  const path = `${apiRoot}/projects/${encodeURIComponent(id)}`;
  const [project, setProject] = useState<ProjectDetail>();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [connectionError, setConnectionError] = useState("");
  const sequence = useRef(0);
  const request = useRef<AbortController | null>(null);
  const sending = useRef(false);
  const refresh = useCallback(async () => {
    if (sending.current) return;
    const revision = ++sequence.current;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const { project: result } = await readJson<{ project: ProjectDetail }>(
        await fetch(path, { cache: "no-store", signal: controller.signal }),
      );
      if (sequence.current === revision) {
        setProject(result);
        setConnectionError("");
      }
    } catch (error) {
      if (sequence.current === revision && !controller.signal.aborted)
        setConnectionError(message(error));
    }
  }, [path]);

  useEffect(() => {
    void refresh();
    const onFocus = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      sequence.current++;
      request.current?.abort();
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [refresh]);
  const processing = isProcessing(project);
  useEffect(() => {
    if (!processing || submitting) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      if (document.visibilityState === "visible") await refresh();
      if (active) timer = setTimeout(poll, 2300);
    }
    timer = setTimeout(poll, 1600);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [processing, refresh, submitting]);

  async function submit(endpoint: string, init: RequestInit) {
    if (sending.current) return;
    sending.current = true;
    const revision = ++sequence.current;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setError("");
    setSubmitting(true);
    try {
      const { project: result } = await readJson<{ project: ProjectDetail }>(
        await fetch(`${path}/${endpoint}`, {
          ...init,
          method: "POST",
          signal: controller.signal,
        }),
      );
      if (sequence.current === revision) {
        setProject(result);
        setConnectionError("");
      }
    } catch (error) {
      if (sequence.current === revision) setError(message(error));
    } finally {
      sending.current = false;
      if (sequence.current === revision) {
        setSubmitting(false);
        // Reconcile changes made in another tab and requests whose response was lost.
        void refresh();
      }
    }
  }
  const perform = (action: ProjectAction) =>
    submit("actions", {
      headers: {
        "Content-Type": "application/json",
        "Accept-Language": locale,
      },
      body: JSON.stringify(action),
    });
  const replaceSource = (image: File) => {
    const body = new FormData();
    body.set("image", image);
    return submit("source", { body });
  };
  return {
    project,
    error,
    connectionError,
    submitting,
    refresh,
    perform,
    replaceSource,
  };
}
