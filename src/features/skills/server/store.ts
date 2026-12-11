import { join } from "node:path";
import { z } from "zod";
import {
  mainImageRepairSkill,
  mainImageReviewSkill,
} from "@/features/main-image/server/skill-definitions";
import { productImageReviewSkill } from "@/features/product-images/server/skill-definitions";
import {
  maxSkillMarkdownLength,
  type SkillDefinition,
  type SkillView,
} from "../contracts";
import {
  readOptional,
  SkillStoreError,
  serializeSkillWrite,
  skillRevision,
  storageDirectory,
  writeSkillFile,
} from "./storage";

const skillDefinitions: readonly SkillDefinition[] = [
  mainImageReviewSkill,
  mainImageRepairSkill,
  productImageReviewSkill,
];
const versionHeader = /^<!-- workbench-skill-version: (\d+) -->\r?\n\r?\n/;
const legacySkill = z.object({
  version: z.number().int().positive(),
  overrides: z.record(z.string(), z.string()),
});
const legacyLabels: Record<string, string> = {
  role: "审核角色与输出",
  criteria: "审核标准",
  preserve: "商品保留要求",
  initial: "初审",
  comparison: "对照复审",
  cropped_subject: "主体被裁切",
  obscured_subject: "主体被遮挡",
  unreadable_detail: "关键细节不可辨认",
  unclear_subject: "无法确定主体",
  product_changed: "修复版改动了商品",
  background: "背景干扰",
  placement: "构图与留白",
  exposure: "轻微曝光问题",
  prompt: "修图指令",
  validation: "修复说明校验",
};

function skillView(
  definition: SkillDefinition,
  markdown: string,
  version: number,
): SkillView {
  const revision = skillRevision(version, markdown);
  const { id, label, description } = definition;
  return { id, label, description, markdown, revision, version };
}

async function readLegacySkill(definition: SkillDefinition, directory: string) {
  const file = await readOptional(join(directory, `${definition.id}.json`));
  if (file === undefined)
    return skillView(definition, definition.defaultMarkdown, 1);

  const { overrides, version } = legacySkill.parse(JSON.parse(file));
  const changes = Object.entries(overrides).map(([key, value]) =>
    [
      `### ${legacyLabels[key] ?? key}`,
      value
        .replaceAll("{{preserve}}", "保留原图商品的真实信息。")
        .replaceAll("{{scopes}}", "以本次审核列出的可修范围为准。")
        .replaceAll("{{note}}", "以用户确认的修复说明为准。"),
    ].join("\n\n"),
  );
  const markdown = changes.length
    ? [
        definition.defaultMarkdown.trimEnd(),
        "## 从原有设置保留的调整",
        "以下调整优先适用。",
        ...changes,
      ].join("\n\n")
    : definition.defaultMarkdown;
  return skillView(definition, markdown, version);
}

export async function getSkill(definition: SkillDefinition) {
  const directory = storageDirectory();
  const markdown = await readOptional(join(directory, `${definition.id}.md`));
  if (markdown === undefined) return readLegacySkill(definition, directory);

  const header = versionHeader.exec(markdown);
  return skillView(
    definition,
    header ? markdown.slice(header[0].length) : markdown,
    header ? Number(header[1]) : 1,
  );
}

export function listSkills() {
  return Promise.all(skillDefinitions.map(getSkill));
}

export function updateSkill(id: string, revision: string, markdown: string) {
  const definition = skillDefinitions.find((item) => item.id === id);
  if (!definition) throw new SkillStoreError(404, "找不到这个 Skill。");
  if (!markdown.trim() || markdown.length > maxSkillMarkdownLength) {
    throw new SkillStoreError(
      422,
      `Markdown 须填写 1 到 ${maxSkillMarkdownLength} 个字符。`,
    );
  }

  return serializeSkillWrite(async () => {
    const current = await getSkill(definition);
    if (current.revision !== revision) {
      throw new SkillStoreError(409, "这份文档已更新，请重新载入后再保存。");
    }
    if (current.markdown === markdown) return current;

    const version = current.version + 1;
    await writeSkillFile(
      join(storageDirectory(), `${definition.id}.md`),
      `<!-- workbench-skill-version: ${version} -->\n\n${markdown}`,
    );
    return skillView(definition, markdown, version);
  });
}
