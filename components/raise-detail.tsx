"use client";

import { useEffect, useMemo, useState } from "react";
import { createPublicClient, http, type Address } from "viem";
import { baseSepolia } from "viem/chains";
import type { SessionUser } from "@/lib/auth";
import { raiseAbi } from "@/lib/contracts";
import { RaiseDetailLegacy } from "@/components/raise-detail-legacy";
import { RaiseDetailV2 } from "@/components/raise-detail-v2";

export function RaiseDetail({ address, user }: { address: Address; user: SessionUser }) {
  const [version, setVersion] = useState<"v1" | "v2" | null>(null);
  const rpcUrl = process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC;
  const publicClient = useMemo(
    () => createPublicClient({ chain: baseSepolia, transport: http(rpcUrl || undefined) }),
    [rpcUrl]
  );

  useEffect(() => {
    let current = true;
    publicClient
      .readContract({ address, abi: raiseAbi, functionName: "usdc" })
      .then(() => {
        if (current) setVersion("v2");
      })
      .catch(() => {
        if (current) setVersion("v1");
      });
    return () => {
      current = false;
    };
  }, [address, publicClient]);

  if (version === "v1") return <RaiseDetailLegacy address={address} user={user} />;
  if (version === "v2") return <RaiseDetailV2 address={address} user={user} />;

  return (
    <section className="live-loading-card" aria-live="polite">
      <div className="live-loading">Reading the raise...</div>
      <div className="live-skeleton" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </section>
  );
}
