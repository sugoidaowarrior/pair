"use client";

import Link from "next/link";
import { useState } from "react";

import type { SessionUser } from "@/lib/auth";
import type { RoomProject } from "@/lib/room-types";
import { getWalletAccount, loadWallet } from "@/lib/wallet";
import { roomAccessMessage } from "@/lib/room-access-shared";

export function RoomAccessGate({ user, project }: { user: SessionUser; project: RoomProject }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enterRoom() {
    if (busy) return;
    setError(null);
    const wallet = loadWallet(user.sub);
    if (!wallet) {
      setError("No browser wallet found. Open Wallet to create or import the wallet that backed this raise.");
      return;
    }
    setBusy(true);
    try {
      const account = getWalletAccount(wallet);
      const issuedAt = new Date().toISOString();
      const message = roomAccessMessage(project.token, user.sub, account.address, issuedAt);
      const signature = await account.signMessage({ message });
      const response = await fetch(`/api/rooms/${encodeURIComponent(project.token)}/access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: account.address, message, signature, issuedAt })
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) throw new Error(payload.error || "The wallet could not enter this room.");
      window.location.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The wallet could not enter this room.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="room-gate">
      <div className="label">Room / position required</div>
      <h2>The room is for the people who backed the build.</h2>
      <p>
        This room belongs to {project.name}. Connect the wallet that committed to the raise or holds the project
        token. There is no name check and no KYC. The signature proves the seat, and the position is read from the
        chain.
      </p>
      <div className="room-gate-meta">
        <span>{project.stateLabel}</span>
        <span>
          {project.committed} of {project.target} {project.currency} committed
        </span>
        <span>{project.progress.toFixed(0)}% funded</span>
      </div>
      <div className="room-gate-actions">
        <button className="btn btn-primary" type="button" onClick={() => void enterRoom()} disabled={busy}>
          {busy ? "Checking the wallet..." : "Enter with the backing wallet"}
        </button>
        {project.raise && (
          <Link className="btn btn-ghost" href={`/raise/${project.raise}`}>
            Open the raise
          </Link>
        )}
        <Link className="btn btn-ghost" href={`/token/${project.token}`}>
          Project page
        </Link>
      </div>
      {error && <p className="room-gate-error">{error}</p>}
      <p className="room-gate-note">
        Signed in as {user.name}. If the wallet is not in this browser, <Link href="/wallet">open Wallet</Link> first.
        The public project page stays open to everyone.
      </p>
    </div>
  );
}
