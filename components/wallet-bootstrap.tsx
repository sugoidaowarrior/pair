"use client";

import { useEffect } from "react";
import { ensureWallet } from "@/lib/wallet";

export function WalletBootstrap({ sub }: { sub: string | null }) {
  useEffect(() => {
    if (!sub) return;
    try {
      ensureWallet(sub);
    } catch {
      // The wallet page shows the actionable error if storage is unavailable.
    }
  }, [sub]);

  return null;
}
