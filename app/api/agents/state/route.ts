import { runAgents } from "@/lib/agents/engine";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(request: Request) {
  const handle = new URL(request.url).searchParams.get("x");
  const snapshot = await runAgents({ handle });
  return Response.json(snapshot, {
    headers: {
      "Cache-Control": "no-store, max-age=0"
    }
  });
}
