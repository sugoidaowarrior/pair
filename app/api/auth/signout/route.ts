import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, isSecureCookie } from "@/lib/auth";
import { X_BINDING_COOKIE } from "@/lib/x-binding";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/", request.url), 303);
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(),
    path: "/",
    maxAge: 0
  });
  response.cookies.set(X_BINDING_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(),
    path: "/",
    maxAge: 0
  });
  return response;
}
