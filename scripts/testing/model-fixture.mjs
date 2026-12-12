// Loopback-only provider for acceptance tests. Never used by the application.
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

export function startFixture(port = 0) {
  const scenarios = new Map();
  const server = createServer(async (request, response) => {
    const send = (value, status = 200) => {
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(value));
    };
    try {
      const body = Buffer.concat(await Array.fromAsync(request));
      const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      if (request.url === "/__scenario" && request.method === "POST") {
        const { stage, values } = JSON.parse(body);
        scenarios.set(stage, values);
        return send({ ok: true });
      }
      if (request.headers.authorization !== "Bearer fixture-only")
        return send({ error: { message: "Invalid fixture key" } }, 401);
      await delay(250);
      if (request.url === "/v1/responses") {
        const payload = JSON.parse(body);
        const name = payload.text.format.name;
        const scenario = scenarios.get(name)?.shift();
        if (scenario === "error")
          return send({ error: { message: "Simulated review failure" } }, 503);
        const english = payload.instructions.includes("用英语");
        const findings =
          name === "main_image_review" &&
          ["repair", "retake"].includes(scenario)
            ? [
                {
                  action: scenario,
                  location: english ? "Bottle" : "瓶身",
                  reason: english ? "Background obstruction" : "背景遮挡",
                  suggestion: english ? "Clean up the background" : "清理背景",
                },
              ]
            : ["manual", "reject"].includes(scenario)
              ? [
                  {
                    severity: scenario === "manual" ? "uncertain" : "blocking",
                    location: english ? "Bottle" : "瓶身",
                    evidence: english ? "Unclear logo" : "标识不清",
                    suggestion: english
                      ? "Compare with the original"
                      : "与原图核对",
                  },
                ]
              : [];
        const text = JSON.stringify(
          name === "main_image_repair_validation"
            ? { allowed: true, feedback: "" }
            : { findings },
        );
        return send({
          id: "resp_fixture",
          object: "response",
          status: "completed",
          output: [
            {
              id: "msg_fixture",
              type: "message",
              role: "assistant",
              status: "completed",
              content: [{ type: "output_text", text, annotations: [] }],
            },
          ],
        });
      }
      if (request.url === "/v1/images/edits") {
        const form = await new Response(body, {
          headers: { "content-type": request.headers["content-type"] },
        }).formData();
        const size = form.get("size");
        if (scenarios.get("images")?.shift() === "error")
          return send(
            { error: { message: "Simulated generation failure" } },
            503,
          );
        const [width, height] = (size === "auto" ? "680x680" : size)
          .split("x")
          .map(Number);
        const image = await sharp(
          Buffer.from(await form.get("image").arrayBuffer()),
        )
          .resize(width, height, { fit: "contain", background: "#f2eee7" })
          .webp()
          .toBuffer();
        return send({
          created: 1,
          data: [{ b64_json: image.toString("base64") }],
        });
      }
      send({ error: { message: "Unknown fixture route" } }, 404);
    } catch {
      send({ error: { message: "Invalid fixture request" } }, 500);
    }
  });
  return new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = await startFixture(Number(process.env.FIXTURE_PORT || 4481));
  console.log(`Local test provider listening on ${server.address().port}`);
}
