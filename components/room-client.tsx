"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SessionUser } from "@/lib/auth";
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
  system?: boolean;
};

const initialPosts: Post[] = [
  {
    id: "p1",
    name: "Tunde K.",
    role: "Verified investor / 1,200 USDC",
    time: "26 Nov / 10:02",
    text: "What is the gross margin at 10 sites, not 3? The pilot may not hold at scale."
  },
  {
    id: "p2",
    name: "Ada Okafor",
    role: "Founder",
    time: "26 Nov / 10:18",
    text: "58% at 10 sites. The drop is from the second region's grid fees, not hardware. The model is in the data room."
  },
  {
    id: "p3",
    name: "PAIR",
    role: "System",
    time: "26 Nov / 11:00",
    text: "Milestone 1 vote closes on 30 Nov. 37 investors can vote. Quorum is 20% of the invested position.",
    system: true
  }
];

export function RoomClient({
  user,
  roomSlug,
  roomName
}: {
  user: SessionUser;
  roomSlug: string;
  roomName: string;
}) {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [draft, setDraft] = useState("");
  const [voted, setVoted] = useState(false);
  const [ready, setReady] = useState(false);
  const { message, show } = useToast();
  const { snapshot: agents } = useAgentLive(user.xHandle || undefined);
  const agentHref = agents?.handle ? `/agents?x=${encodeURIComponent(agents.handle)}` : "/agents";
  const storageKey = `pair_room_posts_${user.sub}`;

  useEffect(() => {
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
  }, [storageKey]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(posts.slice(0, 60)));
    } catch {
      // The room still works when storage is unavailable.
    }
  }, [posts, ready, storageKey]);

  const roleLabel = user.role === "founder" ? "Founder" : user.role === "investor" ? "Investor" : "Both";

  function postUpdate() {
    const text = draft.trim();
    if (!text) {
      show("Write an update first.");
      return;
    }
    setPosts((current) => [
      {
        id: `local-${Date.now()}`,
        name: displayName(user.name),
        role: roleLabel,
        time: "Now",
        text,
        picture: user.picture
      },
      ...current
    ]);
    setDraft("");
    show("Update posted to the testnet room.");
  }

  function vote() {
    setVoted(true);
    show("Vote recorded on testnet.");
  }

  return (
    <>
      <div className="room-shell">
      <aside className="room-list">
        <div className="label">Your rooms</div>
        <input className="search" type="text" placeholder="Search rooms" aria-label="Search rooms" />
        <Link href="/room" className="room-item active">
          <span className="mono">H</span>
          <span>
            <b>Helio</b>
            <span>Milestone 1 vote is open</span>
          </span>
          <span className="dot" />
        </Link>
        <div className="room-empty">No other rooms yet. Your next raise opens here.</div>
      </aside>

      <div className="room-feed">
        <div className="room-head">
          <div>
            <div className="eyebrow">Demo room / 37 investors / Signed in as {displayName(user.name)}</div>
            <h2>Helio / Investor room</h2>
          </div>
          <div className="room-head-actions">
            <a className="btn btn-ghost btn-sm" href="#room-call">
              Video room
            </a>
            <Link className="btn btn-ghost btn-sm" href="/builds/helio">
              Project page
            </Link>
          </div>
        </div>

        <div className="room-feed-body">
          <RoomCall roomSlug={roomSlug} roomName={roomName} user={user} />
          <div className="pinned">
            <div className="label">Milestone 1 / vote open</div>
            <h3>Three pilot sites live</h3>
            <p>
              11,400 API calls / $4,200 revenue / 62% gross margin. The site contracts and the model are in the data room.
            </p>
            <div className="row">
              <span className="chip">3 files</span>
              <span className="chip">26 Nov</span>
              <span className="chip">Data room</span>
              <button className="btn btn-ghost btn-sm" type="button" onClick={() => show("Evidence opened")}>
                View evidence
              </button>
              <button className="btn btn-primary btn-sm" type="button" onClick={vote} disabled={voted}>
                {voted ? "Voted" : "Vote"}
              </button>
            </div>
          </div>

          {posts.map((post) => (
            <div className={`post${post.system ? " system" : ""}`} key={post.id}>
              <Avatar name={post.name} src={post.picture} />
              <div>
                <div className="who">
                  <b>{post.name}</b>
                  <span>{post.role}</span>
                  <span>{post.time}</span>
                </div>
                <div className="txt">{post.text}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="composer">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Share an update with 37 investors..."
            aria-label="Share an update"
          />
          <div className="row">
            <div style={{ display: "flex", gap: "7px", flexWrap: "wrap" }}>
              <button className="chip" type="button" onClick={() => show("Evidence picker opened")}>
                Attach evidence
              </button>
              <button className="chip" type="button" onClick={() => show("Milestone pinned")}>
                Pin milestone
              </button>
            </div>
            <button className="btn btn-primary btn-sm" type="button" onClick={postUpdate}>
              Post update
            </button>
          </div>
        </div>
      </div>

      <aside className="room-side">
        <div className="side-card">
          <div className="label">Your position</div>
          <div className="big">1,200 USDC</div>
          <div className="sub">0.8% of the raise / 16,438 HELIO / Demo position</div>
          <Link href="/wallet" className="link-btn mt2">
            Open your wallet <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="side-card">
          <div className="label">Next vote</div>
          <div className="big">Milestone 1</div>
          <div className="sub">Vote closes 30 Nov. Review the evidence, then vote.</div>
          <button className="btn btn-ghost btn-sm btn-block mt3" type="button" onClick={() => show("Vote panel opened")}>
            Review and vote
          </button>
        </div>
        <div className="side-card">
          <div className="label">The pair</div>
          <div className="pair-mini">1 HELIO = 0.00042 NVDAc</div>
          <svg
            style={{ height: "64px", width: "100%", marginTop: "6px" }}
            viewBox="0 0 240 64"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line x1="0" y1="18" x2="240" y2="18" stroke="#dfcbb4" />
            <line x1="0" y1="38" x2="240" y2="38" stroke="#dfcbb4" />
            <path
              d="M0,54 L20,48 L40,52 L60,42 L80,46 L100,36 L120,40 L140,30 L160,34 L180,24 L200,28 L220,18 L240,22"
              fill="none"
              stroke="#b5522c"
              strokeWidth="1.5"
            />
          </svg>
          <div className="fine" style={{ marginTop: "4px" }}>$0.073 USD / Up 12.4% this month</div>
        </div>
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
            <span>Investors only. Position checked on the server.</span>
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
