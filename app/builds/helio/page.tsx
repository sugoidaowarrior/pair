import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { ProjectExperience } from "@/components/project-experience";
import { SiteFooter } from "@/components/site-footer";
import { getSession } from "@/lib/auth";

export const metadata = {
  title: "Helio / PAIR"
};

export default async function HelioPage() {
  const session = await getSession();

  return (
    <>
      <main className="wrap">
        <div className="crumb">
          <Link href="/builds" className="link-btn">
            Builds
          </Link>
          <span>/</span>
          <span>Helio</span>
        </div>
        <div className="demo-notice">
          <b>Demo build</b> / Testnet data / No funds move
        </div>

        <section className="project-banner">
          <div className="project-title">
            <div className="eyebrow">AI / Base Sepolia</div>
            <h1>Helio</h1>
            <p className="lead">
              AI grid optimization for data centers. A working console, three pilot sites, and a stock paired raise.
            </p>
            <div className="project-tags">
              <span className="pill">Proof live</span>
              <span className="pill">Signal live</span>
              <span className="pill">Built since 2024</span>
            </div>
            <div className="founder-row">
              <Avatar name="Ada Okafor" />
              <div>
                <b>Ada Okafor</b>
                <span>Founder / Lagos / 4 years in grid software</span>
              </div>
            </div>
            <div className="project-facts">
              <div>
                <b>3</b>
                <span>Pilot sites</span>
              </div>
              <div>
                <b>11,400</b>
                <span>API calls</span>
              </div>
              <div>
                <b>$4,200</b>
                <span>Revenue</span>
              </div>
            </div>
          </div>

          <div className="pair-card">
            <div className="pair-head">
              <span className="label">
                Helio / <span className="ticker">NVDAc</span>
              </span>
              <span className="tiny">30 day / Live stock feed</span>
            </div>
            <div className="pair-big">
              0.00042 <span>NVDAc</span>
            </div>
            <div className="pair-usd">
              $0.073 USD <span className="pos">Up 12.4% this month</span>
            </div>
            <svg className="pair-chart" viewBox="0 0 420 118" preserveAspectRatio="none" aria-hidden="true">
              <line x1="0" y1="24" x2="420" y2="24" stroke="#dfcbb4" />
              <line x1="0" y1="58" x2="420" y2="58" stroke="#dfcbb4" />
              <line x1="0" y1="92" x2="420" y2="92" stroke="#dfcbb4" />
              <path
                d="M0,96 L30,88 L60,92 L90,78 L120,82 L150,68 L180,72 L210,58 L240,62 L270,48 L300,52 L330,38 L360,42 L390,28 L420,32"
                fill="none"
                stroke="#b5522c"
                strokeWidth="1.6"
              />
              <circle cx="420" cy="32" r="3" fill="#b5522c" />
            </svg>
            <div className="pair-stats">
              <div>
                <b>64%</b>
                <span>Funded</span>
              </div>
              <div>
                <b>$48K</b>
                <span>Liquidity</span>
              </div>
              <div>
                <b>12 mo</b>
                <span>LP lock</span>
              </div>
            </div>
            <div className="pair-note">
              Demo pricing uses the live stock feed. The stock belongs to the liquidity providers. The token is not a
              claim on NVDA.
            </div>
          </div>
        </section>

        <ProjectExperience
          signedIn={Boolean(session)}
          xHandle={session?.xHandle ?? null}
          token="0x107a7d0FE05e9e4b101b5Bc927A53fE830C2cf9c"
        />
      </main>
      <SiteFooter />
    </>
  );
}
