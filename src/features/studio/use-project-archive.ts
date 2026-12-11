"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ProjectSummary } from "@/features/projects/contracts";
import { studioApi } from "./studio-api";

type ArchiveState = {
  projects: ProjectSummary[];
  nextCursor: string | null;
  loading: boolean;
  error: boolean;
};
const initial: ArchiveState = {
  projects: [],
  nextCursor: null,
  loading: true,
  error: false,
};

export function useProjectArchive() {
  const [query, setQuery] = useState("");
  const [archive, setArchive] = useState<ArchiveState>(initial);
  const [hasProjects, setHasProjects] = useState(false);
  const pending = useRef<AbortController | null>(null);

  const load = useCallback(
    async (search: string, cursor: string | null = null) => {
      pending.current?.abort();
      const request = new AbortController();
      pending.current = request;
      setArchive((previous) =>
        cursor ? { ...previous, loading: true, error: false } : initial,
      );
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (cursor) params.set("cursor", cursor);
      try {
        const response = await fetch(
          params.size ? `${studioApi}?${params}` : studioApi,
          { cache: "no-store", signal: request.signal },
        );
        if (!response.ok) throw new Error();
        const body = await response.json();
        if (!Array.isArray(body.projects)) throw new Error();
        if (request.signal.aborted) return;
        const items = body.projects as ProjectSummary[];
        setArchive((previous) => {
          const all = cursor ? [...previous.projects, ...items] : items;
          return {
            projects: [
              ...new Map(all.map((project) => [project.id, project])).values(),
            ],
            nextCursor: body.nextCursor ?? null,
            loading: false,
            error: false,
          };
        });
        if (items.length) setHasProjects(true);
      } catch {
        if (!request.signal.aborted)
          setArchive((previous) => ({
            ...previous,
            loading: false,
            error: true,
          }));
      }
    },
    [],
  );

  useEffect(() => {
    const reload = () => {
      void load(query);
    };
    reload();
    window.addEventListener("pageshow", reload);
    return () => {
      pending.current?.abort();
      window.removeEventListener("pageshow", reload);
    };
  }, [load, query]);

  function search(next: string) {
    const trimmed = next.trim();
    if (query === trimmed) void load(trimmed);
    else setQuery(trimmed);
  }

  return {
    ...archive,
    hasProjects,
    query,
    search,
    nextPage: () => void load(query, archive.nextCursor),
  };
}
