"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent
} from "react";
import { Avatar } from "@/components/avatar";
import { displayName } from "@/lib/display";
import { ensureWallet } from "@/lib/wallet";
import type { AgentCheck } from "@/lib/agents/types";
import { useAgentLive } from "@/lib/use-agent-live";
import { LIVE_PROJECT } from "@/lib/live-project";
import {
  allRanges,
  decimal,
  founderView,
  investorView,
  money,
  sliceSeries,
  type RangeKey,
  type Vote
} from "./dashboard-data";
import {
  CountUp,
  Donut,
  LineChart,
  ProgressRing,
  Sparkline,
  TrancheBars,
  VoteActions,
  VoteBar,
  votePercent
} from "./charts";

type Role = "founder" | "investor" | "both";
type View = "founder" | "investor";

type ShellUser = {
  sub: string;
  name: string;
  picture: string | null;
  role: Role;
  xHandle?: string | null;
};

const roleNames: Record<Role, string> = {
  founder: "Founder",
  investor: "Investor",
  both: "Both"
};

const DEMO_ROOM = LIVE_PROJECT.roomHref;

function stagger(index: number): CSSProperties {
  return { ["--i" as string]: Math.min(index, 4) } as CSSProperties;
}

function useActiveSection(ids: string[], initial: string) {
  const [active, setActive] = useState(initial);
  const key = ids.join("|");

  useEffect(() => {
    function update() {
      const items = ids
        .map((id) => {
          const node = document.getElementById(id);
          return { id, top: node ? node.getBoundingClientRect().top : Number.POSITIVE_INFINITY };
        })
        .sort((a, b) => a.top - b.top);
      const atBottom =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8;
      if (atBottom && items.length) {
        setActive(items[items.length - 1].id);
        return;
      }
      let current = items[0]?.id ?? ids[0];
      for (const item of items) {
        if (item.top <= window.innerHeight * 0.38) current = item.id;
      }
      setActive(current);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [key]);

  return [active, setActive] as const;
}

function shortenAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function WalletChip({ sub }: { sub: string }) {
  const [wallet, setWallet] = useState<string | null>(null);

  useEffect(() => {
    try {
      setWallet(ensureWallet(sub).address);
    } catch {
      setWallet(null);
    }
  }, [sub]);

  return (
    <Link href="/wallet" className="da-wallet" aria-label="Open your wallet">
      <span className="da-wallet-label">
        <i className="da-wallet-dot" aria-hidden="true" />
        Wallet
      </span>
      <b>{wallet ? shortenAddress(wallet) : "Browser wallet"}</b>
      <span>Base Sepolia / Testnet</span>
    </Link>
  );
}

function ThemeToggle({ theme, onToggle }: { theme: "light" | "dark"; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="da-icon-btn"
      onClick={onToggle}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="7.5" />
        <path className="da-theme-half" d="M12 4.5a7.5 7.5 0 0 1 0 15z" />
      </svg>
    </button>
  );
}

function AccountMenu({ user }: { user: ShellUser }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="da-account" ref={wrap}>
      <button
        type="button"
        className="da-account-trigger"
        onClick={() => setOpen((value) => !value)}
        aria-label="Open account menu"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Avatar name={user.name} src={user.picture} />
        <span className="da-account-caret" aria-hidden="true">
          <svg viewBox="0 0 12 8">
            <path d="m1 1 5 5 5-5" />
          </svg>
        </span>
      </button>
      {open && (
        <div className="da-account-menu" role="menu">
          <div className="da-account-id">
            <b>{displayName(user.name)}</b>
            <span>{roleNames[user.role]}</span>
          </div>
          <Link href="/wallet" role="menuitem" onClick={() => setOpen(false)}>
            Wallet
          </Link>
          <Link href={DEMO_ROOM} role="menuitem" onClick={() => setOpen(false)}>
            Rooms
          </Link>
          <form action="/api/auth/signout" method="post">
            <button type="submit" role="menuitem">
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function SegmentedSwitch({
  view,
  role,
  onChange
}: {
  view: View;
  role: Role;
  onChange: (view: View) => void;
}) {
  const canFounder = role === "founder" || role === "both";
  const canInvestor = role === "investor" || role === "both";

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next: View = view === "founder" ? "investor" : "founder";
    if ((next === "founder" && !canFounder) || (next === "investor" && !canInvestor)) return;
    onChange(next);
    const tabs = event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    const target = next === "founder" ? tabs[0] : tabs[1];
    window.requestAnimationFrame(() => target?.focus());
  }

  return (
    <div
      className="da-seg"
      data-view={view}
      role="tablist"
      aria-label="Switch dashboard"
      onKeyDown={onKeyDown}
    >
      <span className="da-seg-thumb" aria-hidden="true" />
      <button
        type="button"
        role="tab"
        id="da-tab-founder"
        aria-controls="da-panel-founder"
        aria-selected={view === "founder"}
        disabled={!canFounder}
        className={view === "founder" ? "is-active" : ""}
        onClick={() => onChange("founder")}
        title={canFounder ? undefined : "Your role does not include the founder side."}
      >
        Founder
      </button>
      <button
        type="button"
        role="tab"
        id="da-tab-investor"
        aria-controls="da-panel-investor"
        aria-selected={view === "investor"}
        disabled={!canInvestor}
        className={view === "investor" ? "is-active" : ""}
        onClick={() => onChange("investor")}
        title={canInvestor ? undefined : "Your role does not include the investor side."}
      >
        Investor
      </button>
    </div>
  );
}

function FounderView({
  showToast,
  onOpenVote,
  xHandle
}: {
  showToast: (message: string) => void;
  onOpenVote: () => void;
  xHandle?: string | null;
}) {
  const [range, setRange] = useState<RangeKey>("all");
  const { snapshot: agentSnapshot } = useAgentLive(xHandle || undefined);
  const capitalValues = sliceSeries(founderView.capital.values, range);
  const capitalLabels = sliceSeries(founderView.capital.labels, range);
  const proofStatus = agentSnapshot?.proof.status ?? founderView.proof.status;
  const proofScore = agentSnapshot?.proof.score ?? founderView.proof.score;
  const proofChecks: AgentCheck[] = (agentSnapshot?.proof.checks ?? founderView.proof.checks).map((check) => ({
    ...check,
    tone: check.tone === "pass" ? "pass" : check.tone === "flag" ? "flag" : "pending"
  }));
  const signal = agentSnapshot?.signal ?? null;
  const liveRaise = agentSnapshot?.raise;
  const committed = liveRaise ? Number(liveRaise.committed) : founderView.committed;
  const target = liveRaise ? Number(liveRaise.target) : founderView.target;
  const progress = liveRaise ? liveRaise.progress : founderView.progress;
  const agentHref = agentSnapshot?.handle ? `/agents?x=${encodeURIComponent(agentSnapshot.handle)}` : "/agents";

  async function shareRaise() {
    const url = `${window.location.origin}${LIVE_PROJECT.buildHref}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "NearHr on PAIR", text: "Ship the build. Then raise.", url });
        return;
      }
    } catch {
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast("Raise link copied.");
    } catch {
      showToast("Copy the raise link from your address bar.");
    }
  }

  return (
    <div
      className="da-view"
      key="founder"
      id="da-panel-founder"
      role="tabpanel"
      aria-labelledby="da-tab-founder"
    >
      <div className="da-grid">
        <section className="da-card da-hero da-s12" style={stagger(0)}>
          <Image
            src="/art/foundations-hero.jpg"
            alt="Fallen classical columns and an Ionic capital in a terracotta halftone landscape"
            fill
            priority
            sizes="(max-width: 960px) 100vw, 72vw"
            className="da-hero-image"
          />
          <div className="da-hero-content">
            <div className="da-hero-copy">
              <div className="da-hero-label">Committed / ETH</div>
              <div className="da-hero-value">
                <CountUp value={committed} />
                <small> {" "}of {target} ETH target</small>
              </div>
              <div className="da-progress-row">
                <div
                  className="da-progress"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                  aria-valuetext={`${progress} percent of target`}
                  aria-label="Raise progress"
                >
                  <i style={{ width: `${progress}%` }} />
                </div>
                <span className="da-progress-pct">
                  <CountUp value={progress} decimals={1} suffix="%" />
                </span>
              </div>
            </div>
            <div className="da-hero-actions">
              <button type="button" className="btn" onClick={onOpenVote}>
                Open tranche vote
              </button>
              <button type="button" className="btn da-btn-pearl" onClick={shareRaise}>
                Share raise
              </button>
            </div>
          </div>
        </section>

        {founderView.stats.map((stat, index) => (
          <section className="da-card da-stat da-s3" style={stagger(index + 1)} key={stat.label}>
            <h3>
              {stat.label}
              <span className={`da-delta${stat.deltaMuted ? " is-muted" : ""}`}>{stat.delta}</span>
            </h3>
            <CountUp
              value={
                stat.label === "Days left"
                  ? (liveRaise?.daysLeft ?? stat.value)
                  : stat.label === "Target"
                    ? target
                    : stat.label === "Proof score"
                      ? proofScore
                      : stat.value
              }
              prefix={stat.prefix}
              suffix={stat.suffix}
              decimals={stat.decimals}
              className="da-big serif"
            />
            <Sparkline values={stat.spark} color={stat.sparkColor} />
          </section>
        ))}

        <section className="da-card da-s8" id="da-raise" style={stagger(5)}>
          <div className="da-card-head">
            <h3>Capital committed</h3>
            <div className="da-range" role="group" aria-label="Capital range">
              {allRanges.map((item) => (
                <button
                  type="button"
                  key={item.key}
                  className={range === item.key ? "is-active" : ""}
                  onClick={() => setRange(item.key)}
                  aria-pressed={range === item.key}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <LineChart
            key={range}
            series={[{ name: "Committed", values: capitalValues, color: "var(--terra)", area: true }]}
            labels={capitalLabels}
            format={money}
            zero
            title="Capital committed"
            height={250}
          />
        </section>

        <section className="da-card da-s4" id="da-proof" style={stagger(6)}>
          <h3>
            <i className="da-agent-dot" aria-hidden="true" />
            Proof agent{" "}
            <span className={`da-delta${proofStatus === "Verified" ? "" : proofStatus === "Blocked" ? " is-blocked" : " is-muted"}`}>
              {proofStatus}
            </span>
          </h3>
          <ProgressRing value={proofScore} caption="Proof score" />
          {proofStatus === "Blocked" ? (
            <p className="da-agent-alert">Hard gate failed. Open the agent console for the flagged check.</p>
          ) : !agentSnapshot?.handle ? (
            <p className="da-agent-alert is-soft">
              Founder X not bound. <Link href="/token/new">Verify it in the token studio</Link>.
            </p>
          ) : null}
          <ul className="da-checks">
            {proofChecks.map((check) => (
              <li key={check.label}>
                <span>{check.label}</span>
                <em className={`is-${check.tone}`}>{check.result}</em>
              </li>
            ))}
          </ul>
          <Link className="da-card-link" href={agentHref}>
            Open the agent console <span aria-hidden="true">→</span>
          </Link>
        </section>

        <section className="da-card da-s5" id="da-tranches" style={stagger(7)}>
          <h3>
            Milestone tranches <span className="da-delta is-muted">30 / 30 / 20 / 20</span>
          </h3>
          <TrancheBars items={founderView.tranches} />
        </section>

        <section className="da-card da-s7" id="da-pair" style={stagger(8)}>
          <div className="da-card-head">
            <h3>NearHr vs NVDAc, rebased 100</h3>
            <div className="da-legend-inline">
              <span>
                <i style={{ background: "var(--terra)" }} /> NHR
              </span>
              <span>
                <i style={{ background: "var(--ink)" }} /> NVDAc
              </span>
            </div>
          </div>
          <LineChart
            series={founderView.pair.series}
            labels={founderView.pair.labels}
            format={decimal}
            axisFormat={(value) => Math.round(value).toString()}
            title="NearHr against NVDAc"
            height={250}
          />
        </section>

        <section className="da-card da-s4" style={stagger(9)}>
          <h3>Investor mix</h3>
          <Donut
            items={founderView.mix}
            centerValue="148"
            centerLabel="Investors"
            caption="Testnet"
          />
        </section>

        <section className="da-card da-s4" id="da-room" style={stagger(10)}>
          <h3>
            Room activity <span className="da-delta">Live</span>
          </h3>
          <ul className="da-feed">
            {founderView.feed.map((item) => (
              <li key={`${item.text}-${item.time}`}>
                <i aria-hidden="true" />
                <span>{item.text}</span>
                <time>{item.time}</time>
              </li>
            ))}
          </ul>
          <Link className="da-inline-link" href={DEMO_ROOM}>
            Open the room <span aria-hidden="true">→</span>
          </Link>
        </section>

        <section
          className="da-card da-s4 da-vote-card"
          id="da-vote"
          tabIndex={-1}
          style={stagger(11)}
        >
          <h3>
            {founderView.vote.name} <span className="da-delta">{founderView.vote.closes}</span>
          </h3>
          <div className="da-vote-kpi">
            <span className="da-vote-label">Approval</span>
            <div className="da-vote-value serif">
              <CountUp value={founderView.vote.pct} suffix="%" />
            </div>
          </div>
          <VoteBar value={founderView.vote.pct} quorum={founderView.vote.quorum} label="Tranche II approval" />
          <div className="da-vote-meta">
            Turnout {founderView.vote.voters} of {founderView.vote.of} wallets / quorum{" "}
            {founderView.vote.quorum}%
          </div>
          <ul className="da-checks da-checks-tight">
            <li>
              <span>Milestone</span>
              <em className="is-muted">Prototype shipped</em>
            </li>
            <li>
              <span>Evidence</span>
              <em>Demo + repo link</em>
            </li>
            <li>
              <span>Signal agent</span>
              <em className="is-muted">
                {signal ? `${signal.status} / ${signal.pulse} / 100` : "Trend pulse 71 / 100"}
              </em>
            </li>
          </ul>
          <Link className="da-inline-link" href={DEMO_ROOM}>
            Open the vote room <span aria-hidden="true">→</span>
          </Link>
        </section>
      </div>
    </div>
  );
}

function VoteCard({
  vote,
  choice,
  onVote
}: {
  vote: Vote;
  choice: "approve" | "hold" | null;
  onVote: (choice: "approve" | "hold") => void;
}) {
  const pct = votePercent(vote, choice);
  const voters = choice ? Math.min(vote.of, vote.voters + 1) : vote.voters;

  return (
    <article className="da-vote-item">
      <div className="da-vote-item-head">
        <span>{vote.name}</span>
        <span className="da-delta">{vote.closes}</span>
      </div>
      <div className="da-vote-item-title">{vote.detail}</div>
      <div className="da-vote-kpi">
        <span className="da-vote-label">Approval</span>
        <div className="da-vote-value serif" aria-live="polite">
          <CountUp value={pct} suffix="%" />
        </div>
      </div>
      <VoteBar value={pct} quorum={vote.quorum} label={`${vote.name} approval`} />
      <div className="da-vote-item-foot">
        <span>
          Turnout {voters} of {vote.of} / quorum {vote.quorum}%
        </span>
        <VoteActions choice={choice} onVote={onVote} />
      </div>
    </article>
  );
}

function InvestorView({ showToast }: { showToast: (message: string) => void }) {
  const [votes, setVotes] = useState<Record<string, "approve" | "hold">>({});

  function castVote(name: string, choice: "approve" | "hold") {
    setVotes((current) => ({ ...current, [name]: choice }));
    showToast(choice === "approve" ? "Vote recorded on the testnet demo." : "Hold recorded on the testnet demo.");
  }

  return (
    <div
      className="da-view"
      key="investor"
      id="da-panel-investor"
      role="tabpanel"
      aria-labelledby="da-tab-investor"
    >
      <div className="da-grid">
        <section className="da-card da-s4" id="da-invest-summary" style={stagger(0)}>
          <h3>
            Portfolio value <span className="da-delta">{investorView.portfolio.delta}</span>
          </h3>
          <CountUp value={investorView.portfolio.value} prefix="$" className="da-big serif" />
          <Sparkline values={investorView.portfolio.chart.slice(-16)} />
          <div className="da-card-actions">
            <Link href="/builds" className="btn">
              Join a raise
            </Link>
            <button
              type="button"
              className="btn da-btn-pearl"
              onClick={() => showToast("Nothing to withdraw in this testnet build.")}
            >
              Withdraw
            </button>
          </div>
        </section>

        <section className="da-card da-s8" id="da-invest-portfolio" style={stagger(1)}>
          <div className="da-card-head">
            <h3>Portfolio, 30 days</h3>
            <span className="da-delta is-muted">Testnet</span>
          </div>
          <LineChart
            series={[{ name: "Portfolio", values: investorView.portfolio.chart, color: "var(--terra)", area: true }]}
            labels={investorView.portfolio.labels}
            format={money}
            title="Portfolio value"
            height={250}
          />
        </section>

        <section className="da-card da-s4" id="da-invest-allocation" style={stagger(2)}>
          <h3>Allocation</h3>
          <Donut
            items={investorView.allocation}
            centerValue={String(investorView.positions.length)}
            centerLabel="Positions"
            caption="Testnet"
          />
        </section>

        <section className="da-card da-s8" id="da-invest-positions" style={stagger(3)}>
          <div className="da-card-head">
            <h3>
              Positions <span className="da-delta is-muted">{investorView.positions.length} room</span>
            </h3>
            <Link className="da-inline-link" href={DEMO_ROOM}>
              Open rooms <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="da-table" role="table" aria-label="Your positions">
            <div className="da-table-row da-table-head" role="row">
              <span role="columnheader">Pair</span>
              <span role="columnheader">Invested</span>
              <span role="columnheader">Value</span>
              <span role="columnheader" className="da-hide-small">
                P/L
              </span>
              <span role="columnheader" className="da-hide-small">
                30D
              </span>
              <span role="columnheader" className="da-hide-small">
                Status
              </span>
            </div>
            {investorView.positions.map((position) => (
              <div className="da-table-row" key={position.pair} role="row">
                <b role="cell">{position.pair}</b>
                <span role="cell">{position.invested}</span>
                <span role="cell">{position.value}</span>
                <span
                  role="cell"
                  className={`da-hide-small ${position.up ? "da-up" : "da-down"}`}
                >
                  {position.pl}
                </span>
                <span role="cell" className="da-hide-small">
                  <Sparkline
                    values={position.spark}
                    color={position.up ? "var(--terra)" : "var(--muted)"}
                    height={26}
                  />
                </span>
                <span role="cell" className="da-hide-small da-position-status">
                  {position.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="da-card da-s12" id="da-invest-votes" style={stagger(4)}>
          <h3>
            Pending votes{" "}
            <span className="da-delta">
              {investorView.votes.length > 0 ? `${investorView.votes.length} open` : "No vote open"}
            </span>
          </h3>
          {investorView.votes.length > 0 ? (
            <div className="da-votes-grid">
              {investorView.votes.map((vote) => (
                <VoteCard
                  key={vote.name}
                  vote={vote}
                  choice={votes[vote.name] ?? null}
                  onVote={(choice) => castVote(vote.name, choice)}
                />
              ))}
            </div>
          ) : (
            <p className="fine">The first tranche vote opens after the raise closes.</p>
          )}
        </section>
      </div>
    </div>
  );
}

export function DashboardShell({
  user,
  initialView
}: {
  user: ShellUser;
  initialView: View;
}) {
  const allowed: View[] =
    user.role === "both"
      ? ["founder", "investor"]
      : [user.role === "founder" ? "founder" : "investor"];
  const [view, setView] = useState<View>(allowed.includes(initialView) ? initialView : allowed[0]);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const firstView = useRef(true);

  const founderNav = [
    { id: "da-overview", label: "Overview", roman: "I" },
    { id: "da-raise", label: "Raise", roman: "II" },
    { id: "da-room", label: "Room", roman: "III" },
    { id: "da-tranches", label: "Tranches", roman: "IV" },
    { id: "da-proof", label: "Proof", roman: "V" }
  ];
  const investorNav = [
    { id: "da-invest-overview", label: "Overview", roman: "I" },
    { id: "da-invest-portfolio", label: "Portfolio", roman: "II" },
    { id: "da-invest-allocation", label: "Allocation", roman: "III" },
    { id: "da-invest-positions", label: "Positions", roman: "IV" },
    { id: "da-invest-votes", label: "Votes", roman: "V" }
  ];
  const nav = view === "founder" ? founderNav : investorNav;
  const [active, setActive] = useActiveSection(
    nav.map((item) => item.id),
    nav[0].id
  );

  useEffect(() => {
    const stored = window.localStorage.getItem("pair-theme");
    const explicit = stored === "light" || stored === "dark" ? stored : document.documentElement.dataset.theme;
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = explicit === "dark" || explicit === "light" ? explicit : systemDark ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
  }, []);

  useEffect(() => {
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    setActive(nav[0].id);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [view]);

  useEffect(() => {
    if (user.role !== "both") return;
    const path = view === "investor" ? "/investor" : "/dashboard";
    if (window.location.pathname !== path) {
      window.history.replaceState(null, "", path);
    }
  }, [user.role, view]);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".dash-app");
    if (!root) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>(".da-card"));
    const reduce = prefersReducedMotion();

    if (!reduce) {
      const viewport = window.innerHeight;
      cards.forEach((card) => {
        if (card.getBoundingClientRect().top < viewport * 0.92) card.classList.add("is-in");
      });
    } else {
      cards.forEach((card) => card.classList.add("is-in"));
    }

    root.classList.add("da-animate");

    let observer: IntersectionObserver | null = null;
    if (!reduce && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-in");
              observer?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
      );
      cards.forEach((card) => {
        if (!card.classList.contains("is-in")) observer?.observe(card);
      });
    }

    return () => {
      observer?.disconnect();
      root.classList.remove("da-animate");
      cards.forEach((card) => card.classList.remove("is-in"));
    };
  }, [view]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("pair-theme", next);
  }

  function showToast(message: string) {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }

  function scrollToSection(id: string) {
    setActive(id);
    const node = document.getElementById(id);
    if (!node) return;
    node.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    window.setTimeout(() => {
      if (node instanceof HTMLElement && node.tabIndex >= 0) node.focus({ preventScroll: true });
    }, prefersReducedMotion() ? 0 : 520);
  }

  function openVote() {
    const node = document.getElementById("da-vote");
    if (!node) return;
    setActive("da-room");
    node.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
    window.setTimeout(() => node.focus({ preventScroll: true }), prefersReducedMotion() ? 0 : 520);
  }

  function switchView(next: View) {
    if (!allowed.includes(next) || next === view) return;
    setView(next);
    setActive(next === "founder" ? "da-overview" : "da-invest-overview");
  }

  return (
    <div className="dash-app" data-view={view}>
      <aside className="da-side">
        <a className="da-logo" href="/" aria-label="PAIR home">
          <i className="da-arch" aria-hidden="true" />
          <span className="serif">PAIR</span>
        </a>

        <nav className="da-nav" aria-label="Dashboard sections">
          {nav.map((item) => (
            <button
              type="button"
              key={item.id}
              className={active === item.id ? "is-active" : ""}
              onClick={() => scrollToSection(item.id)}
              title={item.label}
              aria-current={active === item.id ? "location" : undefined}
            >
              <b>{item.roman}</b>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="da-side-bottom">
          <Link className="da-agent-chip" href="/agents">
            <i className="da-agent-dot" aria-hidden="true" />
            Agent console
          </Link>
          <Link className="da-side-cta" href={view === "founder" ? "/token/new" : "/builds"}>
            {view === "founder" ? "New token" : "Join a raise"}
          </Link>
          <WalletChip sub={user.sub} />
          <div className="da-side-foot">
            <span>Base Sepolia / Testnet</span>
            <span>No KYC</span>
          </div>
        </div>
      </aside>

      <main className="da-main">
        <header className="da-top" id={view === "founder" ? "da-overview" : "da-invest-overview"}>
          <div className="da-title-block">
            <div className="da-eyebrow">
              <span>
                {view === "founder"
                  ? `${founderView.name.toUpperCase()} / Day ${founderView.day} of ${founderView.of}`
                  : `Wallet / ${investorView.activeRooms} active room`}
              </span>
              <span className="da-sample">Testnet live</span>
            </div>
            <h1 className="da-title serif" id="da-page-title" key={view}>
              {view === "founder" ? (
                <>
                  Founder <em>dashboard</em>
                </>
              ) : (
                <>
                  Investor <em>room</em>
                </>
              )}
            </h1>
          </div>
          <div className="da-controls">
            <SegmentedSwitch view={view} role={user.role} onChange={switchView} />
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <AccountMenu user={user} />
          </div>
        </header>

        {view === "founder" ? (
          <FounderView showToast={showToast} onOpenVote={openVote} xHandle={user.xHandle} />
        ) : (
          <InvestorView showToast={showToast} />
        )}

        <p className="da-note">
          Live testnet view. Chain and agent readings refresh while the page is open. Not an offer to sell securities.
        </p>
      </main>

      <div className="da-toast" role="status" aria-live="polite" data-show={toast !== null}>
        {toast ?? ""}
      </div>
    </div>
  );
}
