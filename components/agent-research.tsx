"use client";

import Link from "next/link";
import { useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { InvestorProofDossier } from "@/components/investor-proof-dossier";
import { useAgentLive } from "@/lib/use-agent-live";
import type { AgentCheck, AgentSnapshot } from "@/lib/agents/types";
import { LIVE_PROJECT } from "@/lib/live-project";

const THRESHOLDS: Record<string, string> = {
  "x-account": "A founder handle is bound",
  "x-age": "At least 90 days old",
  "x-audience": "At least 300 followers",
  "x-project": "At least 10 recent project posts",
  "x-fraud": "At most 10 negative Ethos reviews",
  ethos: "Credibility booster, never a gate",
  identity: "Name and avatar present",
  build: "The build returns HTTP 200",
  evidence: "The evidence page resolves",
  wallet: "A real founder address"
};

const SIGNAL_RULES = [
  {
    id: "attention",
    label: "Attention",
    copy: "Audience, recent project posts, Hacker News pickup, and raise progress.",
    detail: "Followers 45 / posts 15 / Hacker News 20 / raise 20"
  },
  {
    id: "evidence",
    label: "Evidence",
    copy: "The live build, the evidence page, real commitments, project posts, and a market price.",
    detail: "Build 30 / evidence 15 / commitments 20 / posts 10 / price 10"
  },
  {
    id: "crowding",
    label: "Crowding",
    copy: "How busy the field already is. GitHub repositories and Hacker News stories raise this number.",
    detail: "More crowded means less room for another build"
  },
  {
    id: "whiteSpace",
    label: "White space",
    copy: "The gap between chatter and shipped work. A high number means attention is ahead of the field.",
    detail: "Chatter minus the build field, centered at 50"
  }
];

const STEPS = [
  {
    n: "I",
    title: "Observe",
    copy: "Read the public X profile, the Ethos record, the Base Sepolia raise, the live build, the evidence page, GitHub, and Hacker News."
  },
  {
    n: "II",
    title: "Normalize",
    copy: "Turn every source into the same shape. A missing source is recorded as unknown, never guessed."
  },
  {
    n: "III",
    title: "Gate",
    copy: "Run the four hard gates before any score is shown. A failed gate blocks the raise and names the reason."
  },
  {
    n: "IV",
    title: "Score",
    copy: "Add the evidence weights and the Ethos booster. The score is a reading, not an audit."
  },
  {
    n: "V",
    title: "Publish",
    copy: "Stream the snapshot to the console every five seconds. A scheduled heartbeat keeps the reading warm."
  }
];

function cleanHandle(value: string) {
  return value.trim().replace(/^@+/, "");
}

function clock(value: number) {
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });
}

function toneLabel(tone: AgentCheck["tone"]) {
  if (tone === "pass") return "Clear";
  if (tone === "flag") return "Flag";
  return "Reading";
}

function ResearchRing({ score }: { score: number }) {
  return (
    <div
      className="research-ring"
      style={{ "--research-score": `${Math.max(0, Math.min(100, score))}%` } as CSSProperties}
      role="img"
      aria-label={`Proof score ${score} out of 100`}
    >
      <b>{score}</b>
      <span>proof</span>
    </div>
  );
}

function SourceCard({
  label,
  value,
  note,
  tone = "pending",
  href
}: {
  label: string;
  value: string;
  note: string;
  tone?: AgentCheck["tone"];
  href?: string;
}) {
  const body = (
    <>
      <div className="research-source-head">
        <span>{label}</span>
        <i className={`agent-check-dot is-${tone}`} aria-hidden="true" />
      </div>
      <b>{value}</b>
      <span>{note}</span>
    </>
  );
  return href ? (
    <a className="research-source" href={href} target="_blank" rel="noreferrer">
      {body}
      <em>Open source ↗</em>
    </a>
  ) : (
    <div className="research-source">{body}</div>
  );
}

export function AgentResearch({ initialHandle = "" }: { initialHandle?: string }) {
  const [input, setInput] = useState(initialHandle);
  const [handle, setHandle] = useState(cleanHandle(initialHandle));
  const { snapshot, connected, checking, loading, error, refresh } = useAgentLive(handle || undefined);
  const proof = snapshot?.proof;
  const signal = snapshot?.signal;
  const x = proof?.x ?? null;
  const ethos = proof?.ethos ?? null;
  const raise = snapshot?.raise ?? null;
  const site = snapshot?.site ?? null;
  const trends = snapshot?.trends ?? null;
  const shownHandle = handle || snapshot?.handle || LIVE_PROJECT.founderX;
  const ethosHref = ethos?.profileUrl ?? `https://app.ethos.network/profile/x/${shownHandle}`;
  const xHref = x?.url ?? `https://x.com/${shownHandle}`;
  const liveLabel = connected ? "Streaming live" : "Polling live";
  const proofChecks = proof?.checks ?? [];
  const signalChecks = signal?.checks ?? [];
  const signalScores = signal?.scores ?? { attention: 0, evidence: 0, crowding: 0, whiteSpace: 0 };
  const sources = signal?.sources ?? [];

  const sourceCards = useMemo(
    () => [
      {
        label: "X profile",
        value: x ? `@${x.handle}` : "Reading",
        note: x?.followers !== null && x?.followers !== undefined ? `${x.followers.toLocaleString("en-US")} followers` : "Profile pending",
        tone: x ? ("pass" as const) : ("pending" as const),
        href: xHref
      },
      {
        label: "Ethos",
        value: ethos?.score !== null && ethos?.score !== undefined ? `${ethos.score} / ${ethos.level ?? "unrated"}` : "No score",
        note: ethos ? `${ethos.negative ?? 0} negative reviews / ${ethos.humanVerified ? "human verified" : "no human check"}` : "The public record is still opening",
        tone: ethos ? ("pass" as const) : ("pending" as const),
        href: ethosHref
      },
      {
        label: "Base Sepolia",
        value: raise ? `${raise.committed} of ${raise.target} ${raise.currency}` : "Reading",
        note: raise ? `${raise.stateLabel} / ${raise.daysLeft} days left` : "The raise is not in the snapshot yet",
        tone: raise ? ("pass" as const) : ("pending" as const),
        href: raise ? `/raise/${raise.address}` : undefined
      },
      {
        label: "Live build",
        value: site?.ok ? `HTTP ${site.status ?? 200}` : "Unreachable",
        note: site?.latency !== null && site?.latency !== undefined ? `${site.latency}ms response` : "No response yet",
        tone: site?.ok ? ("pass" as const) : ("flag" as const),
        href: site?.url ?? LIVE_PROJECT.buildHref
      },
      {
        label: "Evidence",
        value: proofChecks.find((check) => check.id === "evidence")?.tone === "pass" ? "Reachable" : "Pending",
        note: "The research page and the build log",
        tone: proofChecks.find((check) => check.id === "evidence")?.tone ?? ("pending" as const),
        href: `${LIVE_PROJECT.buildHref}`
      },
      {
        label: "GitHub",
        value: trends?.githubRepos !== null && trends?.githubRepos !== undefined ? `${trends.githubRepos} repos` : "No reading",
        note: "Public repositories that mention the project",
        tone: trends?.githubRepos ? ("pass" as const) : ("pending" as const),
        href: "https://github.com/search?q=nearhr&type=repositories"
      },
      {
        label: "Hacker News",
        value: trends?.hnStories !== null && trends?.hnStories !== undefined ? `${trends.hnStories} stories` : "No reading",
        note: "Public discussion around the build",
        tone: trends?.hnStories ? ("pass" as const) : ("pending" as const),
        href: "https://hn.algolia.com/?q=nearhr"
      }
    ],
    [ethos, ethosHref, proofChecks, raise, site, trends, x, xHref]
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHandle(cleanHandle(input));
  }

  return (
    <div className="research-page">
      <header className="research-hero">
        <div>
          <div className="eyebrow">Agent research / Live method</div>
          <h1>
            How the <em>proof</em> is built.
          </h1>
          <p className="lead">
            A research desk for the two PAIR agents. Every source, every gate, and every weight is shown here so an
            investor can see exactly how the founder and the build were read.
          </p>
        </div>
        <aside className="research-live-card" aria-live="polite">
          <span className="agent-live-line">
            <i className={snapshot?.online ? "agent-live-dot" : "agent-live-dot is-off"} />
            {snapshot?.online ? liveLabel : "Agents reconnecting"}
          </span>
          <b>{snapshot ? `Scan ${clock(snapshot.observedAt)}` : "Awaiting the first scan"}</b>
          <span>{snapshot ? `${snapshot.project} / ${shownHandle}` : "Opening the live stream"}</span>
          <form onSubmit={submit}>
            <label htmlFor="research-handle">Founder X</label>
            <div>
              <span aria-hidden="true">@</span>
              <input
                id="research-handle"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="handle"
                maxLength={16}
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit">Read</button>
            </div>
          </form>
          <button className="btn btn-ghost research-refresh" type="button" onClick={() => void refresh()} disabled={checking}>
            {checking ? "Observing..." : "Observe now"}
          </button>
        </aside>
      </header>

      <section className="research-live-row" aria-label="Current live reading">
        <div className="research-score-card">
          <ResearchRing score={proof?.score ?? 0} />
          <div>
            <span className="label">Proof status</span>
            <b>{proof?.status ?? "Reading"}</b>
            <span>{proof?.blocked ? "A hard gate is open" : "No hard gate is open"}</span>
          </div>
        </div>
        <div className="research-score-card">
          <div className="research-pulse">{signal?.pulse ?? 0}</div>
          <div>
            <span className="label">Signal pulse</span>
            <b>{signal?.status ?? "Reading"}</b>
            <span>{signal?.confidence ?? 0}% confidence / {sources.length} sources</span>
          </div>
        </div>
        <div className="research-score-card">
          <div className="research-pulse is-ethos">{ethos?.score ?? 0}</div>
          <div>
            <span className="label">Ethos score</span>
            <b>{ethos?.level ?? "No record"}</b>
            <span>{ethos?.humanVerified ? "Human verified" : "Public record"}</span>
          </div>
        </div>
      </section>

      <section className="research-section" aria-labelledby="research-sources">
        <div className="research-section-head">
          <div>
            <span className="label">I / Sources</span>
            <h2 id="research-sources">What the agents read.</h2>
          </div>
          <span className="research-live-note">{snapshot ? `Last scan ${clock(snapshot.observedAt)}` : "No scan yet"}</span>
        </div>
        <div className="research-source-grid">{sourceCards.map((card) => <SourceCard key={card.label} {...card} />)}</div>
      </section>

      <section className="research-section" aria-labelledby="research-gates">
        <div className="research-section-head">
          <div>
            <span className="label">II / Gates</span>
            <h2 id="research-gates">The proof checks, one by one.</h2>
          </div>
          <span className="research-live-note">Four hard gates</span>
        </div>
        <div className="research-gate-table" role="table" aria-label="Proof gates">
          <div className="research-gate-row is-head" role="row">
            <span role="columnheader">Check</span>
            <span role="columnheader">Rule</span>
            <span role="columnheader">Live reading</span>
            <span role="columnheader">State</span>
          </div>
          {proofChecks.map((check) => (
            <div className={`research-gate-row is-${check.tone}`} role="row" key={check.id}>
              <b role="cell">
                {check.label}
                {check.hardGate && <em>Gate</em>}
              </b>
              <span role="cell">{THRESHOLDS[check.id] ?? "Live reading"}</span>
              <span role="cell">{check.result}</span>
              <span role="cell" className={`research-state is-${check.tone}`}>
                <i className={`agent-check-dot is-${check.tone}`} aria-hidden="true" />
                {toneLabel(check.tone)}
              </span>
            </div>
          ))}
        </div>
        <p className="research-caption">
          A clear check means the source answered. A reading check means the source has not answered yet. A flag is a
          known failure, not a guess.
        </p>
      </section>

      <InvestorProofDossier snapshot={snapshot} />

      <section className="research-section" aria-labelledby="research-signal">
        <div className="research-section-head">
          <div>
            <span className="label">III / Signal</span>
            <h2 id="research-signal">The signal model.</h2>
          </div>
          <span className="research-live-note">{signal?.thesis ?? "Waiting for the first reading."}</span>
        </div>
        <div className="research-signal-grid">
          {SIGNAL_RULES.map((rule) => {
            const score = signalScores[rule.id as keyof typeof signalScores];
            const check = signalChecks.find((item) => item.id === rule.id.replace("whiteSpace", "white-space"));
            return (
              <article className="research-signal-card" key={rule.id}>
                <div>
                  <span className="label">{rule.label}</span>
                  <b>{score}</b>
                </div>
                <div className="research-signal-track" aria-hidden="true">
                  <i style={{ width: `${score}%` }} />
                </div>
                <p>{rule.copy}</p>
                <span>{rule.detail}</span>
                {check && <em className={`research-state is-${check.tone}`}>{toneLabel(check.tone)}</em>}
              </article>
            );
          })}
        </div>
      </section>

      <section className="research-section" aria-labelledby="research-process">
        <div className="research-section-head">
          <div>
            <span className="label">IV / Process</span>
            <h2 id="research-process">How a scan runs.</h2>
          </div>
          <span className="research-live-note">Every five seconds while open</span>
        </div>
        <div className="research-process">
          {STEPS.map((step) => (
            <article className="research-step" key={step.n}>
              <span>{step.n}</span>
              <h3>{step.title}</h3>
              <p>{step.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="research-ethos" aria-labelledby="research-ethos-title">
        <div>
          <span className="label">The Ethos link</span>
          <h2 id="research-ethos-title">Read the founder, not just the token.</h2>
          <p>
            Ethos is an independent public reputation record. The proof agent reads the score, the account age, the
            negative review count, and the human verification state. It does not replace the hard gates.
          </p>
        </div>
        <div className="research-ethos-card">
          <div>
            <span>Ethos</span>
            <b>{ethos?.score ?? "No score"}</b>
            <em>{ethos?.level ?? "The record is still opening"}</em>
          </div>
          <a className="btn btn-primary" href={ethosHref} target="_blank" rel="noreferrer">
            Open the founder Ethos score <span aria-hidden="true">↗</span>
          </a>
        </div>
      </section>

      <footer className="research-foot">
        <p>
          Agents recommend. A human panel decides. Appeals are open. The proof score is a reading, not an audit. The
          signal pulse is not investment advice.
        </p>
        <div>
          <Link href="/agents">Back to the agent console <span aria-hidden="true">→</span></Link>
          <Link href={LIVE_PROJECT.buildHref}>Open NearHr <span aria-hidden="true">→</span></Link>
        </div>
      </footer>

      {error && <p className="agents-error">{error}</p>}
      {loading && !snapshot && <p className="research-loading">Opening the live proof stream...</p>}
    </div>
  );
}
