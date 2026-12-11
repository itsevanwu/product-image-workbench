import type { SkillDefinition } from "@/features/skills/contracts";
import finalReviewMarkdown from "../skills/final-review.skill.md";

export const productImageReviewSkill = {
  id: "generated-image-review",
  label: "通用成片终审",
  description: "逐张核对商品套图的真实性、用途和成片质量。",
  defaultMarkdown: finalReviewMarkdown,
} satisfies SkillDefinition;
