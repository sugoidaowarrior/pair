import { isAddress, parseAbi, type Address } from "viem";
import { baseSepolia } from "viem/chains";

export const PAIR_CHAIN = baseSepolia;
export const PAIR_EXPLORER = "https://sepolia.basescan.org";

export const PAIR_FACTORY = (process.env.NEXT_PUBLIC_PAIR_FACTORY?.trim() ?? "") as Address | "";

export function isPairConfigured(value: string | undefined = PAIR_FACTORY): value is Address {
  return typeof value === "string" && value !== "" && isAddress(value);
}

export function explorerAddress(address: string): string {
  return `${PAIR_EXPLORER}/address/${address}`;
}

export function explorerTx(hash: string): string {
  return `${PAIR_EXPLORER}/tx/${hash}`;
}

export const RAISE_STATES = ["Active", "Success", "Failed"] as const;

export function raiseStateLabel(state: number): string {
  return RAISE_STATES[state] ?? "Unknown";
}

export const factoryAbi = parseAbi([
  "function createRaise(string name_, string symbol_, uint256 softCap, uint256 hardCap, uint256 deadline, uint256 stockLiquidity, uint256 votePeriod, uint16 quorumBps) returns (address raise, address projectToken)",
  "function raiseCount() view returns (uint256)",
  "function raises(uint256) view returns (address)",
  "function projectTokens(uint256) view returns (address)",
  "function raiseForToken(address) view returns (address)",
  "function stockToken() view returns (address)",
  "function treasury() view returns (address)",
  "event RaiseCreated(address indexed raise, address indexed projectToken, address indexed stockToken, address founder, string name, string symbol)"
]);

export const raiseAbi = parseAbi([
  "function commit() payable",
  "function finalize()",
  "function withdrawFounder()",
  "function claimTokens()",
  "function refund()",
  "function openMilestoneVote(address recipient, uint256 amount, string memo)",
  "function vote(bool support)",
  "function finalizeMilestone()",
  "function founder() view returns (address)",
  "function treasury() view returns (address)",
  "function projectToken() view returns (address)",
  "function stockToken() view returns (address)",
  "function softCap() view returns (uint256)",
  "function hardCap() view returns (uint256)",
  "function deadline() view returns (uint256)",
  "function totalRaised() view returns (uint256)",
  "function state() view returns (uint8)",
  "function founderClaimable() view returns (uint256)",
  "function founderTokensUnlocked() view returns (uint256)",
  "function founderTokensClaimed() view returns (uint256)",
  "function founderTokenCliffEnd() view returns (uint256)",
  "function founderTokenVestEnd() view returns (uint256)",
  "function claimFounderTokens()",
  "function projectTreasury() view returns (uint256)",
  "function budgetRecipient() view returns (address)",
  "function budgetAmount() view returns (uint256)",
  "function budgetMemo() view returns (string)",
  "function pool() view returns (address)",
  "function nextMilestone() view returns (uint8)",
  "function voteOpen() view returns (bool)",
  "function voteEnd() view returns (uint256)",
  "function voteId() view returns (uint256)",
  "function voteMilestone() view returns (uint8)",
  "function votesFor() view returns (uint256)",
  "function votesAgainst() view returns (uint256)",
  "function contributions(address) view returns (uint256)",
  "function claimed(address) view returns (bool)",
  "function getClaimable(address) view returns (uint256)",
  "function hasVoted(uint256, address) view returns (bool)",
  "function milestonePassed(uint8) view returns (bool)"
]);

export const tokenAbi = parseAbi([
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)"
]);

export const poolAbi = parseAbi([
  "function token0() view returns (address)",
  "function token1() view returns (address)",
  "function getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)",
  "function getAmountOut(address tokenIn, uint256 amountIn) view returns (uint256)",
  "function swapExactIn(address tokenIn, uint256 amountIn, uint256 minOut, address to) returns (uint256)"
]);
