import { errorResponse } from "@/features/main-image/server/requests";
import {
  finalReviewOperation,
  retryProductImageReview,
} from "@/features/product-images/server/review";

export async function POST(request: Request) {
  try {
    const review = await retryProductImageReview(request);
    return Response.json(review, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return errorResponse(error, finalReviewOperation);
  }
}
