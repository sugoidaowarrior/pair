import { NextRequest } from "next/server";
import { beginOAuth } from "@/lib/oauth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return beginOAuth("x", request, request.nextUrl.searchParams.get("next"));
}
