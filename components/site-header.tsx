import Link from "next/link";
import type { SessionUser } from "@/lib/auth";
import { displayName } from "@/lib/display";
import { Avatar } from "./avatar";
import { Brand } from "./brand";
import { NavLinks } from "./nav-links";
import { WalletLink } from "./wallet-link";

export function SiteHeader({ session }: { session: SessionUser | null }) {
  return (
    <header className="nav">
      <div className="wrap nav-in">
        <div className="nav-left">
          <Brand />
        </div>
        <NavLinks />
        <div className="nav-right">
          {session ? (
            <>
              <WalletLink />
              <div className="nav-user">
                <Avatar name={session.name} src={session.picture} />
                <div className="nav-user-name">
                  {displayName(session.name)}
                  <span className="nav-user-meta">
                    {session.provider === "google" ? "Google" : session.username ? `@${session.username}` : "X"}
                  </span>
                </div>
              </div>
              <form action="/api/auth/signout" method="post">
                <button className="signout-btn" type="submit">
                  Sign out
                </button>
              </form>
              <Link href="/dashboard" className="btn btn-ghost btn-sm nav-dashboard">
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link href="/signin" className="nav-link">
                Sign in
              </Link>
              <Link href="/signin?next=/dashboard" className="btn btn-ghost">
                Start a raise
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
