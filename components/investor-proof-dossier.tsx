"use client";

import Link from "next/link";
import type { AgentSnapshot } from "@/lib/agents/types";
import { buildInvestorDossier, dossierSignalLine } from "@/lib/agents/dossier";

export function InvestorProofDossier({ snapshot }: { snapshot: AgentSnapshot | null }) {
  if (!snapshot) {
    return (
      <section className="proof-dossier is-loading" aria-live="polite">
        <div className="eyebrow">Investor proof dossier</div>
        <h3>The founder, line by line.</h3>
        <p>Opening the live proof agent. The detailed reading will appear here.</p>
      </section>
    );
  }

  const dossier = buildInvestorDossier(snapshot);
  const methodHref = dossier.handle
    ? `/agents/research?x=${encodeURIComponent(dossier.handle)}`
    : "/agents/research";
  const observed = new Date(dossier.observedAt).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });

  return (
    <section className="proof-dossier" aria-labelledby="proof-dossier-title" aria-live="polite">
      <header className="proof-dossier-head">
        <div>
          <div className="eyebrow">Investor proof dossier</div>
          <h3 id="proof-dossier-title">The founder, line by line.</h3>
          <p>{dossier.investorRead}</p>
        </div>
        <div className={`proof-dossier-score is-${dossier.blocked ? "flag" : "pass"}`}>
          <span>{dossier.verdict}</span>
          <b>{dossier.score}</b>
          <em>proof score</em>
          <small>Scan {observed}</small>
        </div>
      </header>

      <div className="proof-dossier-verdict">
        <span className="label">The reading</span>
        <p>{dossier.verdictDetail}</p>
      </div>

      <div className="proof-dossier-stats">
        <div>
          <b>{dossier.clearCount}</b>
          <span>Checks clear</span>
        </div>
        <div>
          <b>{dossier.checks.length}</b>
          <span>Checks read</span>
        </div>
        <div>
          <b>{dossier.openGates.length}</b>
          <span>Hard gates open</span>
        </div>
        <div>
          <b>{dossier.signal.confidence}%</b>
          <span>Signal confidence</span>
        </div>
      </div>

      {dossier.openGates.length > 0 && (
        <div className="proof-dossier-open">
          <span className="label">Open hard gate</span>
          {dossier.openGates.map((check) => (
            <div key={check.id}>
              <b>{check.label}</b>
              <span>{check.result}</span>
              <p>{check.why}</p>
            </div>
          ))}
        </div>
      )}

      <div className="proof-dossier-next">
        <span className="label">What would change the reading</span>
        <ul>
          {dossier.nextActions.map((action) => (
            <li key={action}>{action}</li>
          ))}
        </ul>
      </div>

      <div className="proof-dossier-checks">
        <div className="proof-dossier-checks-head">
          <div>
            <span className="label">The checks</span>
            <h4>Every gate, source, and weight.</h4>
          </div>
          <span>{dossierSignalLine(dossier)}</span>
        </div>
        {dossier.checks.map((check) => (
          <article className={`proof-dossier-check is-${check.tone}`} key={check.id}>
            <div className="proof-dossier-check-top">
              <div>
                <b>{check.label}</b>
                {check.hardGate && <em>Hard gate</em>}
              </div>
              <span className="proof-dossier-result">{check.result}</span>
            </div>
            <div className="proof-dossier-check-meta">
              <span>{check.source}</span>
              <span>{check.threshold}</span>
              <span>{check.weight}</span>
            </div>
            <p>{check.why}</p>
            <p className="proof-dossier-detail">{check.detail}</p>
            <div className="proof-dossier-check-foot">
              {check.sourceUrl && (
                <a href={check.sourceUrl} target="_blank" rel="noreferrer">
                  Open source <span aria-hidden="true">↗</span>
                </a>
              )}
              <span>{check.tone === "pass" ? "No action." : check.action}</span>
            </div>
          </article>
        ))}
      </div>

      <div className="proof-dossier-ledger">
        <div className="proof-dossier-checks-head">
          <div>
            <span className="label">Source ledger</span>
            <h4>Where the reading came from.</h4>
          </div>
          <span>{dossier.signal.sources.length} live sources</span>
        </div>
        <div className="proof-dossier-ledger-grid">
          {dossier.sourceLedger.map((source) => (
            <a
              className={`proof-dossier-source is-${source.tone}`}
              href={source.url ?? undefined}
              key={source.label}
              target={source.url ? "_blank" : undefined}
              rel={source.url ? "noreferrer" : undefined}
            >
              <span>{source.label}</span>
              <b>{source.value}</b>
              {source.url && <em>Open source ↗</em>}
            </a>
          ))}
        </div>
      </div>

      <footer className="proof-dossier-foot">
        <p>
          Agents recommend. A human panel decides. Appeals are open. The proof score is a reading, not an audit. The
          signal pulse is not investment advice.
        </p>
        <Link href={methodHref}>
          Read the full proof method <span aria-hidden="true">→</span>
        </Link>
      </footer>
    </section>
  );
}
