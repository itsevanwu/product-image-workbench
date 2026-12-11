import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { maxRepairNoteLength } from "../contracts";
import { RequestError } from "./requests";

const ticketSchema = z.object({
  image: z.string(),
  skill: z.string(),
  revision: z.string(),
  scope: z.string().min(1).max(maxRepairNoteLength),
  expiresAt: z.number(),
});

// Keep both route bundles on the same key during Next.js dev reloads.
const processState = globalThis as typeof globalThis & {
  mainImageRepairKey?: Buffer;
};
processState.mainImageRepairKey ??= randomBytes(32);
const signingKey = processState.mainImageRepairKey;

function signature(value: string) {
  return createHmac("sha256", signingKey).update(value).digest();
}

export function issueRepairTicket(
  data: Omit<z.input<typeof ticketSchema>, "expiresAt">,
) {
  const payload = Buffer.from(
    JSON.stringify({ ...data, expiresAt: Date.now() + 60 * 60 * 1000 }),
  ).toString("base64url");
  return `${payload}.${signature(payload).toString("base64url")}`;
}

export function verifyRepairTicket(ticket: FormDataEntryValue | null) {
  const invalid = new RequestError(
    409,
    "这次审核的修复资格已失效，请重新审核原图。",
  );
  if (typeof ticket !== "string" || ticket.length > 12 * 1024) throw invalid;

  const parts = ticket.split(".");
  if (parts.length !== 2) throw invalid;
  const [payload, encodedSignature] = parts;
  const actual = Buffer.from(encodedSignature, "base64url");
  const expected = signature(payload);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    throw invalid;

  const data = ticketSchema.safeParse(
    JSON.parse(Buffer.from(payload, "base64url").toString("utf8")),
  );
  if (!data.success || data.data.expiresAt < Date.now()) throw invalid;
  return data.data;
}
