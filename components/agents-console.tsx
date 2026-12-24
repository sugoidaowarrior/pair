"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import type { AgentCheck, AgentSnapshot } from "@/lib/agents/types";
import { useAgentLive } from "@/lib/use-agent-live";

type FeedItem = {
  id: string;
  at: number;
  agent: "proof" | "signal";
  text: string;
  tone: AgentCheck["tone"];
};

const FALLBACK_SCORES = { attention: 0, evidence: 0, crowding: 0, whiteSpace: 0 };

function clock(value: number) {
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });
}

function ago(value: number) {
  const seconds = Math.max(0, Math.floor((Date.now() - value) / 1000));
  if (seconds < 2) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  return `${Math.floor(seconds / 60)}m ago`;
}

function cleanHandle(value: string) {
  return value.trim().replace(/^@+/, "");
}

function AgentCheckList({ checks }: { checks: AgentCheck[] }) {
  return (
    <ul className="agent-checks">
      {checks.map((check) => (
        <li key={check.id} className={check.blocked ? "is-blocked" : undefined}>
          <i className={`agent-check-dot is-${check.tone}`} aria-hidden="true" />
          <span>
            {check.label}
            {check.hardGate && <em className="agent-gate">Gate</em>}
          </span>
          <b className={`is-${check.tone}`} title={check.result}>{check.result}</b>
        </li>
      ))}
    </ul>
  );
}

function Ring({ score }: { score: number }) {
  return (
    <div
      className="agent-ring"
      style={{ "--agent-score": `${Math.max(0, Math.min(100, score))}%` } as CSSProperties}
      role="img"
      aria-label={`Proof score ${score} out of 100`}
    >
      <b>{score}</b>
      <span>proof</span>
    </div>
  );
}

function SignalScores({ signal }: { signal?: AgentSnapshot["signal"] }) {
  const scores = signal?.scores ?? FALLBACK_SCORES;
  const rows = [
    { id: "attention", label: "Attention", value: scores.attention },
    { id: "evidence", label: "Evidence", value: scores.evidence },
    { id: "crowding", label: "Crowding", value: scores.crowding },
    { id: "white-space", label: "White space", value: scores.whiteSpace }
  ];

  return (
    <div className="agent-signal-grid">
      {rows.map((row) => (
        <div className="agent-signal-score" key={row.id}>
          <div>
            <span>{row.label}</span>
            <b>{row.value}</b>
          </div>
          <div className={`agent-signal-track is-${row.id}`} aria-hidden="true">
            <i style={{ width: `${row.value}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function AgentsConsole() {
  const [inputHandle, setInputHandle] = useState("");
  const [activeHandle, setActiveHandle] = useState("");
  const [handleError, setHandleError] = useState<string | null>(null);
  const { snapshot, connected, loading, checking, error, refresh } = useAgentLive(activeHandle || undefined);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const seen = useRef<Record<string, string>>({});
  const lastBeat = useRef(0);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search).get("x");
    const clean = cleanHandle(query ?? "");
    if (clean && /^[A-Za-z0-9_]{1,15}$/.test(clean)) {
      setInputHandle(clean);
      setActiveHandle(clean);
    }
  }, []);

  useEffect(() => {
    setFeed([]);
    seen.current = {};
    lastBeat.current = 0;
  }, [activeHandle]);

  useEffect(() => {
    if (!snapshot) return;
    const now = Date.now();
    const items: FeedItem[] = [];

    const observe = (agent: "proof" | "signal", checks: AgentCheck[]) => {
      checks.forEach((check) => {
        const key = `${agent}-${check.id}`;
        if (seen.current[key] === check.result) return;
        seen.current[key] = check.result;
        items.push({
          id: `${key}-${now}`,
          at: now,
          agent,
          text: `${check.label}: ${check.result}`,
          tone: check.tone
        });
      });
    };

    observe("proof", snapshot.proof.checks);
    observe("signal", snapshot.signal.checks);

    if (items.length === 0 && now - lastBeat.current > 30_000) {
      items.push({
        id: `heartbeat-${now}`,
        at: now,
        agent: "proof",
        text: "Both agents completed a live scan of the founder, the build, and the trend field.",
        tone: "pass"
      });
      lastBeat.current = now;
    }

    if (items.length > 0) {
      lastBeat.current = now;
      setFeed((current) => [...items, ...current].slice(0, 24));
    }
  }, [snapshot]);

  function submitHandle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = cleanHandle(inputHandle);
    if (clean && !/^[A-Za-z0-9_]{1,15}$/.test(clean)) {
      setHandleError("Use the X handle, without spaces.");
      return;
    }
    setHandleError(null);
    setActiveHandle(clean);
  }

  const proof = snapshot?.proof;
  const signal = snapshot?.signal;
  const raise = snapshot?.raise;
  const x = proof?.x;
  const ethos = proof?.ethos;
  const isLive = Boolean(snapshot?.online);
  const connectedLabel = connected ? "Streaming live" : "Polling live";
  const shownHandle = activeHandle || snapshot?.handle || "";
  const sourceLabel = signal?.sources.length ? signal.sources.join(" / ") : "Waiting for a source";

  return (
    <>
      <header className="agents-head">
        <div>
          <div className="eyebrow">Agent console / Base Sepolia</div>
          <h1>
            Two agents. <em>Always on.</em>
          </h1>
          <p className="lead">
            The proof agent runs the founder's X against the four hard gates in the PAIR paper. The signal agent
            reads attention, evidence, crowding, and white space. Ethos is a booster, not a verdict. The agents
            observe on a five second loop while this page is open, and a scheduled heartbeat keeps them warm when it
            is not.
          </p>
        </div>
        <div className="agents-live-card" aria-live="polite">
          <span className="agent-live-line">
            <i className={isLive ? "agent-live-dot" : "agent-live-dot is-off"} />
            {isLive ? connectedLabel : "Agents reconnecting"}
          </span>
          <b>{snapshot ? `Scan ${clock(snapshot.observedAt)}` : "Awaiting the first scan"}</b>
          <span>{snapshot ? `Last observation ${ago(snapshot.observedAt)}` : "Opening the stream"}</span>
          <form className="agent-handle-form" onSubmit={submitHandle}>
            <label htmlFor="agent-handle">Founder X</label>
            <div>
              <span aria-hidden="true">@</span>
              <input
                id="agent-handle"
                value={inputHandle}
                onChange={(event) => setInputHandle(event.target.value)}
                placeholder="handle"
                autoComplete="off"
                spellCheck={false}
                maxLength={16}
              />
              <button type="submit">Check</button>
            </div>
            <small className={handleError ? "agent-handle-error" : undefined}>
              {handleError ??
                (shownHandle
                  ? `Reading @${shownHandle}. Set AGENT_X_HANDLE to bind the dashboard.`
                  : "No handle bound. Set AGENT_X_HANDLE for the dashboard.")}
            </small>
          </form>
          <button type="button" className="btn btn-ghost agent-check-now" onClick={() => void refresh()} disabled={checking}>
            {checking ? "Observing..." : "Observe now"}
          </button>
        </div>
      </header>

      <div className="agents-raise-strip">
        <div className="agents-raise-title">
          <span className="label">Live raise</span>
          <b>{raise ? `${snapshot?.project ?? "NearHr"} / ${raise.stateLabel}` : "Reading the raise"}</b>
        </div>
        <div className="agents-raise-progress">
          <div>
            <span>{raise ? `${raise.committed} of ${raise.target} ${raise.currency}` : "No chain snapshot yet"}</span>
            <em>{raise ? `${raise.progress.toFixed(1)}% of target` : "Awaiting the chain"}</em>
          </div>
          <div className="agents-raise-bar" aria-hidden="true">
            <i style={{ width: `${raise?.progress ?? 0}%` }} />
          </div>
        </div>
        <div className="agents-raise-facts">
          <span>{raise ? `${raise.daysLeft} days left` : "No deadline"}</span>
          <span>{raise?.price !== null && raise?.price !== undefined ? `Pair ${raise.price.toFixed(6)}` : "Pair pending"}</span>
          <a href={snapshot?.site.url ?? "https://pair-gilt.vercel.app"} target="_blank" rel="noreferrer">
            Build <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>

      {loading && !snapshot ? (
        <div className="agents-loading">Opening the agent stream...</div>
      ) : (
        <div className="agents-grid">
          <section className="agent-card">
            <div className="agent-card-head">
              <span className="agent-kicker">Agent I / Proof</span>
              <span className={`agent-state is-${proof?.status.toLowerCase() ?? "offline"}`}>
                <i />
                {proof?.status ?? "Offline"}
              </span>
            </div>
            <div className="agent-score-row">
              <Ring score={proof?.score ?? 0} />
              <div>
                <h2>Proof agent</h2>
                <p>
                  Reads the founder X, the build, and the fraud record. The hard gates come from the PAIR paper.
                  Ethos credibility is a booster, not a gate.
                </p>
              </div>
            </div>

            {proof?.blocked && (
              <div className="agent-blocked" role="status">
                <b>Hard gate failed.</b> This founder cannot raise until the flagged gate clears. The block is
                appealable.
              </div>
            )}

            <div className="agent-profile-row">
              {x ? (
                <a className="agent-x-profile" href={x.url} target="_blank" rel="noreferrer">
                  <span className="agent-x-mark">X</span>
                  <span>
                    <b>@{x.handle}</b>
                    <em>
                      {x.followers !== null ? `${x.followers.toLocaleString("en-US")} followers` : "Audience pending"}
                      {" / "}
                      {x.projectPosts !== null
                        ? `${x.projectPosts} project posts`
                        : "Project posts pending"}
                    </em>
                  </span>
                </a>
              ) : (
                <div className="agent-x-empty">
                  {shownHandle ? "The X profile is unavailable right now." : "Enter a founder X handle above."}
                </div>
              )}
              {ethos?.score !== null && ethos?.score !== undefined && (
                <a
                  className="agent-ethos-chip"
                  href={ethos.profileUrl ?? "https://app.ethos.network"}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span>Ethos</span>
                  <b>{ethos.score}</b>
                  <em>{ethos.level ?? "unrated"} / +{proof?.priority ?? 0}</em>
                </a>
              )}
            </div>

            <AgentCheckList checks={proof?.checks ?? []} />
            <div className="agent-card-foot">
              <span>{proof ? `Last scan ${clock(proof.observedAt)}` : "Offline"}</span>
              {raise ? (
                <Link href={`/raise/${raise.address}`}>
                  Open the raise <span aria-hidden="true">→</span>
                </Link>
              ) : (
                <Link href="/builds">
                  Explore builds <span aria-hidden="true">→</span>
                </Link>
              )}
            </div>
          </section>

          <section className="agent-card">
            <div className="agent-card-head">
              <span className="agent-kicker">Agent II / Signal</span>
              <span className={`agent-state is-${signal?.status.toLowerCase() ?? "offline"}`}>
                <i />
                {signal?.status ?? "Offline"}
              </span>
            </div>
            <div className="agent-pulse-row">
              <div className="agent-pulse-score">
                <b>{signal?.pulse ?? 0}</b>
                <span>pulse / 100</span>
              </div>
              <div className="agent-pulse-copy">
                <h2>Signal agent</h2>
                <p>
                  Reads the trend field against the build. Attention, evidence, crowding, and white space. A moon
                  shot reading, not a verdict.
                </p>
              </div>
            </div>
            <div className="agent-pulse-bar" aria-hidden="true">
              <i style={{ width: `${signal?.pulse ?? 0}%` }} />
              <b style={{ left: `${signal?.pulse ?? 0}%` }} />
            </div>
            <SignalScores signal={signal} />
            <div className="agent-confidence">
              <span>
                Confidence <b>{signal?.confidence ?? 0}%</b>
              </span>
              <span>
                {signal?.sources.length ?? 0} sources
              </span>
            </div>
            <p className="agent-thesis">{signal?.thesis ?? "The first reading is on its way."}</p>
            <AgentCheckList checks={signal?.checks ?? []} />
            <div className="agent-card-foot">
              <span>{signal ? `Last scan ${clock(signal.observedAt)}` : "Offline"}</span>
              <Link href={raise ? `/room?token=${raise.projectToken}` : "/room"}>
                Open the room <span aria-hidden="true">→</span>
              </Link>
            </div>
          </section>
        </div>
      )}

      {error && <p className="agents-error">{error}</p>}

      <section className="agents-bottom">
        <div className="agents-feed">
          <div className="agents-feed-head">
            <div>
              <span className="label">Live observations</span>
              <h2>What the agents see.</h2>
            </div>
            <span className="agent-live-line">
              <i className="agent-live-dot" />
              {connected ? "Streaming" : "Polling"}
            </span>
          </div>
          <div className="agents-feed-list">
            {feed.length === 0 ? (
              <div className="agents-feed-empty">The first observations are on their way.</div>
            ) : (
              feed.map((item) => (
                <div className="agents-feed-row" key={item.id}>
                  <time>{clock(item.at)}</time>
                  <span className={`agent-feed-mark is-${item.agent}`}>{item.agent === "proof" ? "P" : "S"}</span>
                  <p>{item.text}</p>
                  <i className={`agent-feed-tone is-${item.tone}`} aria-hidden="true" />
                </div>
              ))
            )}
          </div>
        </div>

        <aside className="agents-protocol">
          <span className="label">The protocol</span>
          <h2>Always watching.</h2>
          <p>
            The agents are stateless readers. Every scan reads the founder, the chain, and the build again, so the
            number you see is the number that exists now.
          </p>
          <dl>
            <div>
              <dt>Live stream</dt>
              <dd>Every five seconds</dd>
            </div>
            <div>
              <dt>Scheduled heartbeat</dt>
              <dd>Every five minutes</dd>
            </div>
            <div>
              <dt>Proof sources</dt>
              <dd>X profile, Ethos API, Base Sepolia, the build</dd>
            </div>
            <div>
              <dt>Signal sources</dt>
              <dd>{sourceLabel}</dd>
            </div>
          </dl>
          <p className="agents-fine">
            The proof score is a reading, not an audit. The signal pulse is not investment advice. No KYC. Testnet
            only.
          </p>
          <Link
            className="agents-research-link"
            href={shownHandle ? `/agents/research?x=${encodeURIComponent(shownHandle)}` : "/agents/research"}
          >
            Open the proof research <span aria-hidden="true">→</span>
          </Link>
        </aside>
      </section>
    </>
  );
}
