"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { SessionUser } from "@/lib/auth";
import type { RoomProject } from "@/lib/room-types";
import { displayName } from "@/lib/display";
import { Avatar } from "./avatar";
import { RoomCall } from "./room-call";
import { Toast, useToast } from "./toast";
import { useAgentLive } from "@/lib/use-agent-live";

type Post = {
  id: string;
  name: string;
  role: string;
  time: string;
  text: string;
  picture?: string | null;
  evidence?: string | null;
  createdAt?: string;
  system?: boolean;
};

function seedPosts(project: RoomProject): Post[] {
  return [
    {
      id: `${project.token}-open`,
      name: "PAIR",
      role: "System",
      time: "Now",
      text: `${project.name} is live on Base Sepolia.`,
      system: true
    },
    {
      id: `${project.token}-raise`,
      name: "PAIR",
      role: "System",
      time: "Now",
      text: project.raise
        ? `The raise is ${project.stateLabel.toLowerCase()}. ${project.committed} of ${project.target} ${project.currency} has been committed.`
        : "The token is live. The raise is not attached yet.",
      system: true
    }
  ];
}

export function RoomClient({ user, project }: { user: SessionUser; project: RoomProject }) {
  const storageKey = `pair_room_posts_${user.sub}_${project.token.toLowerCase()}`;
  const [posts, setPosts] = useState<Post[]>(() => seedPosts(project));
  const [sharedPosts, setSharedPosts] = useState<Post[]>([]);
  const [draft, setDraft] = useState("");
  const [evidence, setEvidence] = useState("");
  const [posting, setPosting] = useState(false);
  const [search, setSearch] = useState("");
  const [ready, setReady] = useState(false);
  const evidenceRef = useRef<HTMLInputElement | null>(null);
  const { message, show } = useToast();
  const { snapshot: agents } = useAgentLive(user.xHandle || undefined);
  const agentHref = agents?.handle ? `/agents?x=${encodeURIComponent(agents.handle)}` : "/agents";
  const raiseHref = project.raise ? `/raise/${project.raise}` : null;
  const projectHref = `/token/${project.token}`;
  const roomSlug = `PAIR${project.symbol.replace(/[^A-Za-z0-9]/g, "").slice(0, 8) || "ROOM"}${project.token.slice(2, 8)}`;
  const roomName = `${project.name} investor room`;
  const roomMatches =
    !search.trim() ||
    project.name.toLowerCase().includes(search.trim().toLowerCase()) ||
    project.symbol.toLowerCase().includes(search.trim().toLowerCase());

  useEffect(() => {
    setPosts(seedPosts(project));
    setReady(false);
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Post[];
        if (Array.isArray(parsed) && parsed.length > 0) setPosts(parsed.slice(0, 60));
      }
    } catch {
      // A malformed local transcript starts from the seeded room.
    } finally {
      setReady(true);
    }
  }, [project, storageKey]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(posts.slice(0, 60)));
    } catch {
      // The room still works when storage is unavailable.
    }
  }, [posts, ready, storageKey]);

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    const load = async () => {
      if (cancelled) return;
      try {
        const response = await fetch(`/api/rooms/${encodeURIComponent(project.token)}/posts`, {
          cache: "no-store"
        });
        if (!response.ok) return;
        const payload = (await response.json()) as { posts?: Post[] };
        if (!cancelled && Array.isArray(payload.posts)) {
          setSharedPosts(payload.posts.slice(-60).reverse());
        }
      } catch {
        // The seeded and cached room stays readable while the feed reconnects.
      }
    };
    void load();
    timer = window.setInterval(load, 4_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [project.token]);

  const sharedIds = new Set(sharedPosts.map((post) => post.id));
  const visiblePosts = [...sharedPosts, ...posts.filter((post) => !sharedIds.has(post.id))];

  async function postUpdate() {
    const text = draft.trim();
    if (!text) {
      show("Write an update first.");
      return;
    }
    if (posting) return;
    setPosting(true);
    try {
      const response = await fetch(`/api/rooms/${encodeURIComponent(project.token)}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, evidence: evidence.trim() || null })
      });
      const payload = (await response.json()) as { post?: Post; error?: string };
      if (!response.ok || !payload.post) throw new Error(payload.error || "The update could not be saved.");
      setSharedPosts((current) => [payload.post as Post, ...current]);
      setDraft("");
      setEvidence("");
      show("Update posted to the room.");
    } catch (reason) {
      show(reason instanceof Error ? reason.message : "The update could not be saved.");
    } finally {
      setPosting(false);
    }
  }

  return (
    <>
      <div className="room-shell">
      <aside className="room-list">
        <div className="label">Your rooms</div>
        <input
          className="search"
          type="text"
          placeholder="Search rooms"
          aria-label="Search rooms"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {roomMatches ? (
          <Link href={`/room?token=${project.token}`} className="room-item active">
            <span className="mono">{project.symbol.slice(0, 2)}</span>
            <span>
              <b>{project.name}</b>
              <span>
                {project.stateLabel} / {project.progress.toFixed(0)}% funded
              </span>
            </span>
            <span className="dot" />
          </Link>
        ) : (
          <div className="room-empty">No room matches that search.</div>
        )}
        {!search.trim() && <div className="room-empty">Only this room is open in your desk.</div>}
      </aside>

      <div className="room-feed">
        <div className="room-head">
          <div>
            <div className="eyebrow">
              Live room / {project.stateLabel} / Signed in as {displayName(user.name)}
            </div>
            <h2>{project.name} / Investor room</h2>
          </div>
          <div className="room-head-actions">
            <a className="btn btn-ghost btn-sm" href="#room-call">
              Video room
            </a>
            <Link className="btn btn-ghost btn-sm" href={projectHref}>
              Project page
            </Link>
          </div>
        </div>

        <div className="room-feed-body">
          <RoomCall
            roomSlug={roomSlug}
            roomName={roomName}
            roomHref={`/room?token=${project.token}`}
            user={user}
          />
          <div className="pinned">
            <div className="label">Raise / {project.stateLabel}</div>
            <h3>
              {project.raise
                ? project.state === 0
                  ? "The raise is live."
                  : `The raise is ${project.stateLabel.toLowerCase()}.`
                : "The token is live."}
            </h3>
            <p>
              {project.raise
                ? `${project.committed} of ${project.target} ${project.currency} committed / ${
                    project.daysLeft === 0 ? "closing today" : `${project.daysLeft} days left`
                  }.`
                : "The token is onchain. The raise is not attached yet."}
            </p>
            <div className="row">
              <span className="chip">{project.progress.toFixed(0)}% funded</span>
              <span className="chip">{project.stateLabel}</span>
              <span className="chip">Base Sepolia</span>
              {raiseHref && (
                <Link className="btn btn-primary btn-sm" href={raiseHref}>
                  View the raise
                </Link>
              )}
            </div>
          </div>

          {visiblePosts.map((post) => (
            <div className={`post${post.system ? " system" : ""}`} key={post.id}>
              <Avatar name={post.name} src={post.picture} />
              <div>
                <div className="who">
                  <b>{post.name}</b>
                  <span>{post.role}</span>
                  <span>{post.time}</span>
                </div>
                <div className="txt">{post.text}</div>
                {post.evidence && (
                  <a className="post-evidence" href={post.evidence} target="_blank" rel="noreferrer">
                    Evidence <span aria-hidden="true">↗</span>
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="composer">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Share an update with the room..."
            aria-label="Share an update"
          />
          <input
            ref={evidenceRef}
            className="composer-evidence"
            type="url"
            value={evidence}
            onChange={(event) => setEvidence(event.target.value)}
            placeholder="Evidence link (optional)"
            aria-label="Evidence link"
          />
          <div className="row">
            <div style={{ display: "flex", gap: "7px", flexWrap: "wrap" }}>
              <button
                className="chip"
                type="button"
                onClick={() => {
                  evidenceRef.current?.focus();
                  show("Paste an evidence link in the field above.");
                }}
              >
                Attach evidence
              </button>
              <Link className="chip" href={raiseHref ?? projectHref}>
                Milestones
              </Link>
            </div>
            <button className="btn btn-primary btn-sm" type="button" onClick={() => void postUpdate()} disabled={posting || !draft.trim()}>
              {posting ? "Posting..." : "Post update"}
            </button>
          </div>
        </div>
      </div>

      <aside className="room-side">
        <div className="side-card">
          <div className="label">Your position</div>
          <div className="big">No position yet</div>
          <div className="sub">
            {raiseHref
              ? "Read the raise to commit. Positions are read from the contract."
              : "The token is live. The raise is not attached yet."}
          </div>
          <Link href={raiseHref ?? projectHref} className="link-btn mt2">
            {raiseHref ? "Open the raise" : "Open the token"} <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="side-card">
          <div className="label">Milestone vote</div>
          <div className="big">{project.voteOpen ? "Vote open" : "No vote open"}</div>
          <div className="sub">
            {project.voteOpen
              ? "The room can vote on the next milestone."
              : "Milestone votes open after the raise closes."}
          </div>
          {raiseHref && (
            <Link href={raiseHref} className="btn btn-ghost btn-sm btn-block mt3">
              Review the raise
            </Link>
          )}
        </div>
        <div className="side-card">
          <div className="label">The pair</div>
          <div className="pair-mini">
            {project.symbol} / {project.currency}
          </div>
          <div className="pair-empty">
            {project.pool
              ? `The ${project.currency} pair is live.`
              : `The ${project.currency} pair opens when the raise finalizes.`}
          </div>
        </div>
        {agents?.proof.ethos && agents.proof.ethos.score !== null && (
          <div className="side-card">
            <div className="label">Founder proof</div>
            <div className="room-agent-metrics">
              <span>
                Ethos
                <b>{agents.proof.ethos.score}</b>
              </span>
              <span>
                Level
                <b>{agents.proof.ethos.level ?? "unrated"}</b>
              </span>
            </div>
            <div className="sub">
              Independent credibility from Ethos. The proof agent reads it on every scan, and the link opens the
              founder profile for investors.
            </div>
            <a
              className="link-btn mt2"
              href={agents.proof.ethos.profileUrl ?? "https://app.ethos.network"}
              target="_blank"
              rel="noreferrer"
            >
              Open the Ethos score <span aria-hidden="true">↗</span>
            </a>
            <Link
              className="link-btn"
              href={agents.handle ? `/agents/research?x=${encodeURIComponent(agents.handle)}` : "/agents/research"}
            >
              See the full proof method <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}

        <div className="side-card">
          <div className="label">Agents / live</div>
          <div className="room-agent-metrics">
            <span>
              Proof
              <b>{agents ? agents.proof.score : "--"}</b>
            </span>
            <span>
              Signal
              <b>{agents ? agents.signal.pulse : "--"}</b>
            </span>
          </div>
          <div className="sub">
            {agents
              ? `${agents.proof.status} proof / ${agents.signal.status} signal. Last scan ${new Date(agents.observedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })}.`
              : "Opening the live agent stream."}
          </div>
          <Link href={agentHref} className="link-btn mt2">
            Open the agent console <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="side-card" style={{ borderBottom: 0 }}>
          <div className="label">Room rules</div>
          <div className="rule-list">
            <span>Wallets with a position can enter. Read the raise for your position.</span>
            <span>No material nonpublic information.</span>
            <span>Evidence or it did not happen.</span>
          </div>
        </div>
      </aside>

      </div>
      <Toast message={message} />
    </>
  );
}
