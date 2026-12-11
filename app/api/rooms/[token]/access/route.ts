import { cookies } from "next/headers";
import { isAddress, verifyMessage, type Address } from "viem";

import { getSession } from "@/lib/auth";
import { readRoomProject } from "@/lib/room-project";
import {
  createRoomAccessToken,
  getRoomAccess,
  hasRoomPosition,
  roomAccessCookieOptions
} from "@/lib/room-access";
import { ROOM_ACCESS_COOKIE, roomAccessMessage } from "@/lib/room-access-shared";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 20;

function json(payload: unknown, status = 200) {
  return Response.json(payload, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" }
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const session = await getSession();
  if (!session) return json({ ok: false, error: "Sign in first." }, 401);
  const { token } = await params;
  if (!isAddress(token)) return json({ ok: false, error: "Unknown room." }, 400);
  const access = await getRoomAccess(session, token);
  if (!access) return json({ ok: false, error: "A position in this raise is required." }, 403);
  return json({ ok: true, address: access.address });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const session = await getSession();
  if (!session) return json({ ok: false, error: "Sign in first." }, 401);
  const { token } = await params;
  if (!isAddress(token)) return json({ ok: false, error: "Unknown room." }, 400);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "Send a JSON body." }, 400);
  }
  const payload = (body ?? {}) as {
    address?: unknown;
    signature?: unknown;
    message?: unknown;
    issuedAt?: unknown;
  };
  if (
    typeof payload.address !== "string" ||
    !isAddress(payload.address) ||
    typeof payload.signature !== "string" ||
    typeof payload.message !== "string" ||
    typeof payload.issuedAt !== "string"
  ) {
    return json({ ok: false, error: "Wallet proof is incomplete." }, 400);
  }

  const issued = Date.parse(payload.issuedAt);
  if (!Number.isFinite(issued) || Math.abs(Date.now() - issued) > 10 * 60_000) {
    return json({ ok: false, error: "Wallet proof expired. Try again." }, 400);
  }

  const expected = roomAccessMessage(token, session.sub, payload.address, payload.issuedAt);
  if (payload.message !== expected) {
    return json({ ok: false, error: "Wallet proof does not match this room." }, 400);
  }

  let valid = false;
  try {
    valid = await verifyMessage({
      address: payload.address as Address,
      message: expected,
      signature: payload.signature as `0x${string}`
    });
  } catch {
    valid = false;
  }
  if (!valid) return json({ ok: false, error: "Wallet signature is invalid." }, 401);

  const project = await readRoomProject(token);
  if (!project) return json({ ok: false, error: "Unknown room." }, 404);
  const allowed = await hasRoomPosition(project, payload.address);
  if (!allowed) {
    return json({ ok: false, error: "This wallet does not hold a position in this raise." }, 403);
  }

  const access = await createRoomAccessToken(session, token, payload.address);
  const store = await cookies();
  store.set(ROOM_ACCESS_COOKIE, access, roomAccessCookieOptions());
  return json({ ok: true, address: payload.address.toLowerCase() });
}
