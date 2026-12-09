import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import {
  SESSION_COOKIE,
  createSessionToken,
  getBaseUrl,
  isSecureCookie,
  landingForRole,
  safeNext,
  safeRole,
  sessionCookieOptions,
  type SessionUser
} from "@/lib/auth";

export type OAuthProvider = "google";

type OAuthConfig = {
  clientId: string;
  clientSecret: string;
  authorizeUrl: string;
  tokenUrl: string;
  userInfoUrl: string;
  scope: string;
  callbackPath: string;
  extraAuthParams?: Record<string, string>;
};

function getConfig(provider: OAuthProvider): OAuthConfig | null {
  if (provider !== "google") return null;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return {
    clientId,
    clientSecret,
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    userInfoUrl: "https://openidconnect.googleapis.com/v1/userinfo",
    scope: "openid email",
    callbackPath: "/api/auth/google/callback",
    extraAuthParams: { access_type: "online", prompt: "select_account" }
  };
}

function cookieName(provider: OAuthProvider, suffix: string): string {
  return `pair_${provider}_${suffix}`;
}

function oauthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isSecureCookie(),
    path: "/",
    maxAge: 600
  };
}

function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

function pkceChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

function statesMatch(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function clearOAuthCookies(response: NextResponse, provider: OAuthProvider): void {
  for (const suffix of ["state", "verifier", "next", "role", "name"]) {
    response.cookies.set(cookieName(provider, suffix), "", { ...oauthCookieOptions(), maxAge: 0 });
  }
}

export function cleanDisplayName(value: string | null | undefined): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u002d\u00ad\u2010\u2011\u2012\u2013\u2014\u2015\u2212\ufe58\ufe63\uff0d]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 32);
}

function errorRedirect(code: string, next: string, base: string, provider: OAuthProvider): NextResponse {
  const url = new URL("/signin", base);
  url.searchParams.set("error", code);
  url.searchParams.set("next", safeNext(next));
  const response = NextResponse.redirect(url, 303);
  clearOAuthCookies(response, provider);
  return response;
}

export async function beginOAuth(
  provider: OAuthProvider,
  request: NextRequest,
  nextParam: string | null,
  roleParam: string | null,
  nameParam: string | null
): Promise<NextResponse> {
  const base = getBaseUrl(request);
  const role = safeRole(roleParam);
  const chosenName = cleanDisplayName(nameParam);
  const next = safeNext(nextParam, landingForRole(role));
  const config = getConfig(provider);
  if (!config || !process.env.AUTH_SECRET) {
    return errorRedirect("config", next, base, provider);
  }

  const state = randomToken(32);
  const verifier = randomToken(48);
  const authorizeUrl = new URL(config.authorizeUrl);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("client_id", config.clientId);
  authorizeUrl.searchParams.set("redirect_uri", `${base}${config.callbackPath}`);
  authorizeUrl.searchParams.set("scope", config.scope);
  authorizeUrl.searchParams.set("state", state);
  authorizeUrl.searchParams.set("code_challenge", pkceChallenge(verifier));
  authorizeUrl.searchParams.set("code_challenge_method", "S256");
  for (const [key, value] of Object.entries(config.extraAuthParams ?? {})) {
    authorizeUrl.searchParams.set(key, value);
  }

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set(cookieName(provider, "state"), state, oauthCookieOptions());
  response.cookies.set(cookieName(provider, "verifier"), verifier, oauthCookieOptions());
  response.cookies.set(cookieName(provider, "next"), next, oauthCookieOptions());
  response.cookies.set(cookieName(provider, "role"), role, oauthCookieOptions());
  response.cookies.set(cookieName(provider, "name"), chosenName, oauthCookieOptions());
  return response;
}

async function exchangeCode(
  config: OAuthConfig,
  code: string,
  verifier: string,
  redirectUri: string
): Promise<string> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    code_verifier: verifier,
    client_id: config.clientId,
    client_secret: config.clientSecret
  });
  const response = await fetch(config.tokenUrl, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      accept: "application/json"
    },
    body,
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Token exchange failed with ${response.status}`);
  const payload = (await response.json()) as { access_token?: string };
  if (!payload.access_token) throw new Error("Token exchange returned no access token");
  return payload.access_token;
}

async function fetchProfile(config: OAuthConfig, accessToken: string): Promise<Omit<SessionUser, "role">> {
  const authorization = ["Bearer", accessToken].join(" ");
  const response = await fetch(config.userInfoUrl, {
    headers: { authorization, accept: "application/json" },
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Profile request failed with ${response.status}`);
  const payload = (await response.json()) as Record<string, unknown>;
  const id = payload.sub;
  if (typeof id !== "string" || !id) throw new Error("Google profile has no subject");
  const email = typeof payload.email === "string" ? payload.email : null;
  const fallbackName = email ? email.split("@")[0].replace(/[._-]+/g, " ") : "Google member";
  return {
    sub: `google:${id}`,
    name:
      typeof payload.name === "string" && payload.name.trim() ? payload.name : fallbackName,
    email,
    picture: typeof payload.picture === "string" ? payload.picture : null,
    provider: "google"
  };
}

export async function completeOAuth(provider: OAuthProvider, request: NextRequest): Promise<NextResponse> {
  const base = getBaseUrl(request);
  const config = getConfig(provider);
  const store = await cookies();
  const role = safeRole(store.get(cookieName(provider, "role"))?.value);
  const chosenName = cleanDisplayName(store.get(cookieName(provider, "name"))?.value);
  const next = safeNext(store.get(cookieName(provider, "next"))?.value, landingForRole(role));
  if (!config || !process.env.AUTH_SECRET) {
    return errorRedirect("config", next, base, provider);
  }

  const providerError = request.nextUrl.searchParams.get("error");
  const code = request.nextUrl.searchParams.get("code");
  const returnedState = request.nextUrl.searchParams.get("state");
  const expectedState = store.get(cookieName(provider, "state"))?.value;
  const verifier = store.get(cookieName(provider, "verifier"))?.value;

  if (providerError) {
    return errorRedirect("access", next, base, provider);
  }
  if (!code || !returnedState || !expectedState || !statesMatch(returnedState, expectedState) || !verifier) {
    return errorRedirect("state", next, base, provider);
  }

  try {
    const accessToken = await exchangeCode(config, code, verifier, `${base}${config.callbackPath}`);
    const user = await fetchProfile(config, accessToken);
    const sessionUser = chosenName ? { ...user, name: chosenName } : user;
    const token = await createSessionToken({ ...sessionUser, role });
    const response = NextResponse.redirect(new URL(next, base), 303);
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    clearOAuthCookies(response, provider);
    return response;
  } catch (error) {
    console.error("PAIR OAuth callback failed", provider, error instanceof Error ? error.message : "unknown");
    return errorRedirect("provider", next, base, provider);
  }
}
