"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { SessionUser } from "@/lib/auth";

type RaiseDraft = {
  name: string;
  oneLine: string;
  liveUrl: string;
  live: string;
  evidence: string;
  target: string;
  allocation: string;
  milestones: [string, string, string];
  pair: string;
};

const EMPTY: RaiseDraft = {
  name: "",
  oneLine: "",
  liveUrl: "",
  live: "",
  evidence: "",
  target: "",
  allocation: "30",
  milestones: ["", "", ""],
  pair: "NVDAc"
};

export function RaiseForm({ user }: { user: SessionUser }) {
  const storageKey = `pair_raise_${user.sub}`;
  const [form, setForm] = useState<RaiseDraft>(EMPTY);
  const [saved, setSaved] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<RaiseDraft>;
      setForm({
        ...EMPTY,
        ...parsed,
        milestones:
          Array.isArray(parsed.milestones) && parsed.milestones.length === 3
            ? (parsed.milestones as [string, string, string])
            : EMPTY.milestones
      });
    } catch {
      // A missing or malformed draft starts from the empty form.
    }
  }, [storageKey]);

  function setField<K extends keyof RaiseDraft>(key: K, value: RaiseDraft[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setSaved(false);
    setSubmitted(false);
  }

  function setMilestone(index: number, value: string) {
    setForm((current) => {
      const milestones = [...current.milestones] as [string, string, string];
      milestones[index] = value;
      return { ...current, milestones };
    });
    setSaved(false);
    setSubmitted(false);
  }

  function persist() {
    window.localStorage.setItem(storageKey, JSON.stringify(form));
  }

  function saveDraft() {
    try {
      persist();
      setSaved(true);
      setError(null);
      window.setTimeout(() => setSaved(false), 2500);
    } catch {
      setError("The draft could not be saved in this browser.");
    }
  }

  function submit() {
    if (!form.name.trim() || !form.oneLine.trim() || !form.evidence.trim()) {
      setError("Add the build name, the one line, and the evidence.");
      return;
    }
    if (!form.target.trim() || Number(form.target) <= 0) {
      setError("Add a target raise above zero.");
      return;
    }
    try {
      persist();
      setSubmitted(true);
      setError(null);
    } catch {
      setError("The idea could not be saved in this browser.");
    }
  }

  if (submitted) {
    return (
      <section className="raise-confirm">
        <div className="eyebrow">Saved</div>
        <h2>The idea is saved.</h2>
        <p>
          This demo saved the submission in this browser. No raise, token, or pool was created. The real intake needs the
          pool contract and a database.
        </p>
        <div className="raise-confirm-actions">
          <Link className="btn btn-primary" href="/dashboard">
            Back to dashboard
          </Link>
          <button className="btn btn-ghost" type="button" onClick={() => setSubmitted(false)}>
            Edit the idea
          </button>
        </div>
      </section>
    );
  }

  return (
    <>
      <div className="notice raise-notice">
        <b>Demo intake.</b> This form saves the idea in this browser. It does not deploy a token, open a raise, or create
        a pool. The contract layer is not in this build.
      </div>

      <form
        className="raise-form"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <section className="form-section">
          <div className="form-section-head">
            <span className="label">01 / The build</span>
            <h2>What works.</h2>
          </div>
          <div className="form-grid">
            <label className="form-field">
              <span>Build name</span>
              <input
                value={form.name}
                onChange={(event) => setField("name", event.target.value)}
                placeholder="Helio"
                autoComplete="off"
              />
            </label>
            <label className="form-field">
              <span>One line</span>
              <input
                value={form.oneLine}
                onChange={(event) => setField("oneLine", event.target.value)}
                placeholder="AI grid optimization for data centers"
                autoComplete="off"
              />
            </label>
            <label className="form-field form-field-wide">
              <span>Live build link</span>
              <input
                value={form.liveUrl}
                onChange={(event) => setField("liveUrl", event.target.value)}
                placeholder="https://"
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <label className="form-field form-field-wide">
              <span>What is live</span>
              <textarea
                value={form.live}
                onChange={(event) => setField("live", event.target.value)}
                placeholder="Describe the product users can touch today."
              />
            </label>
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-head">
            <span className="label">02 / The evidence</span>
            <h2>Show the work.</h2>
          </div>
          <label className="form-field">
            <span>Evidence</span>
            <textarea
              value={form.evidence}
              onChange={(event) => setField("evidence", event.target.value)}
              placeholder="Revenue, usage, contracts, a console, or a public build log. Put the proof in the room."
            />
          </label>
        </section>

        <section className="form-section">
          <div className="form-section-head">
            <span className="label">03 / The raise</span>
            <h2>Set the terms.</h2>
          </div>
          <div className="form-grid">
            <label className="form-field">
              <span>Target raise (USD)</span>
              <input
                value={form.target}
                onChange={(event) => setField("target", event.target.value)}
                placeholder="250000"
                inputMode="decimal"
              />
            </label>
            <label className="form-field">
              <span>Founder allocation (max 30%)</span>
              <input
                value={form.allocation}
                onChange={(event) => setField("allocation", event.target.value)}
                placeholder="30"
                inputMode="decimal"
              />
            </label>
            <label className="form-field">
              <span>Pair</span>
              <input value={form.pair} readOnly aria-readonly="true" />
            </label>
          </div>
          <div className="form-grid">
            <label className="form-field">
              <span>Milestone 1</span>
              <input
                value={form.milestones[0]}
                onChange={(event) => setMilestone(0, event.target.value)}
                placeholder="What unlocks the first tranche?"
                autoComplete="off"
              />
            </label>
            <label className="form-field">
              <span>Milestone 2</span>
              <input
                value={form.milestones[1]}
                onChange={(event) => setMilestone(1, event.target.value)}
                placeholder="What unlocks the second tranche?"
                autoComplete="off"
              />
            </label>
            <label className="form-field">
              <span>Milestone 3</span>
              <input
                value={form.milestones[2]}
                onChange={(event) => setMilestone(2, event.target.value)}
                placeholder="What unlocks the third tranche?"
                autoComplete="off"
              />
            </label>
          </div>
        </section>

        <div className="form-actions">
          <button className="btn btn-primary" type="submit">
            Submit for review
          </button>
          <button className="btn btn-ghost" type="button" onClick={saveDraft}>
            {saved ? "Draft saved" : "Save draft"}
          </button>
          {error && <span className="form-error">{error}</span>}
        </div>
      </form>
    </>
  );
}
