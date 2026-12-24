import {
  createPublicClient,
  formatEther,
  formatUnits,
  http,
  isAddress,
  type Address
} from "viem";
import { baseSepolia } from "viem/chains";
import {
  PAIR_FACTORY,
  factoryAbi,
  isPairConfigured,
  raiseAbi,
  raiseStateLabel,
  tokenAbi
} from "@/lib/contracts";
import type { RoomProject } from "@/lib/room-types";
import { LIVE_PROJECT, legacyRaiseForToken, liveProjectName } from "@/lib/live-project";

const ZERO = "0x0000000000000000000000000000000000000000" as Address;

function client() {
  return createPublicClient({
    chain: baseSepolia,
    transport: http(process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC?.trim() || undefined)
  });
}

async function readProject(token: Address, raise: Address | null): Promise<RoomProject | null> {
  const read = client();
  try {
    const [name, symbol] = await Promise.all([
      read.readContract({ address: token, abi: tokenAbi, functionName: "name" }),
      read.readContract({ address: token, abi: tokenAbi, functionName: "symbol" })
    ]);

    if (!raise) {
      return {
        token,
        raise: null,
        name: liveProjectName(name),
        symbol,
        founder: ZERO,
        state: 0,
        stateLabel: "Room",
        committed: "0",
        target: "0",
        currency: "USDC",
        progress: 0,
        daysLeft: 0,
        deadline: 0,
        voteOpen: false,
        pool: null
      };
    }

    let usdc: Address | null = null;
    try {
      usdc = await read.readContract({ address: raise, abi: raiseAbi, functionName: "usdc" });
    } catch {
      usdc = null;
    }

    const [founder, totalRaised, hardCap, deadline, state, voteOpen, pool] = await Promise.all([
      read.readContract({ address: raise, abi: raiseAbi, functionName: "founder" }),
      read.readContract({ address: raise, abi: raiseAbi, functionName: "totalRaised" }),
      read.readContract({ address: raise, abi: raiseAbi, functionName: "hardCap" }),
      read.readContract({ address: raise, abi: raiseAbi, functionName: "deadline" }),
      read.readContract({ address: raise, abi: raiseAbi, functionName: "state" }),
      read.readContract({ address: raise, abi: raiseAbi, functionName: "voteOpen" }),
      read.readContract({ address: raise, abi: raiseAbi, functionName: "pool" })
    ]);

    const progress = hardCap > BigInt(0) ? Number((totalRaised * BigInt(10000)) / hardCap) / 100 : 0;

    return {
      token,
      raise,
      name: liveProjectName(name),
      symbol,
      founder,
      state: Number(state),
      stateLabel: raiseStateLabel(Number(state)),
      committed: usdc ? formatUnits(totalRaised, 6) : formatEther(totalRaised),
      target: usdc ? formatUnits(hardCap, 6) : formatEther(hardCap),
      currency: usdc ? "USDC" : "ETH",
      progress: Math.min(100, Math.max(0, progress)),
      daysLeft: Math.max(0, Math.ceil((Number(deadline) * 1000 - Date.now()) / 86_400_000)),
      deadline: Number(deadline),
      voteOpen: Boolean(voteOpen),
      pool: pool && pool.toLowerCase() !== ZERO ? pool : null
    };
  } catch {
    return null;
  }
}

export async function readRoomProject(rawToken?: string | null): Promise<RoomProject | null> {
  if (!isPairConfigured()) return null;
  const read = client();
  const factory = PAIR_FACTORY as Address;

  try {
    const tokenInput = rawToken || LIVE_PROJECT.token;
    if (tokenInput) {
      if (!isAddress(tokenInput)) return null;
      const token = tokenInput as Address;
      let raise: Address | null = null;
      try {
        const mapped = await read.readContract({
          address: factory,
          abi: factoryAbi,
          functionName: "raiseForToken",
          args: [token]
        });
        if (mapped && mapped.toLowerCase() !== ZERO) raise = mapped;
      } catch {
        raise = null;
      }
      if (!raise) {
        const legacy = legacyRaiseForToken(token);
        if (legacy && isAddress(legacy)) raise = legacy as Address;
      }
      return readProject(token, raise);
    }

    const count = await read.readContract({
      address: factory,
      abi: factoryAbi,
      functionName: "raiseCount"
    });
    if (count === BigInt(0)) return null;
    const index = count - BigInt(1);
    const [raise, token] = await Promise.all([
      read.readContract({ address: factory, abi: factoryAbi, functionName: "raises", args: [index] }),
      read.readContract({
        address: factory,
        abi: factoryAbi,
        functionName: "projectTokens",
        args: [index]
      })
    ]);
    return readProject(token, raise);
  } catch {
    return null;
  }
}
