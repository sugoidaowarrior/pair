import type { Address } from "viem";

export type RoomProject = {
  token: Address;
  raise: Address | null;
  name: string;
  symbol: string;
  founder: Address;
  state: number;
  stateLabel: string;
  committed: string;
  target: string;
  currency: string;
  progress: number;
  daysLeft: number;
  deadline: number;
  voteOpen: boolean;
  pool: Address | null;
};
