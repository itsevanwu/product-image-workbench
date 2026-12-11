import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { z } from "zod";
import { maxSkillMarkdownLength } from "@/features/skills/contracts";
import {
  readOptional,
  serializeSkillWrite,
  skillRevision,
  SkillStoreError,
  storageDirectory,
  writeSkillFile,
} from "@/features/skills/server/storage";
import {
  type GenerationSkill,
  type GenerationSkillFields,
  maxSkillDescriptionLength,
  maxSkillLabelLength,
  type ProductImageSkill,
  productImageSizes,
} from "../contracts";
import bannerMarkdown from "../skills/banner.skill.md";
import heroMarkdown from "../skills/hero.skill.md";
import lifestyleMarkdown from "../skills/lifestyle.skill.md";
import socialMarkdown from "../skills/social.skill.md";

export const generationSkillFields = z.object({
  label: z.string().trim().min(1).max(maxSkillLabelLength),
  description: z.string().trim().min(1).max(maxSkillDescriptionLength),
  markdown: z
    .string()
    .max(maxSkillMarkdownLength)
    .refine((value) => value.trim()),
  size: z.enum(productImageSizes),
  enabled: z.boolean(),
});

const storedSkill = generationSkillFields.extend({
  id: z.string().startsWith("product-image-"),
  version: z.number().int().positive(),
});

type StoredSkill = z.infer<typeof storedSkill>;

const defaults: StoredSkill[] = [
  {
    id: "product-image-hero",
    label: "商品主图",
    description: "浅色背景与完整主体，用于商品列表和基础详情。",
    markdown: heroMarkdown,
    size: "1024x1024",
    enabled: true,
    version: 1,
  },
  {
    id: "product-image-lifestyle",
    label: "生活场景图",
    description: "在合适的日常环境中展示商品，用于详情页。",
    markdown: lifestyleMarkdown,
    size: "1536x1024",
    enabled: true,
    version: 1,
  },
  {
    id: "product-image-banner",
    label: "品牌横幅图",
    description: "商品偏右，左侧留出标题和活动文案空间。",
    markdown: bannerMarkdown,
    size: "1536x864",
    enabled: true,
    version: 1,
  },
  {
    id: "product-image-social",
    label: "社媒广告图",
    description: "突出商品的竖版构图，用于手机信息流。",
    markdown: socialMarkdown,
    size: "1024x1280",
    enabled: true,
    version: 1,
  },
];

function catalogPath() {
  return join(storageDirectory(), "product-image-skills.json");
}

async function readSavedSkills(): Promise<StoredSkill[]> {
  const content = await readOptional(catalogPath());
  return content === undefined
    ? []
    : z.array(storedSkill).parse(JSON.parse(content));
}

function mergeSkills(saved: StoredSkill[]) {
  const skills = new Map(defaults.map((skill) => [skill.id, skill]));
  for (const skill of saved) skills.set(skill.id, skill);
  return skills;
}

function view(skill: StoredSkill): GenerationSkill {
  const { id, label, description, markdown, size, enabled, version } = skill;
  return {
    ...skill,
    revision: skillRevision(
      version,
      JSON.stringify([id, label, description, markdown, size, enabled]),
    ),
  };
}

export async function listGenerationSkills() {
  const saved =
    process.env.NODE_ENV === "development" ? await readSavedSkills() : [];
  return Array.from(mergeSkills(saved).values(), view);
}

export function imageSkillSummary({
  id,
  label,
  description,
  size,
}: GenerationSkill): ProductImageSkill {
  return { id, label, description, size };
}

export function saveGenerationSkill(
  fields: GenerationSkillFields,
  update?: { id: string; revision: string },
) {
  return serializeSkillWrite(async () => {
    const saved = await readSavedSkills();
    const catalog = mergeSkills(saved);
    const current = update ? catalog.get(update.id) : undefined;
    if (update && !current)
      throw new SkillStoreError(404, "找不到这个生成 Skill。");
    if (update && current && view(current).revision !== update.revision) {
      throw new SkillStoreError(409, "这份文档已更新，请重新载入后再保存。");
    }
    if (
      Array.from(catalog.values()).some(
        (skill) => skill.id !== current?.id && skill.label === fields.label,
      )
    ) {
      throw new SkillStoreError(422, "已有同名生成 Skill，请使用其他名称。");
    }

    const id = current?.id ?? `product-image-${randomUUID()}`;
    const next = { ...fields, id, version: current?.version ?? 1 };
    if (current && view(next).revision === view(current).revision)
      return view(current);
    if (current) next.version += 1;

    const index = saved.findIndex((skill) => skill.id === id);
    if (index === -1) saved.push(next);
    else saved[index] = next;
    await writeSkillFile(catalogPath(), `${JSON.stringify(saved, null, 2)}\n`);
    return view(next);
  });
}
