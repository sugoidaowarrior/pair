import { runAgents } from "@/lib/agents/engine";
import { buildInvestorDossier } from "@/lib/agents/dossier";
import { requestKey, takeRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(request: Request) {
  const limit = takeRateLimit(`agent-report:${requestKey(request)}`, 30, 60_000);
  if (!limit.ok) {
    return Response.json(
      { ok: false, error: "The investor report is cooling down." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter), "Cache-Control": "no-store" } }
    );
  }
  const url = new URL(request.url);
  const handle = url.searchParams.get("x");
  try {
    const snapshot = await runAgents({ handle });
    return Response.json({
      ok: true,
      report: buildInvestorDossier(snapshot)
    });
  } catch {
    return Response.json({ ok: false, error: "The investor report could not be built." }, { status: 500 });
  }
}
