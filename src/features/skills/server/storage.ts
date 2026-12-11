import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

export class SkillStoreError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function storageDirectory() {
  return resolve(
    /* turbopackIgnore: true */ process.env.WORKBENCH_SKILLS_DIR ||
      "data/skills",
  );
}

export async function readOptional(path: string) {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return undefined;
  }
}

export async function writeSkillFile(path: string, content: string) {
  const temporary = `${path}.${randomUUID()}.tmp`;
  await mkdir(dirname(path), { recursive: true });
  try {
    await writeFile(temporary, content, {
      encoding: "utf8",
      flag: "wx",
      mode: 0o600,
    });
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}

export function skillRevision(version: number, content: string) {
  return createHash("sha256")
    .update(String(version))
    .update("\0")
    .update(content)
    .digest("base64url");
}

// Serialize writes so simultaneous saves cannot both succeed for one version.
const processState = globalThis as typeof globalThis & {
  workbenchSkillWrite?: Promise<void>;
};

export function serializeSkillWrite<T>(save: () => Promise<T>) {
  const write = (processState.workbenchSkillWrite ?? Promise.resolve()).then(
    save,
  );
  processState.workbenchSkillWrite = write.then(
    () => undefined,
    () => undefined,
  );
  return write;
}
