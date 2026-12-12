import type { Locale } from "@/i18n/locale";
import review from "@/features/main-image/skills/review.skill.md";
import reviewEn from "@/features/main-image/skills/review.en.skill.md";
import repair from "@/features/main-image/skills/repair.skill.md";
import repairEn from "@/features/main-image/skills/repair.en.skill.md";
import final from "@/features/product-images/skills/final-review.skill.md";
import finalEn from "@/features/product-images/skills/final-review.en.skill.md";
import hero from "@/features/product-images/skills/hero.skill.md";
import heroEn from "@/features/product-images/skills/hero.en.skill.md";
import lifestyle from "@/features/product-images/skills/lifestyle.skill.md";
import lifestyleEn from "@/features/product-images/skills/lifestyle.en.skill.md";
import banner from "@/features/product-images/skills/banner.skill.md";
import bannerEn from "@/features/product-images/skills/banner.en.skill.md";
import social from "@/features/product-images/skills/social.skill.md";
import socialEn from "@/features/product-images/skills/social.en.skill.md";
import type { SkillView } from "./contracts";

const guides: Record<string, [string, string]> = {
  "general-main-image": [review, reviewEn],
  "main-image-repair": [repair, repairEn],
  "generated-image-review": [final, finalEn],
  "product-image-hero": [hero, heroEn],
  "product-image-lifestyle": [lifestyle, lifestyleEn],
  "product-image-banner": [banner, bannerEn],
  "product-image-social": [social, socialEn],
};

export function guideText(skill: SkillView, locale: Locale) {
  const pair = guides[skill.id];
  return locale === "en" && pair && skill.markdown === pair[0]
    ? pair[1]
    : skill.markdown;
}
