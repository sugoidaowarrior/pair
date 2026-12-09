import { NextRequest } from "next/server";
import { beginOAuth } from "@/lib/oauth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return beginOAuth(
    "google",
    request,
    request.nextUrl.searchParams.get("next"),
    request.nextUrl.searchParams.get("role"),
    request.nextUrl.searchParams.get("name")
  );
}
