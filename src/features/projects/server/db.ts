import { Pool, type PoolClient } from "pg";
import { RequestError } from "@/features/main-image/server/requests";

const state = globalThis as typeof globalThis & { workbenchPool?: Pool };
export function db() {
  if (!process.env.DATABASE_URL)
    throw new RequestError(503, "项目数据库尚未配置。");
  if (!state.workbenchPool) {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30_000,
      statement_timeout: 15_000,
      max: 10,
    });
    pool.on("error", (error) =>
      console.error("Workflow database connection failed", error.name),
    );
    state.workbenchPool = pool;
  }
  return state.workbenchPool;
}

export async function transaction<T>(fn: (client: PoolClient) => Promise<T>) {
  const client = await db().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
