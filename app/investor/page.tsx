import Link from "next/link";
import { InvestorDesk } from "@/components/investor-desk";
import { LiveBuilds } from "@/components/live-builds";
import { displayName } from "@/lib/display";
import { requireRole, roleLabel } from "@/lib/auth";

export const metadata = {
  title: "Investor desk / PAIR"
};

export default async function InvestorPage() {
  const user = await requireRole("/investor", ["investor", "both"]);

  return (
    <main className="wrap">
      <div className="crumb">
        <Link href="/builds" className="link-btn">
          Builds
        </Link>
        <span>/</span>
        <span>Investor desk</span>
      </div>

      <div className="dash">
        <aside className="dash-side">
          <div className="switch">
            <b>Investor desk</b>
            <span>{roleLabel(user.role)}</span>
          </div>
          <Link href="/investor" className="active">
            Overview
          </Link>
          <Link href="/builds">Live builds</Link>
          <Link href="/room">Rooms</Link>
          <Link href="/wallet">Wallet</Link>
          {user.role === "both" && <Link href="/dashboard">Founder view</Link>}
          <div className="dash-note">Testnet mode. No KYC. Simulated USDC.</div>
        </aside>

        <div className="dash-main">
          <div className="dash-head">
            <div>
              <div className="eyebrow">Investor desk / Signed in as {displayName(user.name)}</div>
              <h1>Back the build.</h1>
              <p>Live products, evidence in the room, and a position you can see.</p>
            </div>
            <div className="dash-actions">
              <Link className="btn btn-primary" href="/builds">
                Open the floor
              </Link>
              {user.role === "both" && (
                <Link className="btn btn-ghost" href="/dashboard">
                  Founder view
                </Link>
              )}
              <Link className="btn btn-ghost" href="/wallet">
                Wallet
              </Link>
            </div>
          </div>

          <InvestorDesk sub={user.sub} />

          <div className="mt4">
            <LiveBuilds />
          </div>
        </div>
      </div>
    </main>
  );
}
