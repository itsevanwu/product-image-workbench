import { createHash } from "node:crypto";
import OpenAI from "openai";
import sharp from "sharp";
import { maxImageBytes } from "../contracts";

export const imageEditModel =
  process.env.OPENAI_IMAGE_MODEL?.trim() || "gpt-image-2.6-sunburst";

export class RequestError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function digest(value: Buffer) {
  return createHash("sha256").update(value).digest("base64url");
}

export async function readForm(request: Request, imageSlots: number) {
  if (
    ["cross-site", "same-site"].includes(
      request.headers.get("sec-fetch-site") ?? "",
    )
  ) {
    throw new RequestError(403, "请在工作台页面提交图片。");
  }
  const maxBodyBytes = imageSlots * maxImageBytes + 64 * 1024;
  if (Number(request.headers.get("content-length")) > maxBodyBytes) {
    throw new RequestError(413, "单张图片不能超过 8 MB。");
  }
  if (
    !request.headers.get("content-type")?.startsWith("multipart/form-data;")
  ) {
    throw new RequestError(415, "请使用图片上传表单。");
  }
  if (!request.body) {
    throw new RequestError(400, "请选择要上传的图片。");
  }

  let size = 0;
  const boundedBody = request.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        size += chunk.byteLength;
        if (size > maxBodyBytes) {
          throw new RequestError(413, "单张图片不能超过 8 MB。");
        }
        controller.enqueue(chunk);
      },
    }),
  );
  try {
    return await new Response(boundedBody, {
      headers: request.headers,
    }).formData();
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError(400, "无法读取上传内容，请重新选图。");
  }
}

export async function readImage(form: FormData, field: string) {
  const files = form.getAll(field);
  const file = files[0];
  if (files.length !== 1 || !(file instanceof File) || file.size === 0) {
    throw new RequestError(400, "请选择一张有效的图片。");
  }
  if (file.size > maxImageBytes) {
    throw new RequestError(413, "单张图片不能超过 8 MB。");
  }
  const source = Buffer.from(await file.arrayBuffer());

  try {
    const image = sharp(source, {
      limitInputPixels: 40_000_000,
      failOn: "warning",
    });
    const { format, pages } = await image.metadata();
    if (
      !format ||
      !["jpeg", "png", "webp"].includes(format) ||
      (pages ?? 1) > 1
    ) {
      throw new RequestError(415, "请选择静态 JPEG、PNG 或 WebP 图片。");
    }
    const bytes = await image
      .autoOrient()
      .resize({
        width: 2560,
        height: 2560,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 94 })
      .toBuffer();
    return { bytes, fingerprint: digest(source) };
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError(422, "图片无法读取或像素尺寸过大，请换一张图。");
  }
}

export function imageInput(bytes: Buffer) {
  return {
    type: "input_image",
    detail: "high",
    image_url: `data:image/webp;base64,${bytes.toString("base64")}`,
  } as const;
}

export function getOpenAI(operation = "审核") {
  if (!process.env.OPENAI_API_KEY?.trim()) {
    throw new RequestError(
      503,
      `${operation}服务尚未配置，请联系工作室管理员检查模型凭据。`,
    );
  }
  return new OpenAI({ maxRetries: 0 });
}

export function errorResponse(error: unknown, operation: string) {
  if (error instanceof RequestError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof OpenAI.APIConnectionTimeoutError) {
    return Response.json(
      { error: `${operation}超时，请重试。` },
      { status: 504 },
    );
  }
  if (error instanceof OpenAI.APIError) {
    console.error("Workbench provider request failed", {
      operation,
      status: error.status,
      code: error.code,
      requestId: error.requestID,
    });
    if (error.status === 401 || error.status === 403) {
      return Response.json(
        { error: `${operation}服务暂不可用，请检查模型权限。` },
        { status: 503 },
      );
    }
    if (error.status === 429) {
      return Response.json(
        { error: `${operation}服务暂时繁忙，请稍后重试。` },
        { status: 429 },
      );
    }
  } else {
    console.error("Workbench request failed", {
      operation,
      kind: error instanceof Error ? error.name : "Unknown",
    });
  }
  return Response.json(
    { error: `${operation}暂时未完成，请重试。` },
    { status: 502 },
  );
}
