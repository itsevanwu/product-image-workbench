import type { ReviewResult } from "@/features/main-image/contracts";
import type {
  ProductImageReview,
  ProductImageSkill,
} from "@/features/product-images/contracts";

export type ProjectStage = "source" | "production" | "review" | "delivered";
export type SourceStatus =
  | "uploaded"
  | "reviewing"
  | "repairable"
  | "retake"
  | "repairing"
  | "repaired"
  | "ready";
export type OutputStatus =
  | "queued"
  | "generating"
  | "reviewing"
  | "reviewed"
  | "generation-error"
  | "review-error";

export type ProjectSummary = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  stage: ProjectStage;
  sourceStatus: SourceStatus;
  sourceUrl: string;
  outputCount: number;
  approvedCount: number;
};

export type ProjectOutput = {
  version: number;
  skill: ProductImageSkill;
  status: OutputStatus;
  imageUrl: string | null;
  downloadUrl: string | null;
  review: ProductImageReview | null;
  error: string | null;
  decision: "pending" | "approved" | "rejected";
  note: string | null;
  decidedAt: string | null;
};

export type ProjectDetail = ProjectSummary & {
  sourceReview: Omit<ReviewResult, "repair"> | null;
  repairNote: string | null;
  sourceError: string | null;
  baseUrl: string | null;
  outputs: ProjectOutput[];
};

export type ProjectAction =
  | { action: "review-source" }
  | { action: "repair-source"; note?: string }
  | { action: "generate"; skillIds: string[] }
  | { action: "retry-generation" | "retry-review"; skillId: string }
  | {
      action: "approve" | "reject";
      skillId: string;
      expectedVersion: number;
      note?: string;
    };
