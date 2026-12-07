import { runAgents } from "@/lib/agents/engine";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 30;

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

export async function GET(request: Request) {
  return tick(new URL(request.url).searchParams.get("x"));
}

export async function POST(request: Request) {
  return tick(new URL(request.url).searchParams.get("x"));
}
