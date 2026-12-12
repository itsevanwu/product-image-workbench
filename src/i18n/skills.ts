import type { Locale } from "./locale";

// Only localize unchanged built-in fields. Projects may refer to an older
// template snapshot, and editors can rename a built-in template in either language.
const builtIns: Record<
  string,
  {
    label: [string, string];
    description?: [string, string];
  }
> = {
  "general-main-image": { label: ["通用主图审核", "Source photo review"] },
  "main-image-repair": { label: ["商品主图修复", "Photo retouching"] },
  "generated-image-review": { label: ["通用成片终审", "Final image review"] },
  "product-image-hero": {
    label: ["商品主图", "Listing image"],
    description: [
      "浅色背景与完整主体，用于商品列表和基础详情。",
      "Show the full product on a light background for search results and listings.",
    ],
  },
  "product-image-lifestyle": {
    label: ["生活场景图", "Lifestyle shot"],
    description: [
      "在合适的日常环境中展示商品，用于详情页。",
      "Show the product in an everyday setting for the detail page.",
    ],
  },
  "product-image-banner": {
    label: ["品牌横幅图", "Brand banner"],
    description: [
      "商品偏右，左侧留出标题和活动文案空间。",
      "Place the product on the right and leave space for copy on the left.",
    ],
  },
  "product-image-social": {
    label: ["社媒广告图", "Social ad"],
    description: [
      "突出商品的竖版构图，用于手机信息流。",
      "Frame the product vertically for mobile feeds.",
    ],
  },
};

export function skillText<
  T extends { id: string; label: string; description?: string },
>(skill: T, locale: Locale): T {
  const defaults = builtIns[skill.id];
  if (locale !== "en" || !defaults) return skill;
  const { label, description } = defaults;
  return {
    ...skill,
    ...(skill.label === label[0] && { label: label[1] }),
    ...(description &&
      skill.description === description[0] && { description: description[1] }),
  };
}
