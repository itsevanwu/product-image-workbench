import { errorResponse } from "@/features/main-image/server/requests";
import { reviewMainImage } from "@/features/main-image/server/review";

export async function POST(request: Request) {
  try {
    const result = await reviewMainImage(request);
    return Response.json(result, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return errorResponse(error, "审核");
  }
}
