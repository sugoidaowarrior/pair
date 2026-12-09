import type { PublicClient } from "viem";

export const PAIR_CHAIN_ID = 84532;

export async function assertPairChain(client: Pick<PublicClient, "getChainId">): Promise<void> {
  const chainId = await client.getChainId();
  if (chainId !== PAIR_CHAIN_ID) {
    throw new Error("PAIR is Base Sepolia only. Refusing to use this chain.");
  }
}
