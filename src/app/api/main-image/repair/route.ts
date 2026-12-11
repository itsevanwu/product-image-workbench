import { repairMainImage } from "@/features/main-image/server/repair";
import { errorResponse } from "@/features/main-image/server/requests";

export async function POST(request: Request) {
  try {
    return await repairMainImage(request);
  } catch (error) {
    return errorResponse(error, "修复");
  }
}
