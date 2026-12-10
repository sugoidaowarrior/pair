"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Explore", match: (path: string) => path === "/" },
  { href: "/builds", label: "Builds", match: (path: string) => path.startsWith("/builds") },
  { href: "/room", label: "Rooms", match: (path: string) => path.startsWith("/room") },
  { href: "/agents", label: "Agents", match: (path: string) => path.startsWith("/agents") },
  { href: "/docs", label: "Docs", match: (path: string) => path.startsWith("/docs") }
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <details className="nav-mobile">
      <summary aria-label="Open navigation">
        <span />
        <span />
        <span />
      </summary>
      <div className="nav-mobile-panel">
        {links.map((link) => {
          const active = link.match(pathname);
          return (
            <Link
              key={link.label}
              href={link.href}
              className={active ? "is-active" : undefined}
              aria-current={active ? "page" : undefined}
              onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
    </details>
  );
}
