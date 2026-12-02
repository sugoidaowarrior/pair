"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavSignInLink() {
  const pathname = usePathname();
  const active = pathname === "/signin";

  return (
    <Link
      href="/signin"
      className={`nav-link${active ? " active" : ""}`}
      aria-current={active ? "page" : undefined}
    >
      Sign in
    </Link>
  );
}
