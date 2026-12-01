import { isAddress } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";

export type StoredWallet = {
  address: string;
  privateKey: `0x${string}`;
  createdAt: string;
};

const STORAGE_PREFIX = "pair_wallet_";

export function walletStorageKey(sub: string): string {
  return `${STORAGE_PREFIX}${sub}`;
}

export function loadWallet(sub: string): StoredWallet | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(walletStorageKey(sub));
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<StoredWallet>;
    if (typeof data.privateKey !== "string" || !/^0x[a-fA-F0-9]{64}$/.test(data.privateKey)) return null;
    const account = privateKeyToAccount(data.privateKey as `0x${string}`);
    if (typeof data.address !== "string" || !isAddress(data.address)) return null;
    if (data.address.toLowerCase() !== account.address.toLowerCase()) return null;
    return {
      address: account.address,
      privateKey: data.privateKey as `0x${string}`,
      createdAt: typeof data.createdAt === "string" ? data.createdAt : new Date().toISOString()
    };
  } catch {
    return null;
  }
}

export function createWallet(sub: string): StoredWallet {
  if (typeof window === "undefined") throw new Error("A wallet can only be created in the browser.");
  const privateKey = generatePrivateKey();
  const account = privateKeyToAccount(privateKey);
  const wallet: StoredWallet = {
    address: account.address,
    privateKey,
    createdAt: new Date().toISOString()
  };
  window.localStorage.setItem(walletStorageKey(sub), JSON.stringify(wallet));
  window.dispatchEvent(new CustomEvent("pair:wallet", { detail: wallet }));
  return wallet;
}

export function ensureWallet(sub: string): StoredWallet {
  return loadWallet(sub) ?? createWallet(sub);
}

export function getWalletAccount(wallet: StoredWallet) {
  return privateKeyToAccount(wallet.privateKey);
}
