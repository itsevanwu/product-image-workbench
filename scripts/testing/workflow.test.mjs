import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { test } from "node:test";
import sharp from "sharp";
import { startFixture } from "./model-fixture.mjs";

test("standalone production workflow with a local model and a separate PostgreSQL database", {
  timeout: 120_000,
}, async (t) => {
  const database = process.env.TEST_DATABASE_URL;
  assert.ok(
    database && new URL(database).pathname.endsWith("_test"),
    "Set TEST_DATABASE_URL to a dedicated database whose name ends in _test.",
  );
  const release = await mkdtemp(join(tmpdir(), "workbench-standalone-"));
  t.after(() => rm(release, { recursive: true, force: true }));
  // Run outside the checkout so missing dependencies cannot resolve from its node_modules.
  await cp(".next/standalone", release, {
    recursive: true,
    verbatimSymlinks: true,
  });
  const provider = await startFixture();
  const fixture = `http://127.0.0.1:${provider.address().port}`;
  t.after(() => {
    provider.closeAllConnections();
    provider.close();
  });
  const port = Number(process.env.TEST_PORT || 4482);
  const base = `http://127.0.0.1:${port}`;
  const prefix = process.env.WORKBENCH_BASE_PATH ?? "/workbench";
  const headers = {
    authorization: `Basic ${Buffer.from("tester:local-fixture").toString("base64")}`,
  };
  let server;
  let output = "";
  async function startServer() {
    server = spawn(process.execPath, [join(release, "server.js")], {
      cwd: release,
      env: {
        ...process.env,
        PORT: String(port),
        HOSTNAME: "127.0.0.1",
        NODE_ENV: "production",
        DATABASE_URL: database,
        WORKBENCH_SKILLS_DIR: join(release, "test-skills"),
        WORKBENCH_USER: "tester",
        WORKBENCH_PASSWORD: "local-fixture",
        OPENAI_API_KEY: "fixture-only",
        OPENAI_BASE_URL: `${fixture}/v1`,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    for (const pipe of [server.stdout, server.stderr])
      pipe.on("data", (data) => {
        output = (output + data.toString()).slice(-16000);
      });
    for (let n = 0; n < 100; n++) {
      if (server.exitCode !== null) assert.fail(`Server exited: ${output}`);
      const response = await fetch(`${base}${prefix}/api/health`).catch(
        () => null,
      );
      if (response?.ok) return;
      await wait(100);
    }
    assert.fail(`Readiness failed: ${output}`);
  }
  async function stopServer() {
    if (!server || server.exitCode !== null || server.signalCode) return;
    const closed = once(server, "close");
    server.kill("SIGTERM");
    await closed;
  }
  t.after(stopServer);
  await startServer();
  const url = (suffix) => `${base}${prefix}${suffix}`;
  const call = (suffix, init = {}) =>
    fetch(url(suffix), { ...init, headers: { ...headers, ...init.headers } });
  assert.equal((await fetch(url("/api/projects"))).status, 401);
  for (const [code, language] of [
    ["en", "en"],
    ["zh", "zh-CN"],
  ]) {
    const entry = await call(`/open/${code}`, { redirect: "manual" });
    assert.equal(entry.status, 307);
    assert.equal(entry.headers.get("location"), prefix || "/");
    assert.ok(
      entry.headers.get("set-cookie").includes(`workbench_locale=${language};`),
    );
  }
  assert.equal((await call("/open/unknown")).status, 404);
  const home = await call("/");
  assert.equal(home.status, 200);
  assert.match(await home.text(), /物影工作室/);
  const english = await call("/review", {
    headers: { "accept-language": "zh-CN;q=0.5, en-US;q=0.9" },
  });
  assert.match(
    await english.text(),
    /<title>Quick review · Stillroom Studio<\/title>/,
  );
  const preferred = await call("/skills", {
    headers: { "accept-language": "en", cookie: "workbench_locale=zh-CN" },
  });
  assert.match(await preferred.text(), /<title>制作指南 · 物影工作室<\/title>/);
  const source = await sharp({
    create: { width: 80, height: 60, channels: 3, background: "#b69a6c" },
  })
    .png()
    .toBuffer();
  const form = (bytes = source) => {
    const body = new FormData();
    body.set("image", new Blob([bytes], { type: "image/png" }), "sample.png");
    body.set("name", "测试 · 商品上新");
    return body;
  };
  assert.equal(
    (
      await call("/api/projects", {
        method: "POST",
        body: form(Buffer.alloc(0)),
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await call("/api/projects", {
        method: "POST",
        body: form(),
        headers: { "sec-fetch-site": "cross-site" },
      })
    ).status,
    403,
  );
  const created = await call("/api/projects", { method: "POST", body: form() });
  assert.equal(created.status, 201);
  headers.cookie = created.headers.get("set-cookie").split(";")[0];
  const { project: initial } = await created.json();
  const path = `/api/projects/${initial.id}`;
  const get = async () => (await (await call(path)).json()).project;
  async function action(data, expected, locale = "zh-CN") {
    const result = await call(`${path}/actions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "accept-language": locale,
      },
      body: JSON.stringify(data),
    });
    const body = await result.json();
    assert.equal(result.status, expected, JSON.stringify(body));
    return body.project;
  }
  async function until(match) {
    let project;
    for (let i = 0; i < 100; i++) {
      project = await get();
      if (match(project)) return project;
      await wait(100);
    }
    assert.fail(
      `Workflow did not settle: ${JSON.stringify(project)}\n${output}`,
    );
  }
  const scenario = (stage, values) =>
    fetch(`${fixture}/__scenario`, {
      method: "POST",
      body: JSON.stringify({ stage, values }),
    });
  // A shared guide created in the editor must also appear in the production picker.
  const custom = {
    label: "Detail crop",
    description: "Show the stitching.",
    size: "1024x1024",
    enabled: true,
    markdown: "# Detail crop",
  };
  const saved = await call("/api/skills", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(custom),
  });
  assert.equal(saved.status, 201);
  const { skill } = await saved.json();
  const { skills } = await (await call("/api/product-images")).json();
  assert.equal(
    skills.find((item) => item.id === skill.id)?.label,
    custom.label,
  );
  const [first, second] = skills;
  assert.ok(second);
  await action({ action: "generate", skillIds: [first.id] }, 409);
  await scenario("main_image_review", ["repair", "retake", "repair"]);
  const quick = await call("/api/main-image/review", {
    method: "POST",
    body: form(),
    headers: { "accept-language": "en" },
  });
  assert.equal((await quick.json()).repair.note, "Clean up the background");
  await action({ action: "review-source" }, 202);
  const retake = await until((p) => p.sourceStatus === "retake");
  assert.equal(retake.sourceReview.findings[0].location, "瓶身");
  const replaced = await call(`${path}/source`, {
    method: "POST",
    body: form(),
  });
  assert.ok(replaced.ok);
  const afterReshoot = (await replaced.json()).project;
  assert.notEqual(initial.sourceUrl, afterReshoot.sourceUrl);
  assert.equal(
    (await fetch(new URL(initial.sourceUrl, base), { headers })).status,
    409,
  );
  assert.equal(
    (await fetch(new URL(afterReshoot.sourceUrl, base), { headers })).status,
    200,
  );
  await action({ action: "review-source" }, 202, "en");
  const repair = await until((p) => p.sourceStatus === "repairable");
  assert.equal(repair.repairNote, "Clean up the background");
  await action({ action: "repair-source", note: repair.repairNote }, 202, "en");
  await until((p) => p.sourceStatus === "repaired");
  await action({ action: "review-source" }, 202);
  await until((p) => p.sourceStatus === "ready");
  await scenario("images", ["error"]);
  await action({ action: "generate", skillIds: [first.id, second.id] }, 202);
  await action({ action: "generate", skillIds: [first.id] }, 409);
  let p = await until(
    (p) =>
      p.outputs.some((o) => o.status === "reviewed") &&
      p.outputs.some((o) => o.status === "generation-error"),
  );
  const success = p.outputs.find((o) => o.status === "reviewed");
  const retry = p.outputs.find((o) => o.status === "generation-error");
  const file = (o) => `${path}/assets/${o.skill.id}?download=1`;
  assert.equal((await call(file(success))).status, 409);
  await action(
    {
      action: "approve",
      skillId: success.skill.id,
      expectedVersion: success.version,
    },
    200,
  );
  await action(
    {
      action: "reject",
      skillId: success.skill.id,
      expectedVersion: success.version,
    },
    409,
  );
  await scenario("product_image_final_review", ["error", "reject", "manual"]);
  await action({ action: "retry-generation", skillId: retry.skill.id }, 202);
  const interrupted = (
    await until((p) => p.outputs.some((o) => o.status === "review-error"))
  ).outputs.find((o) => o.skill.id === retry.skill.id);
  await action(
    {
      action: "approve",
      skillId: retry.skill.id,
      expectedVersion: interrupted.version,
    },
    409,
  );
  await action({ action: "retry-review", skillId: retry.skill.id }, 202, "en");
  p = await until((p) => p.outputs.some((o) => o.review?.verdict === "reject"));
  const rejected = p.outputs.find((o) => o.skill.id === retry.skill.id);
  assert.equal(rejected.review.findings[0].evidence, "Unclear logo");
  assert.equal((await call(file(rejected))).status, 409);
  const before = Buffer.from(
    await (
      await fetch(new URL(rejected.imageUrl, base), { headers })
    ).arrayBuffer(),
  );
  const confirmed = (
    await action(
      {
        action: "approve",
        skillId: retry.skill.id,
        expectedVersion: rejected.version,
      },
      200,
    )
  ).outputs.find((o) => o.skill.id === retry.skill.id);
  assert.equal(confirmed.decision, "approved");
  assert.deepEqual(confirmed.review, rejected.review);
  assert.equal(confirmed.note, null);
  const kept = await fetch(new URL(confirmed.downloadUrl, base), { headers });
  assert.equal(kept.status, 200);
  assert.deepEqual(Buffer.from(await kept.arrayBuffer()), before);
  await action({ action: "retry-generation", skillId: retry.skill.id }, 409);
  await stopServer();
  await startServer();
  const restored = (await get()).outputs.find(
    (o) => o.skill.id === retry.skill.id,
  );
  assert.equal(restored.decision, "approved");
  assert.deepEqual(restored.review, rejected.review);
  await action(
    {
      action: "reject",
      skillId: retry.skill.id,
      expectedVersion: restored.version,
    },
    200,
  );
  assert.equal((await call(file(rejected))).status, 409);
  await action({ action: "retry-generation", skillId: retry.skill.id }, 202);
  p = await until((p) => p.outputs.some((o) => o.review?.verdict === "manual"));
  const manual = p.outputs.find((o) => o.skill.id === retry.skill.id);
  await action(
    {
      action: "approve",
      skillId: retry.skill.id,
      expectedVersion: manual.version,
    },
    200,
  );

  await stopServer();
  await startServer();
  p = await get();
  assert.equal(p.stage, "delivered");
  assert.equal(p.approvedCount, 2);
  assert.ok(
    (await (await call("/api/projects")).json()).projects.some(
      (item) => item.id === initial.id,
    ),
  );
  const download = await call(file(success), {
    headers: { "accept-language": "en-US" },
  });
  assert.match(
    decodeURIComponent(download.headers.get("content-disposition")),
    /(?:Listing image|Lifestyle shot)\.webp/,
  );
  assert.equal(download.status, 200);
  assert.match(download.headers.get("content-disposition"), /^attachment/);
  assert.equal(
    (await sharp(Buffer.from(await download.arrayBuffer())).metadata()).format,
    "webp",
  );
  for (const suffix of [path, `${path}/assets/source`, file(success)]) {
    assert.equal((await call(suffix, { headers: { cookie: "" } })).status, 404);
  }
  const latest = p.outputs.find((o) => o.skill.id === success.skill.id);
  await action(
    {
      action: "reject",
      skillId: success.skill.id,
      expectedVersion: latest.version,
    },
    200,
  );
  assert.equal((await call(file(success))).status, 409);
  // Keep a growing archive searchable without transferring every project at once.
  const ids = new Set();
  for (let index = 0; index < 13; index++) {
    const body = form();
    body.set("name", `查找_% 归档 ${index}`);
    const response = await call("/api/projects", { method: "POST", body });
    assert.equal(response.status, 201);
    ids.add((await response.json()).project.id);
  }
  const search = `/api/projects?q=${encodeURIComponent("查找_%")}`;
  const page = await (await call(search)).json();
  assert.equal(page.projects.length, 12);
  assert.ok(page.nextCursor);
  const more = await (await call(`${search}&cursor=${page.nextCursor}`)).json();
  assert.equal(more.nextCursor, null);
  assert.deepEqual(
    new Set([...page.projects, ...more.projects].map((p) => p.id)),
    ids,
  );
  assert.equal((await call("/api/projects?cursor=invalid")).status, 400);
});
