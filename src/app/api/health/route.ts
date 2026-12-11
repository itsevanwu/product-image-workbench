import { connection } from "next/server";
import { db } from "@/features/projects/server/db";

export async function GET() {
  await connection();
  const options = { headers: { "cache-control": "no-store" } };
  if (
    process.env.NODE_ENV === "production" &&
    !(process.env.WORKBENCH_USER && process.env.WORKBENCH_PASSWORD)
  ) {
    return Response.json({ ready: false }, { ...options, status: 503 });
  }
  try {
    await db().query(
      "SELECT p.id, o.version, d.id FROM workflow_project p, workflow_output o, workflow_decision d LIMIT 0",
    );
    return Response.json({ ready: true }, options);
  } catch {
    return Response.json({ ready: false }, { ...options, status: 503 });
  }
}
