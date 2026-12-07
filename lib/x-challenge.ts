import { createHmac, timingSafeEqual } from "crypto";

export function normalizeHandle(raw: unknown) {
  if (typeof raw !== "string") return "";
  const handle = raw.trim().replace(/^@+/, "");
  return /^[A-Za-z0-9_]{1,15}$/.test(handle) ? handle : "";
}

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function codeFor(sub: string, handle: string, date: Date) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  const digest = createHmac("sha256", secret)
    .update(`pair-x:${sub}:${handle.toLowerCase()}:${dayKey(date)}`)
    .digest("hex");
  return `PAIR${digest.slice(0, 6).toUpperCase()}`;
}

export function createChallenge(sub: string, rawHandle: string) {
  const handle = normalizeHandle(rawHandle);
  if (!handle) throw new Error("Use a valid X handle.");
  const code = codeFor(sub, handle, new Date());
  return {
    handle,
    code,
    text: `Verifying my PAIR founder X @${handle}. Code ${code}`
  };
}

export function verifyChallenge(sub: string, rawHandle: string, rawCode: string) {
  const handle = normalizeHandle(rawHandle);
  const code = typeof rawCode === "string" ? rawCode.trim().toUpperCase() : "";
  if (!handle || !/^PAIR[A-F0-9]{6}$/.test(code)) return false;
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86_400_000);
  const expected = [codeFor(sub, handle, now), codeFor(sub, handle, yesterday)];
  return expected.some((value) => {
    const a = Buffer.from(value);
    const b = Buffer.from(code);
    return a.length === b.length && timingSafeEqual(a, b);
  });
}
