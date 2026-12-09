import { getSession } from "@/lib/auth";
import { runAgents } from "@/lib/agents/engine";
import { requestKey, takeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 30;

async function allowed(request: Request): Promise<{ key: string } | null> {
  const session = await getSession();
  if (session) return { key: `user:${session.sub}` };

  const secret = process.env.AGENT_TICK_SECRET || process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") ?? "";
  if (secret && auth === ["Bearer", secret].join(" ")) return { key: `cron:${requestKey(request)}` };
  return null;
}

async function tick(handle: string | null) {
  const snapshot = await runAgents({ fresh: true, handle });
  return Response.json(
    {
      ok: true,
      observedAt: snapshot.observedAt,
      handle: snapshot.handle,
      proof: snapshot.proof.score,
      signal: snapshot.signal.pulse,
      online: snapshot.online
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0"
      }
    }
  );
}

async function guardedTick(request: Request) {
  const access = await allowed(request);
  if (!access) {
    return Response.json({ ok: false, error: "Agent refresh is not authorized." }, { status: 401 });
  }
  const limit = takeRateLimit(`agent-tick:${access.key}`, 6, 5 * 60_000);
  if (!limit.ok) {
    return Response.json(
      { ok: false, error: "The agent refresh is cooling down." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter), "Cache-Control": "no-store" } }
    );
  }
  return tick(new URL(request.url).searchParams.get("x"));
}

export async function GET(request: Request) {
  return guardedTick(request);
}

export async function POST(request: Request) {
  return guardedTick(request);
}
