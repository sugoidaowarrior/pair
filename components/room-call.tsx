"use client";

import { useEffect, useRef, useState } from "react";
import type { DataConnection, MediaConnection, Peer as PeerInstance } from "peerjs";
import type { SessionUser } from "@/lib/auth";
import { displayName } from "@/lib/display";

type Remote = {
  id: string;
  name: string;
  camera: MediaStream | null;
  screen: MediaStream | null;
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
type CallKind = "camera" | "screen";

const ICE_STUN: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:global.stun.twilio.com:3478" }
];

const turnUrl = process.env.NEXT_PUBLIC_TURN_URL?.trim();
const turnUsername = process.env.NEXT_PUBLIC_TURN_USERNAME?.trim();
const turnCredential = process.env.NEXT_PUBLIC_TURN_CREDENTIAL?.trim();
const ICE_SERVERS: RTCIceServer[] = turnUrl && turnUsername && turnCredential
  ? [...ICE_STUN, { urls: turnUrl.split(",").map((url) => url.trim()).filter(Boolean), username: turnUsername, credential: turnCredential }]
  : ICE_STUN;

const ICE: RTCConfiguration = {
  iceServers: ICE_SERVERS
};

function initial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "P";
}

function hasVideo(stream: MediaStream | null) {
  return Boolean(
    stream &&
      stream
        .getVideoTracks()
        .some((track) => track.readyState === "live" && track.enabled !== false)
  );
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
  kind = "camera"
}: {
  stream: MediaStream | null;
  name: string;
  self?: boolean;
  kind?: CallKind;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const live = hasVideo(stream);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (video.srcObject !== stream) video.srcObject = stream;
    return () => {
      if (video.srcObject === stream) video.srcObject = null;
    };
  }, [stream]);

  return (
    <div className={`room-tile is-${kind}${self ? " is-self" : ""}${live ? "" : " is-audio"}`}>
      <video ref={ref} autoPlay playsInline muted={self || kind === "screen"} aria-label={name} />
      {!live && (
        <div className="room-tile-slate" aria-hidden="true">
          <span>{initial(name)}</span>
          <b>{kind === "screen" ? "Screen off" : "Camera off"}</b>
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
  roomHref,
  user
}: {
  roomSlug: string;
  roomName: string;
  roomHref: string;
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
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [remotes, setRemotes] = useState<Record<string, Remote>>({});
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [hasAudio, setHasAudio] = useState(true);
  const [hasCamera, setHasCamera] = useState(true);
  const [mediaNote, setMediaNote] = useState<string | null>(null);
  const [roomLink, setRoomLink] = useState(roomHref);

  const peerRef = useRef<PeerInstance | null>(null);
  const dataRef = useRef<DataConnection | null>(null);
  const connectionsRef = useRef<Map<string, DataConnection>>(new Map());
  const cameraCallsRef = useRef<Map<string, MediaConnection>>(new Map());
  const inScreenCallsRef = useRef<Map<string, MediaConnection>>(new Map());
  const outScreenCallsRef = useRef<Map<string, MediaConnection>>(new Map());
  const guestsRef = useRef<RosterEntry[]>([]);
  const peersRef = useRef<Map<string, RosterEntry>>(new Map());
  const isHostRef = useRef(false);
  const localRef = useRef<MediaStream | null>(null);
  const screenRef = useRef<MediaStream | null>(null);
  const screenBroadcastRef = useRef<(() => void) | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const name = displayName(user.name);
  const hostId = `pairroom${roomSlug.replace(/[^a-zA-Z0-9]/g, "").toLowerCase()}host`;
  const backupUrl = `https://jitsi.riot.im/${roomSlug}`;

  useEffect(() => {
    setRoomLink(`${window.location.origin}${roomHref.startsWith("/") ? roomHref : `/${roomHref}`}`);
  }, [roomHref]);

  useEffect(() => {
    if (!joined) return;
    let cancelled = false;
    let guestTimer = 0;
    setConnecting(true);
    setError(null);
    setNotice(null);

    function closeMap(map: Map<string, MediaConnection>) {
      map.forEach((call) => {
        try {
          call.close();
        } catch {
          // A closed call is already gone.
        }
      });
      map.clear();
    }

    function cleanup() {
      if (guestTimer) window.clearTimeout(guestTimer);
      closeMap(cameraCallsRef.current);
      closeMap(inScreenCallsRef.current);
      closeMap(outScreenCallsRef.current);
      connectionsRef.current.forEach((connection) => {
        try {
          connection.close();
        } catch {
          // A closed connection is already gone.
        }
      });
      connectionsRef.current.clear();
      dataRef.current?.close();
      dataRef.current = null;
      peerRef.current?.destroy();
      peerRef.current = null;
      screenRef.current?.getTracks().forEach((track) => track.stop());
      screenRef.current = null;
      localRef.current?.getTracks().forEach((track) => track.stop());
      localRef.current = null;
      guestsRef.current = [];
      peersRef.current.clear();
      isHostRef.current = false;
      setLocalStream(null);
      setScreenStream(null);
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

    function addRemoteStream(id: string, remoteName: string, kind: CallKind, stream: MediaStream) {
      if (cancelled) return;
      const safeName = remoteName.trim() || "Guest";
      setRemotes((current) => {
        const previous = current[id] ?? { id, name: safeName, camera: null, screen: null };
        return {
          ...current,
          [id]: {
            ...previous,
            name: safeName,
            [kind]: stream
          }
        };
      });
      setRoster((current) =>
        current.some((entry) => entry.id === id) ? current : [...current, { id, name: safeName }]
      );
    }

    function removeRemoteStream(id: string, kind: CallKind) {
      setRemotes((current) => {
        const previous = current[id];
        if (!previous) return current;
        const next = { ...previous, [kind]: null };
        if (!next.camera && !next.screen) {
          const copy = { ...current };
          delete copy[id];
          return copy;
        }
        return { ...current, [id]: next };
      });
    }

    function removePeer(id: string) {
      cameraCallsRef.current.get(id)?.close();
      inScreenCallsRef.current.get(id)?.close();
      outScreenCallsRef.current.get(id)?.close();
      cameraCallsRef.current.delete(id);
      inScreenCallsRef.current.delete(id);
      outScreenCallsRef.current.delete(id);
      peersRef.current.delete(id);
      setRemotes((current) => {
        if (!current[id]) return current;
        const copy = { ...current };
        delete copy[id];
        return copy;
      });
      setRoster((current) => current.filter((entry) => entry.self || entry.id !== id));
    }

    function attachCameraCall(call: MediaConnection, remoteName: string) {
      const existing = cameraCallsRef.current.get(call.peer);
      if (existing && existing !== call) existing.close();
      cameraCallsRef.current.set(call.peer, call);
      call.on("stream", (stream) => addRemoteStream(call.peer, remoteName, "camera", stream));
      call.on("close", () => {
        if (cameraCallsRef.current.get(call.peer) === call) cameraCallsRef.current.delete(call.peer);
        removeRemoteStream(call.peer, "camera");
      });
      call.on("error", () => {
        if (cameraCallsRef.current.get(call.peer) === call) cameraCallsRef.current.delete(call.peer);
        removeRemoteStream(call.peer, "camera");
      });
    }

    function attachIncomingScreen(call: MediaConnection, remoteName: string) {
      const existing = inScreenCallsRef.current.get(call.peer);
      if (existing && existing !== call) existing.close();
      inScreenCallsRef.current.set(call.peer, call);
      call.on("stream", (stream) => addRemoteStream(call.peer, remoteName, "screen", stream));
      call.on("close", () => {
        if (inScreenCallsRef.current.get(call.peer) === call) inScreenCallsRef.current.delete(call.peer);
        removeRemoteStream(call.peer, "screen");
      });
      call.on("error", () => {
        if (inScreenCallsRef.current.get(call.peer) === call) inScreenCallsRef.current.delete(call.peer);
        removeRemoteStream(call.peer, "screen");
      });
    }

    function attachOutgoingScreen(call: MediaConnection) {
      const existing = outScreenCallsRef.current.get(call.peer);
      if (existing && existing !== call) existing.close();
      outScreenCallsRef.current.set(call.peer, call);
      call.on("close", () => {
        if (outScreenCallsRef.current.get(call.peer) === call) outScreenCallsRef.current.delete(call.peer);
      });
      call.on("error", () => {
        if (outScreenCallsRef.current.get(call.peer) === call) outScreenCallsRef.current.delete(call.peer);
      });
    }

    function answerCall(call: MediaConnection) {
      const metadata = call.metadata as { name?: string; kind?: string } | undefined;
      const remoteName = metadata?.name ?? "Guest";
      const kind: CallKind = metadata?.kind === "screen" ? "screen" : "camera";

      if (kind === "screen") {
        attachIncomingScreen(call, remoteName);
        // A screen call is one way. Answer empty so the caller receives
        // only the screen we deliberately send in the other direction.
        call.answer(new MediaStream());
        return;
      }

      const stream = localRef.current;
      if (!stream) {
        call.close();
        return;
      }
      attachCameraCall(call, remoteName);
      call.answer(stream);
    }

    function sendScreenTo(peer: PeerInstance, peerId: string) {
      const stream = screenRef.current;
      if (!stream || cancelled) return;
      const existing = outScreenCallsRef.current.get(peerId);
      if (existing) {
        try {
          existing.close();
        } catch {
          // A closed call is already gone.
        }
      }
      try {
        const call = peer.call(peerId, stream, { metadata: { name, kind: "screen" } });
        attachOutgoingScreen(call);
      } catch {
        setNotice("The screen stream could not reach one person in the room.");
      }
    }

    function broadcastScreen() {
      const peer = peerRef.current;
      if (!peer || !screenRef.current) return;
      if (isHostRef.current) {
        guestsRef.current.forEach((guest) => sendScreenTo(peer, guest.id));
        return;
      }
      peersRef.current.forEach((entry) => sendScreenTo(peer, entry.id));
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

    function sendRoster(host: PeerInstance) {
      const payload = [{ id: host.id, name }, ...guestsRef.current];
      connectionsRef.current.forEach((connection) => {
        try {
          connection.send({ type: "roster", peers: payload });
        } catch {
          // A connection that just closed will drop from the map.
        }
      });
    }

    function setupHost(host: PeerInstance) {
      isHostRef.current = true;
      setupCommon(host);
      const self: RosterEntry = { id: "self", name: "You", self: true };
      setRoster([self]);
      setConnecting(false);
      host.on("connection", (connection) => {
        connectionsRef.current.set(connection.peer, connection);
        connection.on("data", (raw) => {
          const data = raw as { type?: string; name?: string };
          if (data?.type !== "hello") return;
          const guest: RosterEntry = {
            id: connection.peer,
            name: String(data.name || "Guest")
          };
          if (!guestsRef.current.some((entry) => entry.id === guest.id)) {
            guestsRef.current = [...guestsRef.current, guest];
          }
          setRoster([self, ...guestsRef.current]);
          sendRoster(host);
          if (screenRef.current) sendScreenTo(host, guest.id);
        });
        connection.on("close", () => {
          connectionsRef.current.delete(connection.peer);
          guestsRef.current = guestsRef.current.filter((entry) => entry.id !== connection.peer);
          setRoster([self, ...guestsRef.current]);
          removePeer(connection.peer);
          sendRoster(host);
        });
      });
    }

    async function setupGuest(PeerClass: PeerCtor) {
      const guest = new PeerClass({ debug: 0, config: ICE });
      peerRef.current = guest;
      isHostRef.current = false;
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
          const entries = data.peers.filter((entry) => entry.id && entry.id !== guest.id);
          peersRef.current = new Map(entries.map((entry) => [entry.id, entry]));
          setRoster([self, ...entries]);
          setConnecting(false);
          const current = localRef.current;
          if (current) {
            entries.forEach((entry) => {
              if (cameraCallsRef.current.has(entry.id)) return;
              const isHost = entry.id === hostId;
              const initiates = isHost || guest.id.localeCompare(entry.id) < 0;
              if (!initiates) return;
              try {
                const call = guest.call(entry.id, current, { metadata: { name, kind: "camera" } });
                attachCameraCall(call, entry.name);
              } catch {
                // A peer that leaves during the roster update is skipped.
              }
            });
          }
          if (screenRef.current) {
            entries.forEach((entry) => sendScreenTo(guest, entry.id));
          }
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

    // The screen can start after the room is live. Keep the broadcast
    // hook on the component so the share button can call it.
    screenBroadcastRef.current = broadcastScreen;

    void openRoom();

    return () => {
      cancelled = true;
      screenBroadcastRef.current = null;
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
    setScreenStream(null);
    setSharing(false);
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
    if (!hasCamera) return;
    const next = !videoMuted;
    localRef.current?.getVideoTracks().forEach((track) => {
      track.enabled = !next;
    });
    setVideoMuted(next);
  }

  function stopScreenShare(message: string | null = null) {
    screenRef.current?.getTracks().forEach((track) => track.stop());
    screenRef.current = null;
    setScreenStream(null);
    setSharing(false);
    outScreenCallsRef.current.forEach((call) => {
      try {
        call.close();
      } catch {
        // A closed call is already gone.
      }
    });
    outScreenCallsRef.current.clear();
    if (message) setNotice(message);
  }

  async function toggleShare() {
    if (sharing) {
      stopScreenShare();
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setNotice("Screen sharing is not available in this browser. Use a current Chrome, Edge, or Safari.");
      return;
    }
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30, max: 60 } },
        audio: false
      });
      const track = screen.getVideoTracks()[0];
      if (!track) {
        screen.getTracks().forEach((item) => item.stop());
        setNotice("No screen was selected.");
        return;
      }
      screenRef.current = screen;
      setScreenStream(screen);
      setSharing(true);
      setNotice(null);
      track.onended = () => stopScreenShare("Screen sharing stopped.");
      screenBroadcastRef.current?.();
    } catch (reason) {
      const message =
        reason instanceof DOMException && reason.name === "NotAllowedError"
          ? "Screen sharing was cancelled."
          : "Screen sharing could not start. Check the browser screen permission.";
      setNotice(message);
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
  const remoteList = Object.values(remotes);
  const remoteScreen = remoteList.find((remote) => hasVideo(remote.screen));
  const activeScreen = hasVideo(screenStream) ? screenStream : remoteScreen?.screen ?? null;
  const screenOwner = hasVideo(screenStream)
    ? "Your screen"
    : remoteScreen
      ? `Screen from ${remoteScreen.name}`
      : "Screen";
  const cameraTiles = [
    <VideoTile
      key="self"
      stream={localStream}
      name="You"
      self
      kind="camera"
    />,
    ...remoteList
      .filter((remote) => remote.camera)
      .map((remote) => (
        <VideoTile key={`${remote.id}-camera`} stream={remote.camera} name={remote.name} kind="camera" />
      ))
  ];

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
              install. No KYC. A position in the raise is the key.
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

          {sharing && (
            <div className="room-share-banner" role="status">
              <span>
                <i aria-hidden="true" />
                You are sharing your screen
              </span>
              <button type="button" onClick={() => stopScreenShare()}>
                Stop sharing
              </button>
            </div>
          )}

          <div className="room-call-frame" ref={frameRef}>
            {activeScreen ? (
              <div className="room-stage is-screen">
                <div className="room-screen-main">
                  <VideoTile
                    stream={activeScreen}
                    name={screenOwner}
                    kind="screen"
                    self={Boolean(hasVideo(screenStream))}
                  />
                  <span className="room-screen-kind">Live screen</span>
                </div>
                <aside className="room-camera-rail" aria-label="Cameras">
                  <div className="room-camera-rail-head">
                    <span>Camera</span>
                    <b>{cameraTiles.length}</b>
                  </div>
                  <div className="room-camera-rail-list">{cameraTiles}</div>
                </aside>
              </div>
            ) : (
              <div className="room-stage" data-count={Math.max(1, cameraTiles.length)}>
                {cameraTiles}
              </div>
            )}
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
              disabled={!hasCamera}
              title={!hasCamera ? "No camera available" : undefined}
            >
              <CameraIcon muted={videoMuted} />
              <span>{hasCamera ? (videoMuted ? "Start video" : "Stop video") : "No camera"}</span>
            </button>
            <button
              type="button"
              className={`room-control${sharing ? " is-on" : ""}`}
              aria-pressed={sharing}
              onClick={() => void toggleShare()}
            >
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
