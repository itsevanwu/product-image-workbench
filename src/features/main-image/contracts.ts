export const maxImageBytes = 8 * 1024 * 1024;
export const maxRepairNoteLength = 1200;
export const imageAccept =
  "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";

export type Finding = {
  action: "repair" | "retake";
  location: string;
  reason: string;
  suggestion: string;
};

export type ReviewResult = {
  verdict: "pass" | "fail";
  skill: { id: string; version: number; label: string };
  findings: Finding[];
  repair?: { note: string; ticket: string };
};
