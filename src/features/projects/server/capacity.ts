import type { PoolClient } from "pg";

// Both source and output workers claim under the same short DB lock. The model
// request runs after commit. Multiple app instances share the four slots.
export async function hasWorkerSlot(client: PoolClient) {
  await client.query("SELECT pg_advisory_xact_lock(607341106)");
  const {
    rows: [row],
  } = await client.query<{ available: boolean }>(`
    SELECT (
      (SELECT count(*) FROM workflow_project WHERE lease_until > now())
      + (SELECT count(*) FROM workflow_output WHERE lease_until > now())
    ) < 4 AS available`);
  return row.available;
}
