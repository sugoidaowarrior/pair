"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Toast, useToast } from "./toast";
import { useAgentLive } from "@/lib/use-agent-live";

type TabKey = "overview" | "signal" | "proof" | "milestones" | "room";

const tabs: { key: TabKey; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "signal", label: "Signal" },
  { key: "proof", label: "Proof" },
  { key: "milestones", label: "Milestones" },
  { key: "room", label: "Room" }
];

export function ProjectExperience({
  signedIn,
  xHandle,
  token
}: {
  signedIn: boolean;
  xHandle?: string | null;
  token: string;
}) {
  const [tab, setTab] = useState<TabKey>("overview");
  const [commitOpen, setCommitOpen] = useState(false);
  const [amount, setAmount] = useState("250");
  const { message, show } = useToast();
  const { snapshot: agents } = useAgentLive(xHandle || undefined);
  const proof = agents?.proof;
  const signal = agents?.signal;
  const x = proof?.x;
  const ethos = proof?.ethos;
  const buildCheck = proof?.checks.find((check) => check.id === "build");
  const negative = ethos?.negative ?? null;
  const proofStatus = proof?.status ?? "Reading";
  const scores = signal?.scores ?? { attention: 0, evidence: 0, crowding: 0, whiteSpace: 0 };

  const numeric = Number(amount);
  const receive =
    Number.isFinite(numeric) && numeric > 0 ? Math.round(numeric / 0.073).toLocaleString("en-US") : "0";

  useEffect(() => {
    if (!commitOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCommitOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [commitOpen]);

  function openCapTable() {
    setTab("overview");
    window.setTimeout(() => {
      document.getElementById("cap")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Helio sections">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`tab${tab === item.key ? " active" : ""}`}
            role="tab"
            id={`tab-${item.key}`}
            aria-selected={tab === item.key}
            aria-controls={`panel-${item.key}`}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="project-grid">
        <div className="project-main">
          <div
            className={`tab-panel${tab === "overview" ? " active" : ""}`}
            id="panel-overview"
            role="tabpanel"
            aria-labelledby="tab-overview"
            hidden={tab !== "overview"}
          >
            <section className="block">
              <div className="eyebrow">The build</div>
              <h2>A working console, not a deck.</h2>
              <p>
                Helio runs a console for data center grid operators. Three pilot sites are live. The model shows load,
                price, and margin in one view. The raise funds ten sites and the second region.
              </p>
              <p>
                The first site went live in July. The second and third in October. The console has 11,400 API calls and
                $4,200 in revenue. The site contracts and the model are in the room.
              </p>
            </section>

            <div className="console">
              <div className="console-top">
                <span>Helio console / Live</span>
                <span>26 Nov 2026</span>
              </div>
              <div className="console-bars" aria-hidden="true">
                <i style={{ height: "42%" }} />
                <i style={{ height: "58%" }} />
                <i style={{ height: "51%" }} />
                <i style={{ height: "74%" }} />
                <i style={{ height: "66%" }} />
                <i style={{ height: "92%" }} />
              </div>
              <div className="console-rows">
                <div className="console-row head">
                  <span>Site</span>
                  <span>Load</span>
                  <span>Margin</span>
                  <span>Revenue</span>
                </div>
                <div className="console-row">
                  <b>Lagos 1</b>
                  <span>94%</span>
                  <span>62%</span>
                  <span>$1,800</span>
                </div>
                <div className="console-row">
                  <b>Lagos 2</b>
                  <span>88%</span>
                  <span>59%</span>
                  <span>$1,400</span>
                </div>
                <div className="console-row">
                  <b>Abuja 1</b>
                  <span>91%</span>
                  <span>61%</span>
                  <span>$1,000</span>
                </div>
              </div>
            </div>

            <section className="block">
              <div className="eyebrow">The pair</div>
              <h2>Priced against a real stock.</h2>
              <p>
                The token is paired against NVDAc at launch. The pool holds the stock and the token. The stock belongs
                to the LPs. The token does not.
              </p>
              <p>
                This gives the market a unit with a real reference. It does not give the token a claim on NVDA. The pair
                is a market, not a promise.
              </p>
            </section>

            <section className="block" id="cap">
              <div className="eyebrow">The cap table</div>
              <h2>Founder supply is earned.</h2>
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
                Founder tokens unlock 10% per milestone. No founder tokens at close. Treasury tokens do not vote. The
                community allocation vests over 24 months.
              </div>
            </section>

            <section className="block">
              <div className="eyebrow">The risk</div>
              <h2>What can go wrong.</h2>
              <ul className="risk-list">
                <li>
                  <b>Concentration.</b> Three sites are not ten. The second region is unproven.
                </li>
                <li>
                  <b>Grid pricing.</b> Energy prices can move against the model.
                </li>
                <li>
                  <b>No stock claim.</b> The token is not a claim on NVDA or on the pool&apos;s stock.
                </li>
              </ul>
            </section>
          </div>

          <div
            className={`tab-panel${tab === "signal" ? " active" : ""}`}
            id="panel-signal"
            role="tabpanel"
            aria-labelledby="tab-signal"
            hidden={tab !== "signal"}
          >
            <section className="block">
              <div className="eyebrow">Signal report</div>
              <h2>{signal?.status === "Hot" ? "The trend is loud." : "Attention without evidence is noise."}</h2>
              <p>
                {signal?.thesis ?? "The first live reading is on its way."} The report is a hint, not a verdict.
              </p>
            </section>
            <div className="signal-grid">
              <div className="matrix" aria-label="Attention versus evidence">
                <div className="q" />
                <div className="q" />
                <div className="q" />
                <div className="q" />
                <span className="axis" style={{ left: "10px", top: "8px" }}>
                  High attention
                </span>
                <span className="axis" style={{ right: "10px", bottom: "8px" }}>
                  High evidence
                </span>
                <span className="axis" style={{ left: "10px", bottom: "8px" }}>
                  Low evidence
                </span>
                <span
                  className="dot"
                  style={{
                    left: `${8 + scores.attention * 0.82}%`,
                    top: `${8 + (100 - scores.evidence) * 0.82}%`,
                    background: "var(--terra)"
                  }}
                />
              </div>
              <div className="score-grid">
                <div className="score">
                  <div className="n">{scores.attention}</div>
                  <div className="l">Attention</div>
                </div>
                <div className="score">
                  <div className="n">{scores.evidence}</div>
                  <div className="l">Evidence</div>
                </div>
                <div className="score">
                  <div className="n">{scores.crowding}</div>
                  <div className="l">Crowding</div>
                </div>
                <div className="score">
                  <div className="n">{scores.whiteSpace}</div>
                  <div className="l">White space</div>
                </div>
              </div>
            </div>
            <p className="fine">
              {signal?.sources.length ?? 0} sources / confidence {signal?.confidence ?? 0}% /{" "}
              {signal?.status ?? "Reading"}
            </p>
          </div>

          <div
            className={`tab-panel${tab === "proof" ? " active" : ""}`}
            id="panel-proof"
            role="tabpanel"
            aria-labelledby="tab-proof"
            hidden={tab !== "proof"}
          >
            <section className="block">
              <div className="eyebrow">Proof report</div>
              <h2>
                {proof?.blocked
                  ? "A hard gate is open."
                  : proof?.status === "Verified"
                    ? "The founder checks out."
                    : "The proof is still forming."}
              </h2>
              <p>
                Live reading from the proof agent.{" "}
                {proof?.blocked
                  ? "The founder cannot raise until the flagged gate clears."
                  : "The report is a hint, not a verdict."}
              </p>
            </section>
            <div className="agent-card">
              <div className="agent-top">
                <b>Identity</b>
                <span className={`pill${proof?.blocked ? " is-blocked" : ""}`}>
                  {proofStatus} / {proof?.score ?? 0}
                </span>
              </div>
              <p>
                {x
                  ? `@${x.handle}. ${
                      x.followers !== null ? `${x.followers.toLocaleString("en-US")} followers` : "Audience pending"
                    }. ${
                      x.projectPosts !== null ? `${x.projectPosts} project posts in the sample` : "Project posts pending"
                    }.`
                  : "No founder X handle is bound."}{" "}
                Ethos {ethos?.score ?? "no score"} / {ethos?.level ?? "unrated"}.
              </p>
            </div>
            <div className="agent-card">
              <div className="agent-top">
                <b>Build</b>
                <span className="pill">{buildCheck?.tone === "pass" ? "Clear" : "Pending"}</span>
              </div>
              <p>
                {buildCheck?.result ?? "The build check is opening."}. The Helio console is live on Base Sepolia.
              </p>
            </div>
            <div className="agent-card">
              <div className="agent-top">
                <b>Fraud</b>
                <span className={`pill${negative !== null && negative > 10 ? " is-blocked" : ""}`}>
                  {negative !== null && negative > 10 ? "Flag" : "Clear"}
                </span>
              </div>
              <p>
                {negative !== null ? `${negative} negative reviews on Ethos.` : "No Ethos record."}{" "}
                {!x
                  ? "Bind the founder X to run the gates."
                  : proof?.blocked
                    ? "A hard gate is open."
                    : "No hard gate is open."}
              </p>
            </div>
            <p className="fine">
              Agents recommend. A human panel decides. Appeals are open.{" "}
              <Link href={x ? `/agents?x=${encodeURIComponent(x.handle)}` : "/agents"} className="link-btn">
                Open the live agent console
              </Link>
            </p>
          </div>

          <div
            className={`tab-panel${tab === "milestones" ? " active" : ""}`}
            id="panel-milestones"
            role="tabpanel"
            aria-labelledby="tab-milestones"
            hidden={tab !== "milestones"}
          >
            <section className="block">
              <div className="eyebrow">Tranches</div>
              <h2>Capital unlocks on evidence.</h2>
              <p>
                The raise is released in four tranches. The first tranche funds the build. The rest needs evidence and
                a vote.
              </p>
            </section>
            <div className="milestone">
              <span className="m">Close / 30%</span>
              <div>
                <h3>Build the first three sites</h3>
                <p>Released 18 Nov. Build started.</p>
              </div>
              <span className="amt">
                <b>$48,000</b>Released
              </span>
            </div>
            <div className="milestone">
              <span className="m">M1 / 30%</span>
              <div>
                <h3>Ten sites and $18K monthly</h3>
                <p>Vote ends 30 Nov. 37 investors can vote.</p>
              </div>
              <span className="amt">
                <b>$48,000</b>Voting
              </span>
            </div>
            <div className="milestone">
              <span className="m">M2 / 20%</span>
              <div>
                <h3>Twenty sites and $45K monthly</h3>
                <p>Locked until M1 passes.</p>
              </div>
              <span className="amt">
                <b>$32,000</b>Locked
              </span>
            </div>
            <div className="milestone">
              <span className="m">M3 / 20%</span>
              <div>
                <h3>Second region and $90K monthly</h3>
                <p>Locked until M2 passes.</p>
              </div>
              <span className="amt">
                <b>$32,000</b>Locked
              </span>
            </div>
            <p className="fine">The founder may buy unsold supply at the same price with investor approval.</p>
          </div>

          <div
            className={`tab-panel${tab === "room" ? " active" : ""}`}
            id="panel-room"
            role="tabpanel"
            aria-labelledby="tab-room"
            hidden={tab !== "room"}
          >
            <section className="block">
              <div className="eyebrow">The room</div>
              <h2>Every investor gets a seat.</h2>
              <p>
                Every wallet that backs the build enters the same room as the founder. The room holds the evidence, the
                questions, and the votes.
              </p>
            </section>
            <div className="room-preview">
              <div className="pinned">
                <div className="label">Milestone 1 / vote open</div>
                <h3>Three pilot sites live</h3>
                <p>
                  11,400 API calls / $4,200 revenue / 62% gross margin. The site contracts and the model are in the data
                  room.
                </p>
                <div className="row">
                  <span className="chip">3 files</span>
                  <span className="chip">26 Nov</span>
                  <span className="chip">Data room</span>
                  <button className="btn btn-primary btn-sm" type="button" onClick={() => show("Vote recorded on testnet")}>
                    Vote
                  </button>
                </div>
              </div>
              <Link className="btn btn-ghost btn-block" href={`/room?token=${token}`}>
                Enter the room
              </Link>
            </div>
          </div>
        </div>

        <aside className="raise-rail">
          <div className="raise-card">
            <div className="raise-head">
              <span className="label">Raising</span>
              <span className="pill">
                <span className="dot blue" />
                Demo
              </span>
            </div>
            <div className="raise-amount">$160,000</div>
            <div className="raise-sub">of $250,000 target / 64%</div>
            <div
              className="progress"
              role="progressbar"
              aria-label="Raise progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={64}
            >
              <i style={{ width: "64%" }} />
            </div>
            <button className="btn btn-primary btn-block" type="button" onClick={() => setCommitOpen(true)}>
              Back this build
            </button>
            <div className="rail-stats">
              <div>
                <span>Min ticket</span>
                <b>$0.50</b>
              </div>
              <div>
                <span>Target</span>
                <b>$250,000</b>
              </div>
              <div>
                <span>Investors</span>
                <b>37</b>
              </div>
              <div>
                <span>Paired with</span>
                <b>NVDAc</b>
              </div>
            </div>
            <div className="rail-note">Testnet demo. No funds move. The token has no financial rights on testnet.</div>
          </div>

          <div className="rail-card">
            <div className="label">The cap table</div>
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
            <div className="cap-note">Founder tokens unlock 10% per milestone. Treasury tokens do not vote.</div>
            <button className="link-btn mt2" type="button" onClick={openCapTable}>
              Open the cap table <span aria-hidden="true">→</span>
            </button>
          </div>

          <div className="rail-card">
            <div className="label">The room</div>
            <div className="room-line">
              <b>37 investors</b>
              <span>Every wallet gets a seat</span>
            </div>
            <Link className="btn btn-ghost btn-block mt3" href={`/room?token=${token}`}>
              Enter the room
            </Link>
          </div>
        </aside>
      </div>

      {commitOpen && (
        <div
          className="modal open"
          role="dialog"
          aria-modal="true"
          aria-labelledby="commit-title"
          onClick={() => setCommitOpen(false)}
        >
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" type="button" onClick={() => setCommitOpen(false)} aria-label="Close">
              ×
            </button>
            <div className="label">Back this build</div>
            <h2 id="commit-title">Helio / NVDAc</h2>
            {signedIn ? (
              <>
                <p className="tiny">Testnet demo. Your commitment is simulated.</p>
                <div className="amount-input">
                  <input
                    type="number"
                    value={amount}
                    min="0.5"
                    step="0.5"
                    aria-label="Amount in USDC"
                    onChange={(event) => setAmount(event.target.value)}
                  />
                  <span className="unit">USDC</span>
                </div>
                <div className="modal-row">
                  <span>You receive</span>
                  <b>{receive} HELIO</b>
                </div>
                <div className="modal-row">
                  <span>Valuation</span>
                  <b>$250,000</b>
                </div>
                <div className="modal-row">
                  <span>Lockup</span>
                  <b>12 months</b>
                </div>
                <div className="modal-row">
                  <span>Network</span>
                  <b>Base Sepolia</b>
                </div>
                <div className="notice">
                  Testnet demo. No funds move. The token has no financial rights on testnet. Nothing here is an offer to
                  sell securities.
                </div>
                <button
                  className="btn btn-primary btn-block mt3"
                  type="button"
                  onClick={() => {
                    setCommitOpen(false);
                    show("Commitment simulated. No funds moved.");
                  }}
                >
                  Commit test USDC
                </button>
              </>
            ) : (
              <>
                <p className="tiny">Sign in to back this build. The raise is a testnet demo.</p>
                <Link className="btn btn-primary btn-block mt3" href="/signin?next=/builds/helio">
                  Sign in to continue
                </Link>
              </>
            )}
            <button className="btn btn-ghost btn-block mt2" type="button" onClick={() => setCommitOpen(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <Toast message={message} />
    </>
  );
}
