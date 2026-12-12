import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { Pool } from "pg";
import sharp from "sharp";
import { startFixture } from "./model-fixture.mjs";

test("a restarted standalone worker resumes unclaimed jobs and preserves interrupted candidates without a browser", {
  timeout: 60_000,
}, async (t) => {
  const database = process.env.TEST_DATABASE_URL;
  assert.ok(
    database && new URL(database).pathname.endsWith("_test"),
    "Use a dedicated PostgreSQL database whose name ends in _test.",
  );
  const env = { ...process.env, DATABASE_URL: database };
  execFileSync(process.execPath, ["scripts/migrate.mjs"], {
    env,
    stdio: "pipe",
  });
  const db = new Pool({ connectionString: database, max: 2 });
  const sourceId = randomUUID(),
    outputId = randomUUID();
  const provider = await startFixture();
  let server;
  t.after(async () => {
    if (server && server.exitCode === null && !server.signalCode) {
      const closed = once(server, "close");
      server.kill("SIGTERM");
      await closed;
    }
    provider.closeAllConnections();
    provider.close();
    try {
      await db.query("DELETE FROM workflow_project WHERE id=ANY($1::uuid[])", [
        [sourceId, outputId],
      ]);
    } finally {
      await db.end();
    }
  });

  const bytes = await sharp({
    create: { width: 40, height: 40, channels: 3, background: "#443322" },
  })
    .webp()
    .toBuffer();
  const skill = {
    id: "product-image-hero",
    label: "商品主图",
    description: "test",
    markdown: "test",
    size: "1024x1024",
    enabled: true,
    version: 1,
    revision: "fixture",
  };
  const owner = "a".repeat(64);
  await db.query(
    `INSERT INTO workflow_project(id,owner_hash,name,source_image,source_status,previous_status) VALUES
    ($1,$3,'Queue source',$4,'reviewing','uploaded'), ($2,$3,'Queue output',$4,'ready',NULL)`,
    [sourceId, outputId, owner, bytes],
  );
  await db.query(
    `INSERT INTO workflow_output(project_id,skill_id,skill,status,image,worker_token,lease_until,review_locale) VALUES
    ($1,$2,$3,'queued',NULL,NULL,NULL,'en'),
    ($1,'old-candidate',$3,'reviewing',$4,$5,now()-interval '1 minute','zh-CN')`,
    [outputId, skill.id, skill, bytes, randomUUID()],
  );

  await fetch(`http://127.0.0.1:${provider.address().port}/__scenario`, {
    method: "POST",
    body: JSON.stringify({
      stage: "product_image_final_review",
      values: ["manual"],
    }),
  });
  const modelCalls = [];
  provider.on("request", (request) => modelCalls.push(request.url));
  server = spawn(process.execPath, [".next/standalone/server.js"], {
    env: {
      ...env,
      NODE_ENV: "production",
      WORKBENCH_QUEUE_SWEEP: "1",
      HOSTNAME: "127.0.0.1",
      PORT: process.env.TEST_QUEUE_PORT || "4483",
      WORKBENCH_USER: "tester",
      WORKBENCH_PASSWORD: "test",
      OPENAI_API_KEY: "fixture-only",
      OPENAI_BASE_URL: `http://127.0.0.1:${provider.address().port}/v1`,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  for (const stream of [server.stdout, server.stderr])
    stream.on("data", (chunk) => {
      logs = (logs + chunk).slice(-4000);
    });
  // Do not fetch the app. Only the production startup sweep can wake this work.
  for (let n = 0; n < 160; n++) {
    const {
      rows: [source],
    } = await db.query(
      "SELECT source_status FROM workflow_project WHERE id=$1",
      [sourceId],
    );
    const { rows } = await db.query(
      "SELECT skill_id,status,image,version,review FROM workflow_output WHERE project_id=$1",
      [outputId],
    );
    const old = rows.find((row) => row.skill_id === "old-candidate"),
      fresh = rows.find((row) => row.skill_id === skill.id);
    if (
      source.source_status === "ready" &&
      fresh.status === "reviewed" &&
      old.status === "review-error"
    ) {
      assert.deepEqual(old.image, bytes);
      assert.equal(fresh.version, 4);
      assert.equal(fresh.review.findings[0].evidence, "Unclear logo");
      assert.equal(
        modelCalls.filter((path) => path === "/v1/images/edits").length,
        1,
      );
      assert.equal(
        modelCalls.filter((path) => path === "/v1/responses").length,
        2,
      );
      return;
    }
    assert.equal(server.exitCode, null, logs);
    await wait(250);
  }
  assert.fail(`Queued work did not recover on startup. ${logs}`);
});
