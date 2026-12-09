import { runAgents } from "@/lib/agents/engine";
import { buildInvestorDossier } from "@/lib/agents/dossier";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(request: Request) {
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
