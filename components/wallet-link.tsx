"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function WalletLink() {
  const pathname = usePathname();
  const active = pathname === "/wallet" || pathname.startsWith("/wallet/");

  return (
    <Link
      href="/wallet"
      className={`nav-link${active ? " active" : ""}`}
      aria-current={active ? "page" : undefined}
    >
      Wallet
    </Link>
  );
}
