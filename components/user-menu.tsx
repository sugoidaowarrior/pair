"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { SessionUser } from "@/lib/auth";
import { displayName } from "@/lib/display";
import { Avatar } from "./avatar";
import { RoleSwitch } from "./role-switch";

const roleName: Record<SessionUser["role"], string> = {
  founder: "Founder",
  investor: "Investor",
  both: "Both"
};

export function UserMenu({ session }: { session: SessionUser }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const desk = session.role === "investor" ? "/investor" : "/dashboard";

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    function close(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  return (
    <div className="user-menu" ref={root}>
      <button
        type="button"
        className="user-menu-trigger"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((current) => !current)}
      >
        <Avatar name={session.name} src={session.picture} />
        <span className="user-menu-copy">
          <b>{displayName(session.name)}</b>
          <em>{roleName[session.role]}</em>
        </span>
        <svg className="user-menu-chevron" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>

      {open && (
        <div className="user-menu-panel" role="menu">
          <div className="user-menu-head">
            <Avatar name={session.name} src={session.picture} />
            <div>
              <b>{displayName(session.name)}</b>
              <span>{roleName[session.role]}</span>
            </div>
          </div>

          {session.role === "both" && (
            <div className="user-menu-role">
              <span className="label">Desk</span>
              <RoleSwitch />
            </div>
          )}

          <Link href={desk} className="user-menu-item" role="menuitem" onClick={() => setOpen(false)}>
            Open {session.role === "investor" ? "investor desk" : "founder desk"}
          </Link>
          <Link href="/wallet" className="user-menu-item" role="menuitem" onClick={() => setOpen(false)}>
            Browser wallet
          </Link>
          {session.xHandle && (
            <Link
              href={`/agents?x=${encodeURIComponent(session.xHandle)}`}
              className="user-menu-item"
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              <span>Founder X</span>
              <em>@{session.xHandle}</em>
            </Link>
          )}

          <form action="/api/auth/signout" method="post" className="user-menu-signout-form">
            <button type="submit" className="user-menu-signout" role="menuitem">
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
