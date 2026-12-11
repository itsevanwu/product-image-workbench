import { connection } from "next/server";
import { errorResponse } from "@/features/main-image/server/requests";
import { generateProductImages } from "@/features/product-images/server/generate";
import {
  imageSkillSummary,
  listGenerationSkills,
} from "@/features/product-images/server/skills";

export async function GET() {
  await connection();
  try {
    const skills = (await listGenerationSkills())
      .filter(({ enabled }) => enabled)
      .map(imageSkillSummary);
    return Response.json(
      { skills },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, "载入生成 Skill");
  }
}

export async function POST(request: Request) {
  try {
    return await generateProductImages(request);
  } catch (error) {
    return errorResponse(error, "生成商品图");
  }
}
