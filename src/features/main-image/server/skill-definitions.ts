import type { SkillDefinition } from "@/features/skills/contracts";
import repairMarkdown from "../skills/repair.skill.md";
import reviewMarkdown from "../skills/review.skill.md";

export const mainImageReviewSkill = {
  id: "general-main-image",
  label: "通用主图审核",
  description: "用于初审和修复后复审。",
  defaultMarkdown: reviewMarkdown,
} satisfies SkillDefinition;

export const mainImageRepairSkill = {
  id: "main-image-repair",
  label: "商品主图修复",
  description: "用于校验修复说明和编辑原图。",
  defaultMarkdown: repairMarkdown,
} satisfies SkillDefinition;

export const reviewModel = "gpt-6.1-terra";
export const repairModel = "gpt-image-2.6-sunburst";
