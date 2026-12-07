"use client";

import { useEffect, useRef, useState } from "react";
import type { DataConnection, MediaConnection, Peer as PeerInstance } from "peerjs";
import type { SessionUser } from "@/lib/auth";
import { displayName } from "@/lib/display";

type Remote = {
  id: string;
  name: string;
  stream: MediaStream;
};

type RosterEntry = {
  id: string;
  name: string;
  self?: boolean;
};

type MediaResult = {
  stream: MediaStream;
  hasAudio: boolean;
  hasCamera: boolean;
  note: string | null;
};

type PeerCtor = new (options?: { debug?: number; config?: RTCConfiguration }) => PeerInstance;

const ICE: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:global.stun.twilio.com:3478" }
  ]
};

function initial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "P";
}

function placeholderStream(): MediaStream {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 360;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = "#1b0d07";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "#b4451b";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(320, 250, 92, Math.PI, 0);
    context.lineTo(412, 300);
    context.moveTo(228, 300);
    context.lineTo(228, 250);
    context.stroke();
    context.fillStyle = "#ffd9a8";
    context.font = "500 16px Georgia, serif";
    context.textAlign = "center";
    context.fillText("PAIR", 320, 180);
    context.fillStyle = "#fff3df";
    context.font = "500 11px Helvetica, Arial, sans-serif";
    context.fillText("CAMERA OFF", 320, 210);
  }
  try {
    return canvas.captureStream?.(1) ?? new MediaStream();
  } catch {
    return new MediaStream();
  }
}

async function getLocalMedia(): Promise<MediaResult> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return {
      stream: placeholderStream(),
      hasAudio: false,
      hasCamera: false,
      note: "This browser does not expose a camera or microphone. You can still join and watch the room."
    };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: true
    });
    return { stream, hasAudio: true, hasCamera: true, note: null };
  } catch {
    try {
      const video = await navigator.mediaDevices.getUserMedia({ video: true });
      return {
        stream: video,
        hasAudio: false,
        hasCamera: true,
        note: "The microphone is unavailable. You can still use video."
      };
    } catch {
      try {
        const audio = await navigator.mediaDevices.getUserMedia({ audio: true });
        const slate = placeholderStream();
        const videoTrack = slate.getVideoTracks()[0];
        if (videoTrack) audio.addTrack(videoTrack);
        return {
          stream: audio,
          hasAudio: true,
          hasCamera: false,
          note: "The camera is unavailable. You can still use audio."
        };
      } catch {
        return {
          stream: placeholderStream(),
          hasAudio: false,
          hasCamera: false,
          note: "Camera and microphone are unavailable. You can still join and watch the room."
        };
      }
    }
  }
}

function VideoTile({
  stream,
  name,
  self = false,
  hasVideo = true
}: {
  stream: MediaStream | null;
  name: string;
  self?: boolean;
  hasVideo?: boolean;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (video.srcObject !== stream) video.srcObject = stream;
    return () => {
      if (video.srcObject === stream) video.srcObject = null;
    };
  }, [stream]);

  return (
    <div className={`room-tile${self ? " is-self" : ""}${hasVideo ? "" : " is-audio"}`}>
      <video ref={ref} autoPlay playsInline muted={self} aria-label={name} />
      {!hasVideo && (
        <div className="room-tile-slate" aria-hidden="true">
          <span>{initial(name)}</span>
          <b>Camera off</b>
        </div>
      )}
      <span className="room-tile-name">
        <i />
        {name}
      </span>
    </div>
  );
}

export function RoomCall({
  roomSlug,
  roomName,
  user
}: {
  roomSlug: string;
  roomName: string;
  user: SessionUser;
}) {
  const [joined, setJoined] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [audioMuted, setAudioMuted] = useState(false);
  const [videoMuted, setVideoMuted] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remotes, setRemotes] = useState<Record<string, Remote>>({});
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [hasAudio, setHasAudio] = useState(true);
  const [hasCamera, setHasCamera] = useState(true);
  const [mediaNote, setMediaNote] = useState<string | null>(null);
  const [roomLink, setRoomLink] = useState("/room");

  const peerRef = useRef<PeerInstance | null>(null);
  const dataRef = useRef<DataConnection | null>(null);
  const callsRef = useRef<Map<string, MediaConnection>>(new Map());
  const guestsRef = useRef<RosterEntry[]>([]);
  const localRef = useRef<MediaStream | null>(null);
  const cameraRef = useRef<MediaStreamTrack | null>(null);
  const screenRef = useRef<MediaStream | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const name = displayName(user.name);
  const hostId = `pairroom${roomSlug.replace(/[^a-zA-Z0-9]/g, "").toLowerCase()}host`;
  const backupUrl = `https://jitsi.riot.im/${roomSlug}`;

  useEffect(() => {
    setRoomLink(`${window.location.origin}/room`);
  }, []);

  useEffect(() => {
    if (!joined) return;
    let cancelled = false;
    let guestTimer = 0;
    setConnecting(true);
    setError(null);
    setNotice(null);

    function cleanup() {
      if (guestTimer) window.clearTimeout(guestTimer);
      callsRef.current.forEach((call) => {
        try {
          call.close();
        } catch {
          // A closed call is already gone.
        }
      });
      callsRef.current.clear();
      dataRef.current?.close();
      dataRef.current = null;
      peerRef.current?.destroy();
      peerRef.current = null;
      screenRef.current?.getTracks().forEach((track) => track.stop());
      screenRef.current = null;
      localRef.current?.getTracks().forEach((track) => track.stop());
      localRef.current = null;
      cameraRef.current = null;
      guestsRef.current = [];
      setLocalStream(null);
      setRemotes({});
      setRoster([]);
      setSharing(false);
      setPeopleOpen(false);
      setConnecting(false);
      setMediaNote(null);
      setNotice(null);
    }

    function fail(message: string) {
      if (cancelled) return;
      setError(message);
      setConnecting(false);
      setJoined(false);
    }

    function addRemote(id: string, stream: MediaStream, remoteName: string) {
      if (cancelled) return;
      const safeName = remoteName.trim() || "Guest";
      setRemotes((current) => ({
        ...current,
        [id]: { id, name: safeName, stream }
      }));
      setRoster((current) =>
        current.some((entry) => entry.id === id)
          ? current
          : [...current, { id, name: safeName }]
      );
    }

    function removeRemote(id: string) {
      callsRef.current.delete(id);
      setRemotes((current) => {
        if (!current[id]) return current;
        const next = { ...current };
        delete next[id];
        return next;
      });
      setRoster((current) => current.filter((entry) => entry.self || entry.id !== id));
    }

    function attachCall(call: MediaConnection, remoteName: string) {
      callsRef.current.set(call.peer, call);
      call.on("stream", (stream) => addRemote(call.peer, stream, remoteName));
      call.on("close", () => removeRemote(call.peer));
      call.on("error", () => removeRemote(call.peer));
    }

    function answerCall(call: MediaConnection) {
      const stream = localRef.current;
      if (!stream) {
        call.close();
        return;
      }
      const metadata = call.metadata as { name?: string } | undefined;
      const remoteName = metadata?.name ?? "Guest";
      callsRef.current.set(call.peer, call);
      call.on("stream", (remote) => addRemote(call.peer, remote, remoteName));
      call.on("close", () => removeRemote(call.peer));
      call.answer(stream);
    }

    function setupCommon(peer: PeerInstance) {
      peer.on("call", answerCall);
      peer.on("disconnected", () => {
        try {
          peer.reconnect();
        } catch {
          // A destroyed peer cannot reconnect.
        }
      });
      peer.on("error", (reason) => {
        if (reason.type === "peer-unavailable") {
          fail("The room host is not online. Ask the founder to start the meeting, then try again.");
        } else if (reason.type === "network" || reason.type === "server-error") {
          fail("The room signaling service is unreachable. Try again in a moment.");
        }
      });
    }

    function setupHost(host: PeerInstance) {
      setupCommon(host);
      const self: RosterEntry = { id: "self", name: "You", self: true };
      setRoster([self]);
      setConnecting(false);
      host.on("connection", (connection) => {
        connection.on("data", (raw) => {
          const data = raw as { type?: string; name?: string };
          if (data?.type !== "hello") return;
          const guest: RosterEntry = {
            id: connection.peer,
            name: String(data.name || "Guest")
          };
          connection.send({
            type: "roster",
            peers: [{ id: host.id, name }, ...guestsRef.current]
          });
          if (!guestsRef.current.some((entry) => entry.id === guest.id)) {
            guestsRef.current = [...guestsRef.current, guest];
            setRoster([self, ...guestsRef.current]);
          }
        });
        connection.on("close", () => {
          guestsRef.current = guestsRef.current.filter((entry) => entry.id !== connection.peer);
          setRoster([self, ...guestsRef.current]);
          removeRemote(connection.peer);
        });
      });
    }

    async function setupGuest(PeerClass: PeerCtor) {
      const guest = new PeerClass({ debug: 0, config: ICE });
      peerRef.current = guest;
      guest.on("open", () => {
        if (cancelled) return;
        setupCommon(guest);
        setConnecting(true);
        const connection = guest.connect(hostId, {
          reliable: true,
          metadata: { name }
        });
        dataRef.current = connection;
        connection.on("open", () => {
          connection.send({ type: "hello", name });
        });
        connection.on("data", (raw) => {
          const data = raw as { type?: string; peers?: Array<{ id: string; name: string }> };
          if (data?.type !== "roster" || !Array.isArray(data.peers)) return;
          if (guestTimer) window.clearTimeout(guestTimer);
          const self: RosterEntry = { id: "self", name: "You", self: true };
          setRoster([self, ...data.peers.map((entry) => ({ id: entry.id, name: entry.name }))]);
          setConnecting(false);
          const current = localRef.current;
          if (!current) return;
          data.peers.forEach((entry) => {
            if (!entry.id || entry.id === guest.id) return;
            const call = guest.call(entry.id, current, { metadata: { name } });
            attachCall(call, entry.name);
          });
        });
        connection.on("close", () => {
          if (!cancelled) setNotice("The room host left. The remaining call may still be live.");
        });
        guestTimer = window.setTimeout(() => {
          if (!cancelled) fail("The room host did not answer. Try again.");
        }, 20000);
      });
      guest.on("error", (reason) => {
        if (reason.type === "peer-unavailable") {
          fail("The room host is not online. Ask the founder to start the meeting, then try again.");
        } else if (reason.type === "network" || reason.type === "server-error") {
          fail("The room signaling service is unreachable. Try again in a moment.");
        }
      });
    }

    async function openRoom() {
      try {
        const media = await getLocalMedia();
        if (cancelled) {
          media.stream.getTracks().forEach((track) => track.stop());
          return;
        }
        localRef.current = media.stream;
        cameraRef.current = media.stream.getVideoTracks()[0] ?? null;
        setLocalStream(media.stream);
        setHasAudio(media.hasAudio);
        setHasCamera(media.hasCamera);
        setMediaNote(media.note);
        setAudioMuted(!media.hasAudio);
        setVideoMuted(!media.hasCamera);

        const { Peer } = await import("peerjs");
        if (cancelled) return;
        const host = new Peer(hostId, { debug: 0, config: ICE });
        peerRef.current = host;
        host.on("open", () => {
          if (cancelled) return;
          setupHost(host);
        });
        host.on("error", (reason) => {
          if (cancelled) return;
          if (reason.type === "unavailable-id") {
            host.destroy();
            void setupGuest(Peer as unknown as PeerCtor);
            return;
          }
          if (reason.type === "network" || reason.type === "server-error") {
            fail("The room signaling service is unreachable. Try again in a moment.");
          } else if (reason.type === "browser-incompatible") {
            fail("This browser cannot open a camera room. Try a current Chrome, Safari, or Firefox.");
          }
        });
      } catch {
        fail("The room could not start in this browser.");
      }
    }

    void openRoom();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [hostId, joined, name]);

  function join() {
    setError(null);
    setNotice(null);
    setJoined(true);
  }

  function leave() {
    setError(null);
    setNotice(null);
    setJoined(false);
    setConnecting(false);
    setRemotes({});
    setRoster([]);
    setLocalStream(null);
    setPeopleOpen(false);
  }

  function toggleAudio() {
    if (!hasAudio) return;
    const next = !audioMuted;
    localRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !next;
    });
    setAudioMuted(next);
  }

  function toggleVideo() {
    if (!hasCamera || sharing) return;
    const next = !videoMuted;
    localRef.current?.getVideoTracks().forEach((track) => {
      track.enabled = !next;
    });
    setVideoMuted(next);
  }

  function replaceVideoTrack(track: MediaStreamTrack | null) {
    const stream = localRef.current;
    if (!stream) return;
    const current = stream.getVideoTracks()[0];
    if (current) stream.removeTrack(current);
    if (track) stream.addTrack(track);
    setLocalStream(new MediaStream(stream.getTracks()));
    callsRef.current.forEach((call) => {
      const sender = call.peerConnection
        ?.getSenders()
        .find((candidate) => candidate.track?.kind === "video");
      if (sender) void sender.replaceTrack(track);
    });
  }

  async function toggleShare() {
    if (sharing) {
      screenRef.current?.getTracks().forEach((track) => track.stop());
      screenRef.current = null;
      setSharing(false);
      replaceVideoTrack(cameraRef.current);
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setNotice("Screen sharing is not available in this browser.");
      return;
    }
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const track = screen.getVideoTracks()[0];
      if (!track) return;
      screenRef.current = screen;
      setSharing(true);
      replaceVideoTrack(track);
      track.onended = () => {
        screenRef.current = null;
        setSharing(false);
        replaceVideoTrack(cameraRef.current);
      };
    } catch {
      setNotice("Screen sharing was cancelled.");
    }
  }

  function fullscreen() {
    void frameRef.current?.requestFullscreen?.();
  }

  function focusRoomChat() {
    setPeopleOpen(false);
    const textarea = document.querySelector<HTMLTextAreaElement>(".composer textarea");
    if (!textarea) return;
    textarea.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => textarea.focus({ preventScroll: true }), 320);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(roomLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const area = document.createElement("textarea");
      area.value = roomLink;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  }

  const people = roster.length > 0 ? roster : [{ id: "self", name: "You", self: true }];
  const participantCount = Math.max(1, people.length);
  const localHasVideo = (hasCamera && !videoMuted) || sharing;

  return (
    <section id="room-call" className={`room-call${joined ? " is-live" : ""}`} aria-labelledby="room-call-title">
      <div className="room-call-art" aria-hidden="true" />
      <div className="room-call-arch" aria-hidden="true" />

      {!joined ? (
        <div className="room-call-lobby">
          <div className="room-call-copy">
            <div className="room-call-eyebrow">
              <span className="room-live-dot" />
              Video room / {roomName}
            </div>
            <h2 id="room-call-title" className="serif">
              Meet the <em>founder.</em>
            </h2>
            <p>
              A live camera room for the people in this raise. Voice, video, screen share, and the room feed. No
              install. No KYC. The room link is the key.
            </p>
            <div className="room-call-actions">
              <button type="button" className="btn room-call-primary" onClick={join}>
                Join the video room
              </button>
              <button type="button" className="btn room-call-glass" onClick={() => void copyLink()}>
                {copied ? "Link copied" : "Copy meeting link"}
              </button>
            </div>
            {error && (
              <p className="room-call-error-inline">
                {error}{" "}
                <a href={backupUrl} target="_blank" rel="noreferrer">
                  Open the backup Jitsi room
                </a>
                .
              </p>
            )}
            <div className="room-call-meta">
              <span>{roomLink.replace(/^https?:\/\//, "")}</span>
              <span>Media goes peer to peer in the browser.</span>
            </div>
          </div>

          <div className="room-call-people" aria-label="People in this room">
            <div className="room-avatar-stack">
              <span className="room-avatar">A</span>
              <span className="room-avatar">T</span>
              <span className="room-avatar room-avatar-you">{initial(name)}</span>
            </div>
            <b>The founder and every backer.</b>
            <span>Join when the room is live. Leave whenever you want.</span>
          </div>
        </div>
      ) : (
        <div className="room-call-live">
          <div className="room-call-live-bar">
            <div className="room-call-live-title">
              <span className="room-live-dot" />
              <span className="room-live-label">{connecting ? "Connecting" : "Live now"}</span>
              <b>{roomName}</b>
              <span className="room-call-count">{participantCount} in the room</span>
            </div>
            <div className="room-call-live-actions">
              <button type="button" className="room-text-btn" onClick={() => void copyLink()}>
                {copied ? "Copied" : "Copy link"}
              </button>
              <button type="button" className="room-text-btn" onClick={focusRoomChat}>
                Room chat
              </button>
            </div>
          </div>

          <div className="room-call-frame" ref={frameRef}>
            <div className="room-stage" data-count={1 + Object.keys(remotes).length}>
              <VideoTile stream={localStream} name="You" self hasVideo={localHasVideo} />
              {Object.values(remotes).map((remote) => (
                <VideoTile
                  key={remote.id}
                  stream={remote.stream}
                  name={remote.name}
                  hasVideo={remote.stream.getVideoTracks().length > 0}
                />
              ))}
            </div>
            {connecting && (
              <div className="room-call-loading" role="status">
                <span className="room-call-loader" aria-hidden="true" />
                <b>Opening the room...</b>
                <span>Camera and microphone permissions come next.</span>
              </div>
            )}
          </div>

          {mediaNote && <p className="room-call-media-note">{mediaNote}</p>}
          {notice && <p className="room-call-media-note is-notice">{notice}</p>}

          {peopleOpen && (
            <div className="room-roster" aria-label="People in the room">
              <span className="label">In the room</span>
              {people.map((person) => (
                <span className="room-person" key={person.id}>
                  <i>{initial(person.name)}</i>
                  <b>{person.self ? "You" : person.name}</b>
                </span>
              ))}
            </div>
          )}

          <div className="room-call-controls" aria-label="Meeting controls">
            <button
              type="button"
              className="room-control"
              aria-pressed={audioMuted}
              onClick={toggleAudio}
              disabled={!hasAudio}
              title={hasAudio ? undefined : "No microphone available"}
            >
              <MicIcon muted={audioMuted} />
              <span>{hasAudio ? (audioMuted ? "Unmute" : "Mute") : "No mic"}</span>
            </button>
            <button
              type="button"
              className="room-control"
              aria-pressed={videoMuted}
              onClick={toggleVideo}
              disabled={!hasCamera || sharing}
              title={!hasCamera ? "No camera available" : sharing ? "Stop sharing first" : undefined}
            >
              <CameraIcon muted={videoMuted} />
              <span>{hasCamera ? (videoMuted ? "Start video" : "Stop video") : "No camera"}</span>
            </button>
            <button type="button" className="room-control" aria-pressed={sharing} onClick={() => void toggleShare()}>
              <ScreenIcon />
              <span>{sharing ? "Stop sharing" : "Share screen"}</span>
            </button>
            <span className="room-control-rule" aria-hidden="true" />
            <button
              type="button"
              className={`room-control${peopleOpen ? " is-on" : ""}`}
              aria-pressed={peopleOpen}
              onClick={() => setPeopleOpen((current) => !current)}
            >
              <PeopleIcon />
              <span>People</span>
            </button>
            <button type="button" className="room-control" onClick={fullscreen}>
              <ExpandIcon />
              <span>Fullscreen</span>
            </button>
            <button type="button" className="room-control room-control-leave" onClick={leave}>
              <LeaveIcon />
              <span>Leave</span>
            </button>
          </div>
          <p className="room-call-note">
            Media is peer to peer in the browser. PAIR does not record it. Do not share material nonpublic information.
          </p>
        </div>
      )}
    </section>
  );
}

function MicIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7" />
      {muted && <path d="M4 4l16 16" />}
    </svg>
  );
}

function CameraIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="6" width="12" height="12" rx="3" />
      <path d="M15 10l5-3v10l-5-3" />
      {muted && <path d="M4 4l16 16" />}
    </svg>
  );
}

function ScreenIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M8 21h8M12 17v4M9 11l3-3 3 3M12 8v6" />
    </svg>
  );
}

function PeopleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 20a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.8M17.5 14.2A5.5 5.5 0 0 1 21 20" />
    </svg>
  );
}

function ExpandIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />
    </svg>
  );
}

function LeaveIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 14.5c4.5-4.5 10.5-4.5 15 0l-2.4 3.2c-.6.8-1.7 1-2.5.4l-1.7-1.2a2 2 0 0 1-.8-2v-.8a10 10 0 0 0-2.2 0v.8a2 2 0 0 1-.8 2l-1.7 1.2c-.8.6-1.9.4-2.5-.4L4.5 14.5z" />
    </svg>
  );
}
