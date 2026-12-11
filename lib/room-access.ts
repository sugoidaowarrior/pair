import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { createPublicClient, http, isAddress, type Address } from "viem";
import { baseSepolia } from "viem/chains";

import { SESSION_VERSION, type SessionUser } from "./auth";
import { raiseAbi, tokenAbi } from "./contracts";
import type { RoomProject } from "./room-types";
import { ROOM_ACCESS_COOKIE, ROOM_ACCESS_MAX_AGE } from "./room-access-shared";

export type RoomAccess = {
  sub: string;
  token: string;
  address: string;
};

function secret() {
  return process.env.AUTH_SECRET ? new TextEncoder().encode(process.env.AUTH_SECRET) : null;
}

function client() {
  return createPublicClient({
    chain: baseSepolia,
    transport: http(process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC?.trim() || undefined)
  });
}

export async function createRoomAccessToken(user: SessionUser, token: string, address: string) {
  const key = secret();
  if (!key) throw new Error("AUTH_SECRET is not set");
  return new SignJWT({
    token: token.toLowerCase(),
    address: address.toLowerCase(),
    sv: SESSION_VERSION
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.sub)
    .setIssuer("pair")
    .setAudience("pair-room")
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(key);
}

export async function getRoomAccess(user: SessionUser, token: string): Promise<RoomAccess | null> {
  const key = secret();
  if (!key) return null;
  const store = await cookies();
  const raw = store.get(ROOM_ACCESS_COOKIE)?.value;
  if (!raw) return null;
  try {
    const { payload } = await jwtVerify(raw, key, { issuer: "pair", audience: "pair-room" });
    if (
      payload.sub !== user.sub ||
      payload.token !== token.toLowerCase() ||
      typeof payload.address !== "string" ||
      payload.sv !== SESSION_VERSION
    ) {
      return null;
    }
    return { sub: user.sub, token: token.toLowerCase(), address: payload.address };
  } catch {
    return null;
  }
}

export async function hasRoomPosition(project: RoomProject, address: string): Promise<boolean> {
  if (!isAddress(address)) return false;
  const wallet = address as Address;
  const read = client();
  try {
    if (project.raise) {
      const [contribution, founder] = await Promise.all([
        read.readContract({
          address: project.raise,
          abi: raiseAbi,
          functionName: "contributions",
          args: [wallet]
        }),
        read.readContract({ address: project.raise, abi: raiseAbi, functionName: "founder" })
      ]);
      if (contribution > BigInt(0)) return true;
      if (founder.toLowerCase() === wallet.toLowerCase()) return true;
    }

    const balance = await read.readContract({
      address: project.token,
      abi: tokenAbi,
      functionName: "balanceOf",
      args: [wallet]
    });
    return balance > BigInt(0);
  } catch {
    return false;
  }
}

export function roomAccessCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.VERCEL === "1",
    path: "/",
    maxAge: ROOM_ACCESS_MAX_AGE
  };
}
