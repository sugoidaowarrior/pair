import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { ProjectExperience } from "@/components/project-experience";
import { SiteFooter } from "@/components/site-footer";
import { getSession } from "@/lib/auth";
import { LIVE_PROJECT } from "@/lib/live-project";
import { readRoomProject } from "@/lib/room-project";

export const metadata = {
  title: "NearHr / PAIR"
};

export default async function NearHrPage() {
  const [session, room] = await Promise.all([getSession(), readRoomProject(LIVE_PROJECT.token)]);
  const progress = room ? Math.round(room.progress) : 0;
  const target = room?.target ?? "800";
  const currency = room?.currency ?? "USDC";
  const daysLeft = room?.daysLeft ?? 0;

  return (
    <>
      <main className="wrap">
        <div className="crumb">
          <Link href="/builds" className="link-btn">
            Builds
          </Link>
          <span>/</span>
          <span>NearHr</span>
        </div>
        <div className="demo-notice">
          <b>Live build</b> / Base Sepolia / Testnet
        </div>

        <section className="project-banner">
          <div className="project-title">
            <div className="eyebrow">Payroll / Base Sepolia</div>
            <h1>NearHr</h1>
            <p className="lead">
              Payroll for distributed teams. One console for people, invoices, and USDC payouts, with a live build
              investors can inspect.
            </p>
            <div className="project-tags">
              <span className="pill">Proof live</span>
              <span className="pill">Signal live</span>
              <span className="pill">USDC payouts</span>
            </div>
            <div className="founder-row">
              <Avatar name={LIVE_PROJECT.founder} />
              <div>
                <b>{LIVE_PROJECT.founder}</b>
                <span>Founder / Lagos / building NearHr</span>
              </div>
            </div>
            <div className="founder-links">
              <a href={`https://x.com/${LIVE_PROJECT.founderX}`} target="_blank" rel="noreferrer">
                @{LIVE_PROJECT.founderX} on X
              </a>
              <a href={LIVE_PROJECT.ethosHref} target="_blank" rel="noreferrer">
                Open the founder Ethos score
              </a>
            </div>
            <div className="project-facts">
              <div>
                <b>Live</b>
                <span>Working console</span>
              </div>
              <div>
                <b>USDC</b>
                <span>Payout rail</span>
              </div>
              <div>
                <b>Base</b>
                <span>Testnet</span>
              </div>
            </div>
          </div>

          <div className="pair-card">
            <div className="pair-head">
              <span className="label">
                NearHr / <span className="ticker">{LIVE_PROJECT.stock}</span>
              </span>
              <span className="tiny">USDC paired / Base Sepolia</span>
            </div>
            <div className="pair-big">Not priced yet</div>
            <div className="pair-usd">The pool opens when the raise finalizes.</div>
            <svg className="pair-chart" viewBox="0 0 420 118" preserveAspectRatio="none" aria-hidden="true">
              <line x1="0" y1="24" x2="420" y2="24" stroke="#dfcbb4" />
              <line x1="0" y1="58" x2="420" y2="58" stroke="#dfcbb4" />
              <line x1="0" y1="92" x2="420" y2="92" stroke="#dfcbb4" />
              <path d="M0,64 L420,64" fill="none" stroke="#b5522c" strokeWidth="1.6" />
            </svg>
            <div className="pair-stats">
              <div>
                <b>{progress}%</b>
                <span>Funded</span>
              </div>
              <div>
                <b>{target}</b>
                <span>Target {currency}</span>
              </div>
              <div>
                <b>{daysLeft}</b>
                <span>Days left</span>
              </div>
            </div>
            <div className="pair-note">
              V1 raises pair the token with USDC. Stock paired raises stay behind the V2 compliance adapter roadmap.
              The NVDAc reference is a V2 preview concept, not the live pair.
            </div>
          </div>
        </section>

        <ProjectExperience
          signedIn={Boolean(session)}
          xHandle={session?.xHandle ?? LIVE_PROJECT.founderX}
          token={LIVE_PROJECT.token}
          currency={currency}
        />
      </main>
      <SiteFooter />
    </>
  );
}
