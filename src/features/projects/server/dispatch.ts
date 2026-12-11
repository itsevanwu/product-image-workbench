import { after } from "next/server";
import type { ProjectDetail } from "../contracts";
import { processSource } from "./source-worker";
import { drainOutputs } from "./output-worker";

export function dispatch(project: ProjectDetail) {
  // PostgreSQL is the queue. Requests can safely wake a pending job after a
  // restart. Claims and completion tokens are checked in the database.
  const source = ["reviewing", "repairing"].includes(project.sourceStatus);
  const queued = project.outputs.some((o) => o.status === "queued");
  if (source || queued)
    after(async () => {
      try {
        if (source) await processSource(project.id);
        if (queued) await drainOutputs(project.id);
      } catch (error) {
        console.error("Workflow worker interrupted", {
          projectId: project.id,
          kind: error instanceof Error ? error.name : "unknown",
        });
      }
    });
}
