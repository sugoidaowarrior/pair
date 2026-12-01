import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import {
  SESSION_COOKIE,
  createSessionToken,
  getBaseUrl,
  isSecureCookie,
  safeNext,
  sessionCookieOptions,
  type SessionUser
} from "@/lib/auth";

export type OAuthProvider = "google" | "x";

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
  if (provider === "google") {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) return null;
    return {
      clientId,
      clientSecret,
      authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
      tokenUrl: "https://oauth2.googleapis.com/token",
      userInfoUrl: "https://openidconnect.googleapis.com/v1/userinfo",
      scope: "openid email profile",
      callbackPath: "/api/auth/google/callback",
      extraAuthParams: { access_type: "online", prompt: "select_account" }
    };
  }

  const clientId = process.env.X_CLIENT_ID;
  const clientSecret = process.env.X_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return {
    clientId,
    clientSecret,
    authorizeUrl: "https://twitter.com/i/oauth2/authorize",
    tokenUrl: "https://api.twitter.com/2/oauth2/token",
    userInfoUrl: "https://api.twitter.com/2/users/me?user.fields=profile_image_url,username,name",
    scope: "users.read",
    callbackPath: "/api/auth/x/callback"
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
  for (const suffix of ["state", "verifier", "next"]) {
    response.cookies.set(cookieName(provider, suffix), "", { ...oauthCookieOptions(), maxAge: 0 });
  }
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
  nextParam: string | null
): Promise<NextResponse> {
  const base = getBaseUrl(request);
  const config = getConfig(provider);
  if (!config || !process.env.AUTH_SECRET) {
    return errorRedirect("config", nextParam ?? "/room", base, provider);
  }

  const state = randomToken(32);
  const verifier = randomToken(48);
  const next = safeNext(nextParam);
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
  return response;
}

async function exchangeCode(
  provider: OAuthProvider,
  config: OAuthConfig,
  code: string,
  verifier: string,
  redirectUri: string
): Promise<string> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    code_verifier: verifier
  });
  const headers: Record<string, string> = {
    "content-type": "application/x-www-form-urlencoded",
    accept: "application/json"
  };

  if (provider === "google") {
    body.set("client_id", config.clientId);
    body.set("client_secret", config.clientSecret);
  } else {
    headers.authorization = `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64")}`;
  }

  const response = await fetch(config.tokenUrl, {
    method: "POST",
    headers,
    body,
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Token exchange failed with ${response.status}`);
  const payload = (await response.json()) as { access_token?: string };
  if (!payload.access_token) throw new Error("Token exchange returned no access token");
  return payload.access_token;
}

async function fetchProfile(
  provider: OAuthProvider,
  config: OAuthConfig,
  accessToken: string
): Promise<SessionUser> {
  const authorization = ["Bearer", accessToken].join(" ");
  const response = await fetch(config.userInfoUrl, {
    headers: { authorization, accept: "application/json" },
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Profile request failed with ${response.status}`);
  const payload = (await response.json()) as Record<string, unknown>;

  if (provider === "google") {
    const id = payload.sub;
    if (typeof id !== "string" || !id) throw new Error("Google profile has no subject");
    return {
      sub: `google:${id}`,
      name: typeof payload.name === "string" ? payload.name : "Google member",
      email: typeof payload.email === "string" ? payload.email : null,
      picture: typeof payload.picture === "string" ? payload.picture : null,
      provider: "google",
      username: null
    };
  }

  const data = payload.data as Record<string, unknown> | undefined;
  const id = data?.id;
  if (typeof id !== "string" || !id) throw new Error("X profile has no id");
  const username = typeof data?.username === "string" ? data.username : null;
  const image = typeof data?.profile_image_url === "string" ? data.profile_image_url.replace("_normal", "_400x400") : null;
  return {
    sub: `x:${id}`,
    name: typeof data?.name === "string" ? data.name : username ? `@${username}` : "X member",
    email: null,
    picture: image,
    provider: "x",
    username
  };
}

export async function completeOAuth(provider: OAuthProvider, request: NextRequest): Promise<NextResponse> {
  const base = getBaseUrl(request);
  const config = getConfig(provider);
  const store = await cookies();
  const next = safeNext(store.get(cookieName(provider, "next"))?.value);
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
    const accessToken = await exchangeCode(provider, config, code, verifier, `${base}${config.callbackPath}`);
    const user = await fetchProfile(provider, config, accessToken);
    const token = await createSessionToken(user);
    const response = NextResponse.redirect(new URL(next, base), 303);
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    clearOAuthCookies(response, provider);
    return response;
  } catch (error) {
    console.error("PAIR OAuth callback failed", provider, error instanceof Error ? error.message : "unknown");
    return errorRedirect("provider", next, base, provider);
  }
}
