import { getSession } from "@/lib/auth";
import { createChallenge, normalizeHandle } from "@/lib/x-challenge";

export const runtime = "nodejs";
export const maxDuration = 10;

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return Response.json({ ok: false, error: "Sign in first." }, { status: 401 });
  }
  if (session.role === "investor") {
    return Response.json({ ok: false, error: "Only founders can bind an X handle." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Send a JSON body." }, { status: 400 });
  }

  const handle = normalizeHandle((body as { handle?: unknown } | null)?.handle);
  if (!handle) {
    return Response.json({ ok: false, error: "Use a valid X handle." }, { status: 400 });
  }

  try {
    const challenge = createChallenge(session.sub, handle);
    return Response.json({ ok: true, ...challenge });
  } catch {
    return Response.json({ ok: false, error: "The X challenge could not be created." }, { status: 500 });
  }
}
