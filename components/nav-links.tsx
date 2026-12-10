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

export function NavLinks() {
  const pathname = usePathname();

  return (
    <nav className="nav-links" aria-label="Primary">
      {links.map((link) => {
        const active = link.match(pathname);
        const className = `nav-link${active ? " active" : ""}`;
        if (link.href === "/" || link.href.startsWith("/#")) {
          return (
            <a
              key={link.label}
              href={link.href}
              className={className}
              aria-current={active ? "page" : undefined}
            >
              {link.label}
            </a>
          );
        }
        return (
          <Link
            key={link.label}
            href={link.href}
            className={className}
            aria-current={active ? "page" : undefined}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
