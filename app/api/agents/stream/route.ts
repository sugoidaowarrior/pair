import { runAgents } from "@/lib/agents/engine";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(request: Request) {
  const handle = new URL(request.url).searchParams.get("x");
  const encoder = new TextEncoder();
  let closed = false;
  let interval: ReturnType<typeof setInterval> | null = null;
  let deadline: ReturnType<typeof setTimeout> | null = null;

  const stream = new ReadableStream({
    async start(controller) {
      const close = () => {
        if (closed) return;
        closed = true;
        if (interval) clearInterval(interval);
        if (deadline) clearTimeout(deadline);
        try {
          controller.close();
        } catch {
          // The client went away.
        }
      };

      const send = async () => {
        if (closed) return;
        try {
          const snapshot = await runAgents({ handle });
          if (closed) return;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(snapshot)}\n\n`));
        } catch {
          // The stream stays open; the next observation will retry.
        }
      };

      await send();
      interval = setInterval(() => void send(), 5_000);
      deadline = setTimeout(close, 28_000);
      request.signal.addEventListener("abort", close);
    },
    cancel() {
      closed = true;
      if (interval) clearInterval(interval);
      if (deadline) clearTimeout(deadline);
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no"
    }
  });
}
