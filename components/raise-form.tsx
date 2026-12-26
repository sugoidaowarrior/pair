"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  createPublicClient,
  createWalletClient,
  formatEther,
  http,
  parseEventLogs,
  parseUnits,
  type Address
} from "viem";
import { baseSepolia } from "viem/chains";
import type { SessionUser } from "@/lib/auth";
import { PAIR_FACTORY, explorerTx, factoryAbi, isPairConfigured } from "@/lib/contracts";
import { assertPairChain } from "@/lib/chain-guard";
import { ensureWallet, getWalletAccount } from "@/lib/wallet";
import { FAUCET_LABEL, FAUCET_URL, USDC_FAUCET_LABEL, USDC_FAUCET_URL } from "@/lib/faucet";

type RaiseDraft = {
  name: string;
  oneLine: string;
  liveUrl: string;
  live: string;
  evidence: string;
  symbol: string;
  softCap: string;
  hardCap: string;
  days: string;
  milestones: [string, string, string, string];
  pair: string;
};

type LiveResult = {
  raise: string;
  token: string;
  tx: string;
  name: string;
  symbol: string;
};

const EMPTY: RaiseDraft = {
  name: "",
  oneLine: "",
  liveUrl: "",
  live: "",
  evidence: "",
  symbol: "",
  softCap: "",
  hardCap: "",
  days: "7",
  milestones: ["", "", "", ""],
  pair: "USDC + NVDAc"
};

export function RaiseForm({ user }: { user: SessionUser }) {
  const storageKey = `pair_raise_${user.sub}`;
  const [form, setForm] = useState<RaiseDraft>(EMPTY);
  const [saved, setSaved] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [balance, setBalance] = useState<bigint | null>(null);
  const [live, setLive] = useState<LiveResult | null>(null);

  const rpcUrl = process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC;
  const publicClient = useMemo(
    () => createPublicClient({ chain: baseSepolia, transport: http(rpcUrl || undefined) }),
    [rpcUrl]
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<RaiseDraft>;
        setForm({
          ...EMPTY,
          ...parsed,
          milestones:
            Array.isArray(parsed.milestones) && parsed.milestones.length === 4
              ? (parsed.milestones as [string, string, string, string])
              : EMPTY.milestones
        });
      }
    } catch {
      // A missing or malformed draft starts from the empty form.
    }
    try {
      const stored = ensureWallet(user.sub);
      const account = getWalletAccount(stored);
      setWalletAddress(account.address);
      void publicClient
        .getBalance({ address: account.address })
        .then(setBalance)
        .catch(() => setBalance(null));
    } catch {
      setError("The browser wallet could not be loaded.");
    }
  }, [publicClient, storageKey, user.sub]);

  function setField<K extends keyof RaiseDraft>(key: K, value: RaiseDraft[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setSaved(false);
    setSubmitted(false);
    setLive(null);
  }

  function setMilestone(index: number, value: string) {
    setForm((current) => {
      const milestones = [...current.milestones] as [string, string, string, string];
      milestones[index] = value;
      return { ...current, milestones };
    });
    setSaved(false);
    setSubmitted(false);
    setLive(null);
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

  function validate(): string | null {
    if (!form.name.trim() || !form.oneLine.trim() || !form.evidence.trim()) {
      return "Add the build name, the one line, and the evidence.";
    }
    const soft = Number(form.softCap);
    const hard = Number(form.hardCap);
    if (!form.softCap.trim() || !form.hardCap.trim() || !Number.isFinite(soft) || !Number.isFinite(hard)) {
      return "Add the minimum raise and the target raise in USDC.";
    }
    if (soft <= 0 || hard <= soft) {
      return "The target raise must be larger than the minimum raise.";
    }
    const days = Number(form.days);
    if (!Number.isFinite(days) || days < 1 || days > 60) {
      return "Set the raise window between 1 and 60 days.";
    }
    return null;
  }

  async function createOnchain() {
    const validation = validate();
    if (validation) {
      setError(validation);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await assertPairChain(publicClient);
      const stored = ensureWallet(user.sub);
      const account = getWalletAccount(stored);
      const wallet = createWalletClient({
        account,
        chain: baseSepolia,
        transport: http(rpcUrl || undefined)
      });
      const now = Math.floor(Date.now() / 1000);
      const deadline = BigInt(now + Math.max(1, Number(form.days)) * 86400);
      const symbol = (
        form.symbol.trim() || form.name.trim().replace(/[^a-zA-Z0-9]/g, "").slice(0, 6)
      ).toUpperCase();
      const hash = await wallet.writeContract({
        address: PAIR_FACTORY as Address,
        abi: factoryAbi,
        functionName: "createRaise",
        args: [
          form.name.trim(),
          symbol,
          parseUnits(form.softCap, 6),
          parseUnits(form.hardCap, 6),
          deadline,
          BigInt(86400),
          3000,
          BigInt(30 * 86400),
          "0x65b3a1ef4375481990e9ecff571c0e5ecea38e7b68bf1681a9c108e4394f0995"
        ]
      });
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      const created = parseEventLogs({
        abi: factoryAbi,
        eventName: "RaiseCreated",
        logs: receipt.logs
      })[0];
      if (!created) throw new Error("The factory did not return a raise event.");
      setLive({
        raise: String(created.args.raise),
        token: String(created.args.projectToken),
        tx: hash,
        name: form.name.trim(),
        symbol
      });
      persist();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "The raise was not created. Check the wallet, the balance, and the form."
      );
    } finally {
      setBusy(false);
    }
  }

  function submit() {
    const validation = validate();
    if (validation) {
      setError(validation);
      return;
    }
    if (!isPairConfigured()) {
      try {
        persist();
        setSubmitted(true);
        setError(null);
      } catch {
        setError("The idea could not be saved in this browser.");
      }
      return;
    }
    void createOnchain();
  }

  if (live) {
    return (
      <section className="raise-confirm">
        <div className="eyebrow">Base Sepolia</div>
        <h2>The raise is live.</h2>
        <p>
          {live.name} / {live.symbol}. The project token and the raise are deployed. The USDC and test stock pools open
          when the raise is finalized.
        </p>
        <div className="live-links">
          <Link className="btn btn-primary" href={`/raise/${live.raise}`}>
            Open the live raise
          </Link>
          <a className="btn btn-ghost" href={explorerTx(live.tx)} target="_blank" rel="noreferrer">
            View the transaction
          </a>
          <Link className="btn btn-ghost" href="/builds">
            See the builds
          </Link>
        </div>
        <div className="live-address">Raise {live.raise}</div>
        <div className="live-address">Token {live.token}</div>
        <p className="fine">Testnet assets only. No real funds. The founder is your browser wallet.</p>
      </section>
    );
  }

  if (submitted) {
    return (
      <section className="raise-confirm">
        <div className="eyebrow">Saved</div>
        <h2>The idea is saved.</h2>
        <p>
          This deployment has no factory configured, so the idea was saved in this browser. No raise, token, or pool was
          created.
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
        <b>{isPairConfigured() ? "Live testnet raise." : "Demo intake."}</b>{" "}
        {isPairConfigured()
          ? "This form deploys a project token and opens a raise on Base Sepolia. At finalize, liquidity seeds a USDC pool and a test stock pool. No real funds."
          : "The factory is not configured in this environment, so the form saves the idea in this browser. No raise or token is created."}
      </div>

      <div className="wallet-strip">
        <div>
          <div className="label">Founder wallet</div>
          <div className="wallet-strip-address">{walletAddress ?? "Creating the wallet..."}</div>
        </div>
        <div className="wallet-strip-side">
          <b>{balance !== null ? `${formatEther(balance)} ETH` : "..."}</b>
          <a
            href={FAUCET_URL}
            target="_blank"
            rel="noreferrer"
          >
            Get testnet ETH at the {FAUCET_LABEL} <span aria-hidden="true">→</span>
          </a>
          <a
            href={USDC_FAUCET_URL}
            target="_blank"
            rel="noreferrer"
          >
            Get test USDC at the {USDC_FAUCET_LABEL} (choose Base Sepolia) <span aria-hidden="true">→</span>
          </a>
        </div>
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
                placeholder="NearHr"
                autoComplete="off"
              />
            </label>
            <label className="form-field">
              <span>Token symbol</span>
              <input
                value={form.symbol}
                onChange={(event) => setField("symbol", event.target.value.toUpperCase())}
                placeholder="NHR"
                autoComplete="off"
                maxLength={8}
              />
            </label>
            <label className="form-field form-field-wide">
              <span>One line</span>
              <input
                value={form.oneLine}
                onChange={(event) => setField("oneLine", event.target.value)}
                placeholder="Payroll for distributed teams"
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
              <span>Minimum raise (USDC)</span>
              <input
                value={form.softCap}
                onChange={(event) => setField("softCap", event.target.value)}
                placeholder="100"
                inputMode="decimal"
              />
            </label>
            <label className="form-field">
              <span>Target raise (USDC)</span>
              <input
                value={form.hardCap}
                onChange={(event) => setField("hardCap", event.target.value)}
                placeholder="200"
                inputMode="decimal"
              />
            </label>
            <label className="form-field">
              <span>Raise window (days)</span>
              <input
                value={form.days}
                onChange={(event) => setField("days", event.target.value)}
                placeholder="7"
                inputMode="numeric"
              />
            </label>
            <label className="form-field">
              <span>Pair</span>
              <input value={form.pair} readOnly aria-readonly="true" />
            </label>
            <label className="form-field">
              <span>Founder allocation</span>
              <input value="0% upfront / 12m cliff then 36m linear" readOnly aria-readonly="true" />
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
            <label className="form-field">
              <span>Milestone 4</span>
              <input
                value={form.milestones[3]}
                onChange={(event) => setMilestone(3, event.target.value)}
                placeholder="What unlocks the fourth tranche?"
                autoComplete="off"
              />
            </label>
          </div>
        </section>

        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "Creating the raise..." : isPairConfigured() ? "Create the raise" : "Save the idea"}
          </button>
          <button className="btn btn-ghost" type="button" onClick={saveDraft} disabled={busy}>
            {saved ? "Draft saved" : "Save draft"}
          </button>
          {error && <span className="form-error">{error}</span>}
        </div>
      </form>
    </>
  );
}
