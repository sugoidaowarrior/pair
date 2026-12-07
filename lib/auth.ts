import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { X_BINDING_COOKIE, readXBinding } from "./x-binding";

export const SESSION_COOKIE = "pair_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export type WorkspaceRole = "founder" | "investor" | "both";

export type SessionUser = {
  sub: string;
  name: string;
  email: string | null;
  picture: string | null;
  provider: "google";
  role: WorkspaceRole;
  xHandle?: string | null;
  xVerifiedAt?: number | null;
};

export const ROLE_LABELS: Record<WorkspaceRole, string> = {
  founder: "Founder",
  investor: "Investor",
  both: "Both"
};

export function isWorkspaceRole(value: unknown): value is WorkspaceRole {
  return value === "founder" || value === "investor" || value === "both";
}

export function safeRole(value: string | null | undefined): WorkspaceRole {
  return typeof value === "string" && isWorkspaceRole(value) ? value : "both";
}

export function roleLabel(role: WorkspaceRole): string {
  return ROLE_LABELS[role];
}

export function landingForRole(role: WorkspaceRole): string {
  return role === "investor" ? "/investor" : "/dashboard";
}

export function isSecureCookie(): boolean {
  return process.env.VERCEL === "1";
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isSecureCookie(),
    path: "/",
    maxAge: SESSION_MAX_AGE
  };
}

export function getBaseUrl(request: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return new URL(request.url).origin;
}

export function safeNext(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return new SignJWT({
    name: user.name,
    email: user.email,
    picture: user.picture,
    provider: user.provider,
    role: user.role,
    xHandle: user.xHandle ?? null,
    xVerifiedAt: user.xVerifiedAt ?? null
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.sub)
    .setIssuer("pair")
    .setAudience("pair-web")
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(new TextEncoder().encode(secret));
}

export async function getSession(): Promise<SessionUser | null> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return null;
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
      issuer: "pair",
      audience: "pair-web"
    });
    if (typeof payload.sub !== "string") return null;
    if (payload.provider !== "google") return null;
    const rawHandle = typeof payload.xHandle === "string" ? payload.xHandle.replace(/^@+/, "") : "";
    let xHandle = /^[A-Za-z0-9_]{1,15}$/.test(rawHandle) ? rawHandle : null;
    let xVerifiedAt = typeof payload.xVerifiedAt === "number" ? payload.xVerifiedAt : null;
    if (!xHandle) {
      const binding = await readXBinding(store.get(X_BINDING_COOKIE)?.value);
      if (binding && binding.sub === payload.sub) {
        xHandle = binding.handle;
        xVerifiedAt = binding.verifiedAt;
      }
    }
    return {
      sub: payload.sub,
      name: typeof payload.name === "string" ? payload.name : "PAIR member",
      email: typeof payload.email === "string" ? payload.email : null,
      picture: typeof payload.picture === "string" ? payload.picture : null,
      provider: "google",
      role: safeRole(typeof payload.role === "string" ? payload.role : null),
      xHandle,
      xVerifiedAt
    };
  } catch {
    return null;
  }
}

export async function requireSession(nextPath: string): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect(`/signin?next=${encodeURIComponent(safeNext(nextPath))}`);
  return session!;
}

export async function requireRole(nextPath: string, roles: WorkspaceRole[]): Promise<SessionUser> {
  const session = await requireSession(nextPath);
  if (!roles.includes(session.role)) redirect(landingForRole(session.role));
  return session;
}
