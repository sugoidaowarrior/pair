import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { displayName } from "@/lib/display";
import { requireRole } from "@/lib/auth";

export const metadata = {
  title: "Dashboard / PAIR"
};

export default async function DashboardPage() {
  const user = await requireRole("/dashboard", ["founder", "both"]);
  const firstName = displayName(user.name).split(" ")[0] || "founder";

  return (
    <main className="wrap">
      <div className="crumb">
        <Link href="/" className="link-btn">
          Founder
        </Link>
        <span>/</span>
        <Link href="/builds/helio" className="link-btn">
          Helio
        </Link>
        <span>/</span>
        <span>Dashboard</span>
      </div>

      <div className="dash">
        <aside className="dash-side">
          <div className="switch">
            <b>Helio</b>
            <span>Demo build</span>
          </div>
          <Link href="/dashboard" className="active">
            Overview
          </Link>
          <Link href="/raise/new">Submit an idea</Link>
          <Link href="#raise">My raise</Link>
          <Link href="#milestones">Milestones</Link>
          <Link href="#investors">Investors</Link>
          <Link href="/room">Room</Link>
          <Link href="/wallet">Wallet</Link>
          <div className="dash-note">Testnet mode. No KYC. Simulated USDC.</div>
        </aside>

        <div className="dash-main">
          <div className="dash-head">
            <div>
              <div className="eyebrow">Founder desk / Demo build / Signed in as {displayName(user.name)}</div>
              <h1>Welcome back, {firstName}.</h1>
              <p>Your demo raise is 64% funded. Milestone 1 vote is open.</p>
            </div>
            <div className="dash-actions">
              <Link className="btn btn-ghost" href="/builds/helio">
                View public page
              </Link>
              <Link className="btn btn-primary" href="/raise/new">
                Submit an idea
              </Link>
              {user.role === "both" && (
                <Link className="btn btn-ghost" href="/investor">
                  Investor desk
                </Link>
              )}
              <Link className="btn btn-ghost" href="/room">
                Post an update
              </Link>
            </div>
          </div>

          <div className="dash-stats" id="raise">
            <div className="stat-card">
              <div className="n">$160,000</div>
              <div className="l">Raised / 64% of target</div>
              <div className="d">Up $12,000 this week</div>
              <div className="stat-bar" aria-hidden="true">
                <i style={{ width: "64%" }} />
              </div>
            </div>
            <div className="stat-card">
              <div className="n">37</div>
              <div className="l">Investors</div>
              <div className="d">4 new this week</div>
            </div>
            <div className="stat-card">
              <div className="n">$48,000</div>
              <div className="l">Tranche 1 released</div>
              <div className="d">Close / 30% released</div>
            </div>
            <div className="stat-card">
              <div className="n">82 / 91</div>
              <div className="l">Signal / Proof scores</div>
              <div className="d">Confidence medium</div>
            </div>
          </div>

          <div className="dash-grid">
            <div className="panel-box" id="milestones">
              <h3>Tranche timeline</h3>
              <div className="tl-item">
                <span className="tl-dot done" />
                <div>
                  <div className="t">Close / $48,000</div>
                  <div className="s">Released 18 Nov. Build started. Founder tokens unlocked 0%.</div>
                </div>
                <span className="a">Released</span>
              </div>
              <div className="tl-item">
                <span className="tl-dot now" />
                <div>
                  <div className="t">Milestone 1 / $48,000</div>
                  <div className="s">Three sites live. Vote ends 30 Nov.</div>
                </div>
                <span className="a now">Voting</span>
              </div>
              <div className="tl-item">
                <span className="tl-dot" />
                <div>
                  <div className="t">Milestone 2 / $32,000</div>
                  <div className="s">Ten sites and $18K monthly.</div>
                </div>
                <span className="a">Locked</span>
              </div>
              <div className="tl-item">
                <span className="tl-dot" />
                <div>
                  <div className="t">Milestone 3 / $32,000</div>
                  <div className="s">Twenty sites and $45K monthly.</div>
                </div>
                <span className="a">Locked</span>
              </div>
            </div>

            <div className="panel-box">
              <h3>Next actions</h3>
              <div className="action">
                <span>Prepare milestone 2 evidence</span>
                <Link className="b" href="/room">
                  Start
                </Link>
              </div>
              <div className="action">
                <span>Answer 3 investor questions</span>
                <Link className="b" href="/room">
                  Open
                </Link>
              </div>
              <div className="action">
                <span>Review the pair chart</span>
                <Link className="b" href="/builds/helio">
                  View
                </Link>
              </div>
              <div className="action">
                <span>Update the room</span>
                <Link className="b" href="/room">
                  Open
                </Link>
              </div>
              <div className="panel-foot">Milestone 1 vote closes 30 Nov. 37 investors can vote.</div>
            </div>
          </div>

          <div className="panel-box mt4">
            <div className="section-head" style={{ border: 0, padding: 0, margin: "0 0 4px" }}>
              <h3>Pair performance</h3>
              <span className="tiny">30 day / Live stock feed</span>
            </div>
            <div className="pair-value">
              0.00042 <span>NVDAc</span> <span className="pos">Up 12.4%</span>
            </div>
            <svg style={{ height: "100px", width: "100%", marginTop: "6px" }} viewBox="0 0 420 100" preserveAspectRatio="none" aria-hidden="true">
              <line x1="0" y1="24" x2="420" y2="24" stroke="#dfcbb4" />
              <line x1="0" y1="56" x2="420" y2="56" stroke="#dfcbb4" />
              <line x1="0" y1="88" x2="420" y2="88" stroke="#dfcbb4" />
              <path
                d="M0,86 L30,80 L60,84 L90,70 L120,74 L150,60 L180,64 L210,50 L240,54 L270,40 L300,44 L330,30 L360,34 L390,20 L420,24"
                fill="none"
                stroke="#b5522c"
                strokeWidth="1.6"
              />
            </svg>
            <div className="fine" style={{ marginTop: "6px" }}>
              $0.073 USD / Liquidity $48K / LP lock 12 months.
            </div>
          </div>

          <div className="dash-grid mt4">
            <div className="panel-box" id="investors">
              <h3>Investor questions</h3>
              <div className="question">
                <Avatar name="Tunde K." />
                <div>
                  <div className="w">Tunde K. / verified investor</div>
                  <div className="q">What is the gross margin at 10 sites, not 3?</div>
                </div>
                <Link className="b" href="/room">
                  Reply
                </Link>
              </div>
              <div className="question">
                <Avatar name="Maya R." />
                <div>
                  <div className="w">Maya R. / verified investor</div>
                  <div className="q">Are the site contracts exclusive?</div>
                </div>
                <Link className="b" href="/room">
                  Reply
                </Link>
              </div>
              <div className="question">
                <Avatar name="Josh B." />
                <div>
                  <div className="w">Josh B. / verified investor</div>
                  <div className="q">When does the next tranche release?</div>
                </div>
                <Link className="b" href="/room">
                  Reply
                </Link>
              </div>
            </div>

            <div className="raise-card">
              <div className="label">Cap table</div>
              <div className="stack" aria-hidden="true">
                <i style={{ width: "30%", background: "var(--blue)" }} />
                <i style={{ width: "15%", background: "var(--green)" }} />
                <i style={{ width: "45%", background: "var(--line-2)" }} />
                <i style={{ width: "10%", background: "var(--ink)" }} />
              </div>
              <div className="cap-labels">
                <span>Founder 30%</span>
                <span>Investors 15%</span>
                <span>Treasury 45%</span>
                <span>Community 10%</span>
              </div>
              <div className="cap-note">
                Founder tokens unlock 10% per milestone. No founder tokens at close. Treasury tokens do not vote.
              </div>
              <Link className="link-btn mt2" href="/builds/helio#cap">
                Open the cap table <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
