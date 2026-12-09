import { runAgents } from "@/lib/agents/engine";
import { requestKey, takeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(request: Request) {
  const limit = takeRateLimit(`agent-state:${requestKey(request)}`, 60, 60_000);
  if (!limit.ok) {
    return Response.json(
      { ok: false, error: "The agent reading is cooling down." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter), "Cache-Control": "no-store" } }
    );
  }
  const handle = new URL(request.url).searchParams.get("x");
  const snapshot = await runAgents({ handle });
  return Response.json(snapshot, {
    headers: {
      "Cache-Control": "no-store, max-age=0"
    }
  });
}
