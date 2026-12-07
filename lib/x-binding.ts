import { SignJWT, jwtVerify } from "jose";

export const X_BINDING_COOKIE = "pair_x";
export const X_BINDING_MAX_AGE = 60 * 60 * 24 * 30;

export type XBinding = {
  sub: string;
  handle: string;
  verifiedAt: number;
};

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(value);
}

export function xBindingCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.VERCEL === "1",
    path: "/",
    maxAge: X_BINDING_MAX_AGE
  };
}

export async function createXBinding(sub: string, handle: string, verifiedAt: number) {
  return new SignJWT({ handle, verifiedAt })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuer("pair-x")
    .setAudience("pair-web")
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret());
}

export async function readXBinding(token: string | undefined): Promise<XBinding | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), {
      issuer: "pair-x",
      audience: "pair-web"
    });
    if (typeof payload.sub !== "string" || typeof payload.handle !== "string") return null;
    const handle = payload.handle.replace(/^@+/, "");
    if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) return null;
    return {
      sub: payload.sub,
      handle,
      verifiedAt: typeof payload.verifiedAt === "number" ? payload.verifiedAt : 0
    };
  } catch {
    return null;
  }
}
