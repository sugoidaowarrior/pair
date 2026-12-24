"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createPublicClient, formatUnits, http, type Address } from "viem";
import { baseSepolia } from "viem/chains";
import {
  PAIR_FACTORY,
  factoryAbi,
  isPairConfigured,
  raiseAbi,
  raiseStateLabel,
  tokenAbi
} from "@/lib/contracts";
import { LIVE_PROJECT, liveProjectName } from "@/lib/live-project";

type LiveBuild = {
  address: Address;
  projectToken: Address;
  name: string;
  symbol: string;
  total: bigint;
  cap: bigint;
  deadline: bigint;
  state: number;
  currency: string;
};

export function LiveBuilds({ category = "All" }: { category?: string }) {
  const [items, setItems] = useState<LiveBuild[]>([]);
  const [loading, setLoading] = useState(true);
  const rpcUrl = process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC;
  const publicClient = useMemo(
    () => createPublicClient({ chain: baseSepolia, transport: http(rpcUrl || undefined) }),
    [rpcUrl]
  );

  useEffect(() => {
    if (!isPairConfigured()) {
      setLoading(false);
      return;
    }
    const factoryAddress = PAIR_FACTORY as Address;
    let cancelled = false;

    async function load() {
      try {
        let isV2 = true;
        try {
          await publicClient.readContract({ address: factoryAddress, abi: factoryAbi, functionName: "usdc" });
        } catch {
          isV2 = false;
        }
        const decimals = isV2 ? 6 : 18;
        const currency = isV2 ? "USDC" : "ETH";
        const count = await publicClient.readContract({
          address: factoryAddress,
          abi: factoryAbi,
          functionName: "raiseCount"
        });
        const list: LiveBuild[] = [];
        for (let index = BigInt(0); index < count; index++) {
          const raiseAddress = await publicClient.readContract({
            address: factoryAddress,
            abi: factoryAbi,
            functionName: "raises",
            args: [index]
          });
          const [projectToken, total, cap, deadline, state] = await Promise.all([
            publicClient.readContract({
              address: raiseAddress,
              abi: raiseAbi,
              functionName: "projectToken"
            }),
            publicClient.readContract({
              address: raiseAddress,
              abi: raiseAbi,
              functionName: "totalRaised"
            }),
            publicClient.readContract({
              address: raiseAddress,
              abi: raiseAbi,
              functionName: "hardCap"
            }),
            publicClient.readContract({
              address: raiseAddress,
              abi: raiseAbi,
              functionName: "deadline"
            }),
            publicClient.readContract({
              address: raiseAddress,
              abi: raiseAbi,
              functionName: "state"
            })
          ]);
          const [name, symbol] = await Promise.all([
            publicClient.readContract({ address: projectToken, abi: tokenAbi, functionName: "name" }),
            publicClient.readContract({ address: projectToken, abi: tokenAbi, functionName: "symbol" })
          ]);
          list.push({ address: raiseAddress, projectToken, name, symbol, total, cap, deadline, state, currency });
        }
        const onlyLive = list.filter(
          (item) =>
            item.address.toLowerCase() === LIVE_PROJECT.raise.toLowerCase() ||
            item.projectToken.toLowerCase() === LIVE_PROJECT.token.toLowerCase()
        );
        if (!cancelled) setItems(onlyLive);
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    const timer = window.setInterval(() => void load(), 15000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [publicClient]);

  if (loading) return <div className="live-loading">Reading the factory...</div>;
  const visible =
    category === "All"
      ? items
      : items.filter((item) =>
          item.projectToken.toLowerCase() === LIVE_PROJECT.token.toLowerCase() ? category === "Fintech" : false
        );
  if (items.length === 0) {
    return (
      <div className="builds-empty">
        <div className="empty-side">
          <div className="empty-big" aria-hidden="true">
            0
          </div>
          <div className="empty-label">Live builds</div>
        </div>
        <div className="empty-copy">
          <h2>No live builds yet.</h2>
          <p className="lead">
            The floor opens with the first working product. If you have shipped something, the first slot is yours.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/signin?role=founder&next=/dashboard">
              Start a raise
            </Link>
            <Link className="link-btn" href="/builds/nearhr">
              View NearHr <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (visible.length === 0) {
    return (
      <div className="builds-empty">
        <div className="empty-side">
          <div className="empty-big" aria-hidden="true">
            0
          </div>
          <div className="empty-label">{category} builds</div>
        </div>
        <div className="empty-copy">
          <h2>No {category} builds yet.</h2>
          <p className="lead">
            NearHr is the only live build in this testnet round. Clear the filter to see it.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/builds">
              Show all builds
            </Link>
            <Link className="link-btn" href="/builds/nearhr">
              View NearHr <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="live-builds">
      <div className="section-head">
        <div>
          <div className="eyebrow">Onchain builds</div>
          <h2>Live raises.</h2>
        </div>
        <div className="side">{visible.length} on Base Sepolia</div>
      </div>
      <div className="live-build-grid">
        {visible.map((item) => (
          <Link
            key={item.address}
            href={
              item.projectToken.toLowerCase() === LIVE_PROJECT.token.toLowerCase()
                ? LIVE_PROJECT.buildHref
                : `/raise/${item.address}`
            }
            className="live-build-card"
          >
            <div className="live-build-top">
              <span className="pill">
                <span className="dot blue" />
                {raiseStateLabel(item.state)}
              </span>
              <span className="tiny">{new Date(Number(item.deadline) * 1000).toLocaleDateString()}</span>
            </div>
            <h3>{liveProjectName(item.name)}</h3>
            <p>{item.symbol} / paired with {item.currency === "USDC" ? "USDC + test stock" : item.currency}</p>
            <div className="live-build-meta">
              <b>
                {formatUnits(item.total, item.currency === "USDC" ? 6 : 18)} {item.currency}
              </b>
              <span>
                of {formatUnits(item.cap, item.currency === "USDC" ? 6 : 18)} {item.currency}
              </span>
            </div>
            <span className="link-btn">
              Open the build <span aria-hidden="true">→</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
