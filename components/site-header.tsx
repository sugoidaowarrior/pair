import Link from "next/link";
import { roleLabel, type SessionUser } from "@/lib/auth";
import { displayName } from "@/lib/display";
import { Avatar } from "./avatar";
import { Brand } from "./brand";
import { NavLinks } from "./nav-links";
import { RoleSwitch } from "./role-switch";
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
                  <span className="nav-user-meta">{roleLabel(session.role)}</span>
                </div>
              </div>
              <form action="/api/auth/signout" method="post">
                <button className="signout-btn" type="submit">
                  Sign out
                </button>
              </form>
              {session.role === "both" ? (
                <RoleSwitch />
              ) : (
                <Link
                  href={session.role === "investor" ? "/investor" : "/dashboard"}
                  className="btn btn-ghost btn-sm nav-dashboard"
                >
                  {session.role === "investor" ? "Investor desk" : "Dashboard"}
                </Link>
              )}
            </>
          ) : (
            <>
              <Link href="/signin" className="nav-link">
                Sign in
              </Link>
              <Link href="/signin?role=founder&next=/dashboard" className="btn btn-ghost">
                Start a raise
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
