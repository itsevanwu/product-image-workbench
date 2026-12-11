import type { SkillView } from "@/features/skills/contracts";

export const productImageSizes = [
  "1024x1024",
  "1536x1024",
  "1536x864",
  "1024x1280",
  "1024x1536",
] as const;

export type ProductImageSize = (typeof productImageSizes)[number];

export const aspectRatios = {
  "1024x1024": "1:1",
  "1536x1024": "3:2",
  "1536x864": "16:9",
  "1024x1280": "4:5",
  "1024x1536": "2:3",
} satisfies Record<ProductImageSize, string>;

export const maxSkillLabelLength = 60;
export const maxSkillDescriptionLength = 200;

export type GenerationSkillFields = {
  label: string;
  description: string;
  markdown: string;
  size: ProductImageSize;
  enabled: boolean;
};

export type GenerationSkill = SkillView & GenerationSkillFields;

export type ProductImageSkill = Pick<
  GenerationSkill,
  "id" | "label" | "description" | "size"
>;

export type ProductImageReview = {
  verdict: "pass" | "reject" | "manual";
  skill: Pick<SkillView, "id" | "label" | "version">;
  findings: {
    severity: "blocking" | "uncertain";
    location: string;
    evidence: string;
    suggestion: string;
  }[];
};

export type GenerationEvent =
  | { type: "start"; skills: ProductImageSkill[] }
  | { type: "result"; id: string; image: string }
  | { type: "error"; id: string; message: string }
  | { type: "review"; id: string; review: ProductImageReview }
  | { type: "review-error"; id: string; message: string }
  | { type: "heartbeat" }
  | { type: "done" };
