import { NextRequest } from "next/server";
import { completeOAuth } from "@/lib/oauth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return completeOAuth("google", request);
}
