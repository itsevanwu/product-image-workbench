import { db, transaction } from "./db";
import { drainOutputs } from "./output-worker";
import { lockProject, recoverExpired } from "./read";
import { processSource } from "./source-worker";

// Each branch reads its own partial index. Fairness follows the time each
// job first became due. Detached instances can run the same scan safely.
export async function sweepWorkflowQueue() {
  const { rows } = await db().query<{ id: string }>(`
    WITH candidates AS (
      (SELECT id,updated_at AS due FROM workflow_project WHERE
        source_status IN ('reviewing','repairing') AND worker_token IS NULL ORDER BY updated_at,id LIMIT 4)
      UNION ALL
      (SELECT id,lease_until AS due FROM workflow_project WHERE lease_until < now() ORDER BY lease_until,id LIMIT 4)
      UNION ALL
      (SELECT project_id AS id,created_at AS due FROM workflow_output o WHERE status='queued'
        AND (SELECT count(*) FROM workflow_output s WHERE s.project_id=o.project_id AND s.lease_until>now())<2
        ORDER BY created_at,project_id,skill_id LIMIT 24)
      UNION ALL
      (SELECT project_id AS id,lease_until AS due FROM workflow_output WHERE lease_until < now() ORDER BY lease_until,project_id LIMIT 4)
    )
    SELECT id FROM candidates GROUP BY id ORDER BY min(due),id LIMIT 2`);
  await Promise.all(
    rows.map(async ({ id }) => {
      await transaction(async (client) => {
        await lockProject(client, id);
        await recoverExpired(client, id);
      });
      await processSource(id);
      await drainOutputs(id, 1);
    }),
  );
}

const state = globalThis as typeof globalThis & {
  workflowSweep?: NodeJS.Timeout;
};
export function startWorkflowSweep() {
  if (state.workflowSweep) return;
  let stopped = false;
  const stop = () => {
    stopped = true;
    clearTimeout(state.workflowSweep);
  };
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
  async function tick() {
    try {
      await sweepWorkflowQueue();
    } catch (error) {
      console.error(
        "Workflow queue check failed",
        error instanceof Error ? error.name : "Unknown",
      );
    } finally {
      if (!stopped) state.workflowSweep = setTimeout(tick, 30_000).unref();
    }
  }
  state.workflowSweep = setTimeout(tick, 1000).unref();
}
