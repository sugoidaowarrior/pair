import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { X_BINDING_COOKIE, createXBinding, xBindingCookieOptions } from "@/lib/x-binding";
import { normalizeHandle, verifyChallenge } from "@/lib/x-challenge";
import { readPost } from "@/lib/x-post";

export const runtime = "nodejs";
export const maxDuration = 20;

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sign in first." }, { status: 401 });
  }
  if (session.role === "investor") {
    return NextResponse.json({ ok: false, error: "Only founders can bind an X handle." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Send a JSON body." }, { status: 400 });
  }

  const payload = (body ?? {}) as { handle?: unknown; code?: unknown; postUrl?: unknown };
  const handle = normalizeHandle(payload.handle);
  const code = typeof payload.code === "string" ? payload.code.trim().toUpperCase() : "";
  const postUrl = typeof payload.postUrl === "string" ? payload.postUrl.trim() : "";

  if (!handle || !code || !postUrl) {
    return NextResponse.json({ ok: false, error: "Add the handle, the code, and the post link." }, { status: 400 });
  }
  let codeOk = false;
  try {
    codeOk = verifyChallenge(session.sub, handle, code);
  } catch {
    return NextResponse.json({ ok: false, error: "The X challenge could not be checked." }, { status: 500 });
  }
  if (!codeOk) {
    return NextResponse.json({ ok: false, error: "The code is not valid for this handle." }, { status: 400 });
  }

  const { post, error } = await readPost(postUrl);
  if (!post) {
    return NextResponse.json({ ok: false, error }, { status: 400 });
  }
  if (post.handle.toLowerCase() !== handle.toLowerCase()) {
    return NextResponse.json(
      { ok: false, error: "That post was written by another X account." },
      { status: 400 }
    );
  }
  if (!post.text.toLowerCase().includes(code.toLowerCase())) {
    return NextResponse.json(
      { ok: false, error: "The post does not contain the code. Post the exact line and try again." },
      { status: 400 }
    );
  }

  const verifiedAt = Date.now();
  try {
    const binding = await createXBinding(session.sub, handle, verifiedAt);
    const response = NextResponse.json({ ok: true, handle, verifiedAt });
    response.cookies.set(X_BINDING_COOKIE, binding, xBindingCookieOptions());
    return response;
  } catch {
    return NextResponse.json({ ok: false, error: "The verified handle could not be saved." }, { status: 500 });
  }
}
