import { isAddress } from "viem";
import { list, put } from "@vercel/blob";
import { getSession } from "@/lib/auth";
import { displayName } from "@/lib/display";
import { getRoomAccess } from "@/lib/room-access";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 20;

type RoomPost = {
  id: string;
  name: string;
  role: string;
  time: string;
  createdAt: string;
  text: string;
  picture: string | null;
  evidence?: string | null;
  system?: false;
};

type StoredPost = Omit<RoomPost, "time">;

const globalStore = globalThis as typeof globalThis & {
  __pairRoomPosts?: Map<string, StoredPost[]>;
};

function memoryStore() {
  if (!globalStore.__pairRoomPosts) globalStore.__pairRoomPosts = new Map();
  return globalStore.__pairRoomPosts;
}

function blobEnabled() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || (process.env.BLOB_STORE_ID && process.env.VERCEL));
}

function safeText(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function cleanEvidence(value: unknown) {
  const url = safeText(value, 500);
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function toPost(stored: StoredPost): RoomPost {
  return {
    ...stored,
    time: new Date(stored.createdAt).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    })
  };
}

async function readBlobPosts(token: string): Promise<RoomPost[]> {
  const prefix = `rooms/${token.toLowerCase()}/`;
  const result = await list({ prefix, limit: 200 });
  const sorted = [...result.blobs].sort((a, b) => a.uploadedAt.getTime() - b.uploadedAt.getTime());
  const recent = sorted.slice(-60);
  const posts = await Promise.all(
    recent.map(async (blob) => {
      try {
        const response = await fetch(blob.url, { cache: "no-store" });
        if (!response.ok) return null;
        const parsed = (await response.json()) as Partial<StoredPost>;
        if (
          typeof parsed.id !== "string" ||
          typeof parsed.name !== "string" ||
          typeof parsed.role !== "string" ||
          typeof parsed.createdAt !== "string" ||
          typeof parsed.text !== "string"
        ) {
          return null;
        }
        return toPost({
          id: parsed.id,
          name: parsed.name.slice(0, 80),
          role: parsed.role.slice(0, 30),
          createdAt: parsed.createdAt,
          text: parsed.text.slice(0, 600),
          picture: typeof parsed.picture === "string" ? parsed.picture : null,
          evidence: typeof parsed.evidence === "string" ? parsed.evidence : null
        });
      } catch {
        return null;
      }
    })
  );
  return posts.filter((post): post is RoomPost => Boolean(post));
}

async function readPosts(token: string): Promise<RoomPost[]> {
  if (blobEnabled()) return readBlobPosts(token);
  return (memoryStore().get(token.toLowerCase()) ?? []).slice(-60).map(toPost);
}

async function writePost(token: string, post: StoredPost): Promise<void> {
  if (blobEnabled()) {
    await put(`rooms/${token.toLowerCase()}/${post.id}.json`, JSON.stringify(post), {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false
    });
    return;
  }
  const key = token.toLowerCase();
  const current = memoryStore().get(key) ?? [];
  memoryStore().set(key, [...current, post].slice(-60));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "Sign in first." }, { status: 401 });
  const { token } = await params;
  if (!isAddress(token)) return Response.json({ ok: false, error: "Unknown room." }, { status: 400 });
  const access = await getRoomAccess(session, token);
  if (!access) {
    return Response.json({ ok: false, error: "A position in this raise is required." }, { status: 403 });
  }
  try {
    const posts = await readPosts(token);
    return Response.json({ ok: true, posts }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch {
    return Response.json({ ok: false, error: "The room feed is unavailable." }, { status: 503 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "Sign in first." }, { status: 401 });
  const { token } = await params;
  if (!isAddress(token)) return Response.json({ ok: false, error: "Unknown room." }, { status: 400 });
  const access = await getRoomAccess(session, token);
  if (!access) {
    return Response.json({ ok: false, error: "A position in this raise is required." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Send a JSON body." }, { status: 400 });
  }
  const payload = (body ?? {}) as { text?: unknown; evidence?: unknown };
  const text = safeText(payload.text, 600);
  if (!text) return Response.json({ ok: false, error: "Write an update first." }, { status: 400 });
  const evidence = cleanEvidence(payload.evidence);
  if (payload.evidence && !evidence) {
    return Response.json({ ok: false, error: "Use a valid evidence link." }, { status: 400 });
  }

  const role = session.role === "founder" ? "Founder" : session.role === "investor" ? "Investor" : "Both";
  const stored: StoredPost = {
    id: `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
    name: displayName(session.name),
    role,
    createdAt: new Date().toISOString(),
    text,
    picture: session.picture ?? null,
    evidence
  };

  try {
    await writePost(token, stored);
    return Response.json({ ok: true, post: toPost(stored) }, { status: 201 });
  } catch {
    return Response.json({ ok: false, error: "The update could not be saved." }, { status: 503 });
  }
}
