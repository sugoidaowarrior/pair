"use client";

import { useState } from "react";
import { GoogleMark } from "./social-marks";
import type { WorkspaceRole } from "@/lib/auth";

const ROLES: Array<{ id: WorkspaceRole; index: string; title: string; copy: string }> = [
  {
    id: "founder",
    index: "I",
    title: "Founder",
    copy: "I am building. Submit a product, publish evidence, and run a raise."
  },
  {
    id: "investor",
    index: "II",
    title: "Investor",
    copy: "I back builds. Explore live products, join rooms, and commit."
  },
  {
    id: "both",
    index: "III",
    title: "Both",
    copy: "I build and back. Switch between the founder and investor desks."
  }
];

export function RolePicker({
  initialRole,
  nextPath
}: {
  initialRole: WorkspaceRole;
  nextPath: string | null;
}) {
  const [role, setRole] = useState<WorkspaceRole>(initialRole);
  const [displayName, setDisplayName] = useState("");
  const cleanName = displayName.replace(/\s+/g, " ").trim().slice(0, 32);
  const query = new URLSearchParams({ role });
  if (nextPath) query.set("next", nextPath);
  if (cleanName) query.set("name", cleanName);

  return (
    <>
      <label className="auth-name">
        <span>Your name</span>
        <input
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          placeholder="How the room will see you"
          autoComplete="name"
          maxLength={32}
        />
      </label>
      <p className="auth-name-hint">This name appears on your desk, your rooms, and your posts.</p>
      <div className="role-grid" role="radiogroup" aria-label="Choose how you will use PAIR">
        {ROLES.map((item) => {
          const active = role === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`role-card${active ? " active" : ""}`}
              onClick={() => setRole(item.id)}
            >
              <span className="role-index">{item.index}</span>
              <span className="role-title">{item.title}</span>
              <span className="role-copy">{item.copy}</span>
            </button>
          );
        })}
      </div>
      <a className="auth-btn primary auth-google" href={`/api/auth/google/start?${query.toString()}`}>
        <span className="mark">
          <GoogleMark />
        </span>
        Continue with Google
      </a>
      <p className="fine role-fine">
        Your role and chosen name are saved in your session. If you choose Both, you can switch at any time.
      </p>
    </>
  );
}
