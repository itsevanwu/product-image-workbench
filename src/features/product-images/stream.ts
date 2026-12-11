import type { GenerationEvent } from "./contracts";

export async function readGenerationStream(
  response: Response,
  onEvent: (event: GenerationEvent) => void,
) {
  if (!response.body) throw new Error("生成服务暂未返回结果，请重试。");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  let completed = false;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;

      let start = 0;
      let end = value.indexOf("\n");
      while (end !== -1) {
        const event = JSON.parse(
          pending + value.slice(start, end),
        ) as GenerationEvent;
        if (event.type === "done") completed = true;
        onEvent(event);
        pending = "";
        start = end + 1;
        end = value.indexOf("\n", start);
      }
      pending += value.slice(start);
    }
    if (!completed || pending)
      throw new Error("连接中断，请重试未完成的图片。");
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
