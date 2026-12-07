import Link from "next/link";
import type { SessionUser } from "@/lib/auth";
import { Brand } from "./brand";
import { MobileNav } from "./mobile-nav";
import { NavLinks } from "./nav-links";
import { NavSignInLink } from "./nav-sign-in";
import { UserMenu } from "./user-menu";

export function SiteHeader({ session }: { session: SessionUser | null }) {
  return (
    <header className="nav">
      <div className="wrap nav-in">
        <div className="nav-left">
          <Brand />
        </div>
        <NavLinks />
        <div className="nav-right">
          <MobileNav />
          {session ? (
            <UserMenu session={session} />
          ) : (
            <>
              <NavSignInLink />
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
