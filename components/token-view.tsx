"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  createPublicClient,
  formatUnits,
  http,
  type Address
} from "viem";
import { baseSepolia } from "viem/chains";
import {
  PAIR_FACTORY,
  explorerAddress,
  factoryAbi,
  isPairConfigured,
  tokenAbi
} from "@/lib/contracts";
import { legacyRaiseForToken, liveProjectName } from "@/lib/live-project";

type TokenData = {
  name: string;
  symbol: string;
  decimals: number;
  totalSupply: bigint;
  raise: Address | null;
};

const ZERO = "0x0000000000000000000000000000000000000000";
const ALLOCATION = [
  { label: "Founder", value: 30, color: "var(--terra)", note: "Locked, milestone gated" },
  { label: "Investors", value: 50, color: "var(--s3)", note: "Released on claim" },
  { label: "Liquidity", value: 15, color: "var(--s4)", note: "Paired with NVDAc" },
  { label: "Treasury", value: 5, color: "var(--ink)", note: "Protocol reserve" }
];

export function TokenView({ address }: { address: Address }) {
  const [data, setData] = useState<TokenData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const rpcUrl = process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC;
  const publicClient = useMemo(
    () => createPublicClient({ chain: baseSepolia, transport: http(rpcUrl || undefined) }),
    [rpcUrl]
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [name, symbol, decimals, totalSupply] = await Promise.all([
          publicClient.readContract({ address, abi: tokenAbi, functionName: "name" }),
          publicClient.readContract({ address, abi: tokenAbi, functionName: "symbol" }),
          publicClient.readContract({ address, abi: tokenAbi, functionName: "decimals" }),
          publicClient.readContract({ address, abi: tokenAbi, functionName: "totalSupply" })
        ]);
        let raise: Address | null = null;
        if (isPairConfigured()) {
          try {
            const mapped = await publicClient.readContract({
              address: PAIR_FACTORY as Address,
              abi: factoryAbi,
              functionName: "raiseForToken",
              args: [address]
            });
            if (mapped && mapped.toLowerCase() !== ZERO) raise = mapped;
          } catch {
            // Tokens created outside the factory simply have no raise.
          }
        }
        if (!raise) {
          const legacy = legacyRaiseForToken(address);
          if (legacy) raise = legacy as Address;
        }
        if (!cancelled) setData({ name: liveProjectName(name), symbol, decimals, totalSupply, raise });
      } catch (reason) {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : "The token could not be read.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [address, publicClient]);

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this address", address);
    }
  }

  if (loading) {
    return <div className="tv-loading">Reading the token on Base Sepolia...</div>;
  }

  if (error || !data) {
    return (
      <div className="tv-loading">
        <b>This address is not a readable project token.</b>
        <span>{error ?? "The contract did not return ERC20 metadata."}</span>
      </div>
    );
  }

  const supply = formatUnits(data.totalSupply, data.decimals);
  const initial = data.name.trim().charAt(0).toUpperCase() || "P";

  return (
    <>
      <section className="tv-hero">
        <div className="tv-hero-main">
          <div className="tv-mark serif">{initial}</div>
          <div>
            <div className="eyebrow">Project token / Base Sepolia</div>
            <h1>{data.name}</h1>
            <div className="tv-ticker">{data.symbol} / paired with NVDAc test stock</div>
          </div>
        </div>
        <div className="tv-head-side">
          <span className="pill">Testnet</span>
          <a className="link-btn" href={explorerAddress(address)} target="_blank" rel="noreferrer">
            Basescan <span aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      <div className="tv-grid">
        <section className="tv-card">
          <span className="label">Supply</span>
          <h2>Fixed at {Number(supply).toLocaleString("en-US")}.</h2>
          <div className="tv-supply">
            <b>{Number(supply).toLocaleString("en-US")}</b>
            <span>{data.symbol} / fixed</span>
          </div>
          <div className="tv-allocation">
            {ALLOCATION.map((item) => (
              <div key={item.label}>
                <i style={{ background: item.color }} />
                <span>{item.label}</span>
                <b>{item.value}%</b>
                <em>{item.note}</em>
              </div>
            ))}
          </div>
          <p className="tv-note">
            The founder allocation is locked until milestone votes pass. The stock is liquidity, not a claim on NVDA.
          </p>
        </section>

        <section className="tv-card">
          <span className="label">Contract</span>
          <h2>The address.</h2>
          <div className="tv-address">
            <code>{address}</code>
            <button className="link-btn" type="button" onClick={() => void copyAddress()}>
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <div className="tv-address">
            <span className="label">Raise</span>
            {data.raise ? (
              <code>{`${data.raise.slice(0, 6)}…${data.raise.slice(-4)}`}</code>
            ) : (
              <span className="tv-ticker">Created outside a raise</span>
            )}
          </div>
          <div className="tv-actions">
            {data.raise && (
              <Link className="btn btn-primary" href={`/raise/${data.raise}`}>
                View the raise
              </Link>
            )}
            <Link className="btn btn-ghost" href={`/room?token=${address}`}>
              Enter the room
            </Link>
            <Link className="btn btn-ghost" href="/builds">
              Explore builds
            </Link>
          </div>
          <p className="tv-note">
            Testnet assets only. No real funds. No KYC. The token is a project token, not a security offering.
          </p>
        </section>
      </div>
    </>
  );
}
