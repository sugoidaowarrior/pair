"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function RoleSwitch() {
  const pathname = usePathname();
  const founder = pathname.startsWith("/dashboard") || pathname.startsWith("/raise/new");
  const investor = pathname.startsWith("/investor");

  return (
    <div className="role-switch" aria-label="Switch desk">
      <Link
        href="/dashboard"
        className={founder ? "active" : ""}
        aria-current={founder ? "page" : undefined}
      >
        Founder
      </Link>
      <Link
        href="/investor"
        className={investor ? "active" : ""}
        aria-current={investor ? "page" : undefined}
      >
        Investor
      </Link>
    </div>
  );
}
