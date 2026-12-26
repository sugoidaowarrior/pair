"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
import {
  PAIR_FACTORY,
  explorerAddress,
  explorerTx,
  factoryAbi,
  isPairConfigured
} from "@/lib/contracts";
import { ensureWallet, getWalletAccount } from "@/lib/wallet";
import { FAUCET_LABEL, FAUCET_URL, USDC_FAUCET_LABEL, USDC_FAUCET_URL } from "@/lib/faucet";
import { assertPairChain } from "@/lib/chain-guard";
import { XVerify } from "./x-verify";

type Draft = {
  name: string;
  symbol: string;
  oneLine: string;
  founderX: string;
  liveUrl: string;
  live: string;
  evidence: string;
  softCap: string;
  hardCap: string;
  days: string;
  quorum: string;
  milestones: [string, string, string, string];
};

type Result = {
  token: string;
  raise: string;
  tx: string;
  name: string;
  symbol: string;
};

const EMPTY: Draft = {
  name: "",
  symbol: "",
  oneLine: "",
  founderX: "",
  liveUrl: "",
  live: "",
  evidence: "",
  softCap: "",
  hardCap: "",
  days: "14",
  quorum: "30",
  milestones: ["", "", "", ""]
};

const SUPPLY = 1_000_000;
const ALLOCATION = [
  { label: "Founder", value: 30, color: "var(--terra)", note: "Locked, milestone gated" },
  { label: "Investors", value: 50, color: "var(--s3)", note: "Released on claim" },
  { label: "Liquidity", value: 15, color: "var(--s4)", note: "Split across USDC and test stock pools" },
  { label: "Treasury", value: 5, color: "var(--allocation-treasury, var(--ink))", note: "Protocol reserve" }
];

function shortAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function cleanHandle(value: string) {
  return value.trim().replace(/^@+/, "");
}

export function TokenStudio({ user }: { user: SessionUser }) {
  const storageKey = `pair_token_draft_${user.sub}`;
  const [form, setForm] = useState<Draft>(() => ({ ...EMPTY, founderX: user.xHandle ?? "" }));
  const [verifiedHandle, setVerifiedHandle] = useState<string | null>(user.xHandle ?? null);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [balance, setBalance] = useState<bigint | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const normalizedFounder = cleanHandle(form.founderX);
  const isXVerified =
    Boolean(verifiedHandle) &&
    normalizedFounder.toLowerCase() === cleanHandle(verifiedHandle ?? "").toLowerCase();

  const rpcUrl = process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC;
  const publicClient = useMemo(
    () => createPublicClient({ chain: baseSepolia, transport: http(rpcUrl || undefined) }),
    [rpcUrl]
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<Draft>;
      const savedFounderX =
        typeof parsed.founderX === "string" && parsed.founderX.trim()
          ? parsed.founderX
          : user.xHandle ?? "";
      setForm({
        ...EMPTY,
        ...parsed,
        founderX: savedFounderX,
        milestones:
          Array.isArray(parsed.milestones) && parsed.milestones.length === 4
            ? (parsed.milestones as [string, string, string, string])
            : EMPTY.milestones
      });
    } catch {
      // A malformed draft starts from the empty studio.
    }
  }, [storageKey]);

  const refreshWallet = useCallback(async () => {
    try {
      const stored = ensureWallet(user.sub);
      const account = getWalletAccount(stored);
      setWalletAddress(account.address);
      const nextBalance = await publicClient.getBalance({ address: account.address });
      setBalance(nextBalance);
      setWalletError(null);
    } catch {
      setWalletError("The browser wallet could not be loaded. Reload the studio and try again.");
    }
  }, [publicClient, user.sub]);

  useEffect(() => {
    void refreshWallet();
  }, [refreshWallet]);

  function setField<K extends keyof Draft>(key: K, value: Draft[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setSaved(false);
    setError(null);
  }

  function setMilestone(index: number, value: string) {
    setForm((current) => {
      const milestones = [...current.milestones] as [string, string, string, string];
      milestones[index] = value;
      return { ...current, milestones };
    });
    setSaved(false);
    setError(null);
  }

  function saveDraft() {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(form));
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2400);
      setError(null);
    } catch {
      setError("This browser could not save the draft.");
    }
  }

  function validate(): string | null {
    if (!form.name.trim()) return "Name the token.";
    if (!/^[A-Z0-9]{2,8}$/.test(form.symbol.trim())) {
      return "Ticker must be 2 to 8 letters or numbers.";
    }
    if (!form.oneLine.trim()) return "Add the one line that explains the build.";
    if (!form.founderX.trim()) return "Add the founder X handle.";
    if (!/^[A-Za-z0-9_]{1,15}$/.test(form.founderX.trim().replace(/^@+/, ""))) {
      return "Use the X handle, without spaces.";
    }
    if (!isXVerified) return "Verify the founder X before you launch.";
    if (!form.evidence.trim()) return "Add the evidence the room can inspect.";
    if (!form.softCap.trim() || !form.hardCap.trim()) {
      return "Add the minimum raise and the target raise.";
    }
    const soft = Number(form.softCap);
    const hard = Number(form.hardCap);
    if (!Number.isFinite(soft) || !Number.isFinite(hard) || soft <= 0 || hard <= soft) {
      return "The target raise must be larger than the minimum raise.";
    }
    const days = Number(form.days);
    if (!Number.isFinite(days) || days < 1 || days > 60) {
      return "Set the raise window between 1 and 60 days.";
    }
    const quorum = Number(form.quorum);
    if (!Number.isFinite(quorum) || quorum < 1 || quorum > 100) {
      return "Set the vote quorum between 1 and 100 percent.";
    }
    if (form.milestones.some((milestone) => !milestone.trim())) {
      return "Name all four milestones.";
    }
    if (form.liveUrl.trim() && !/^https?:\/\//i.test(form.liveUrl.trim())) {
      return "The live build link must start with http:// or https://.";
    }
    return null;
  }

  async function launch() {
    const validation = validate();
    if (validation) {
      setError(validation);
      return;
    }
    if (!isPairConfigured()) {
      setError("The factory is not configured in this environment.");
      return;
    }
    if (balance !== null && balance === BigInt(0)) {
      setError("This wallet has no testnet ETH. Use the faucet, then refresh the balance.");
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
      const symbol = form.symbol.trim().toUpperCase();
      const deadline = BigInt(Math.floor(Date.now() / 1000) + Math.max(1, Number(form.days)) * 86400);
      const quorumBps = Math.round(Number(form.quorum) * 100);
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
          BigInt(3 * 86400),
          quorumBps,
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
      if (!created) throw new Error("The factory did not return a token event.");
      setResult({
        token: String(created.args.projectToken),
        raise: String(created.args.raise),
        tx: hash,
        name: form.name.trim(),
        symbol
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "The token was not created. Check the wallet and try again."
      );
    } finally {
      setBusy(false);
    }
  }

  async function copy(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      window.prompt("Copy this address", value);
    }
  }

  if (result) {
    return (
      <section className="ts-success">
        <div className="eyebrow">Base Sepolia / Token created</div>
        <h1>
          {result.name} is <em>live.</em>
        </h1>
        <p className="lead">
          The project token and its raise are deployed. The USDC and test stock pools open when the raise finalizes.
        </p>
        <div className="ts-success-grid">
          <div className="ts-success-card">
            <span className="label">Project token</span>
            <b>{result.symbol}</b>
            <code>{result.token}</code>
            <div className="ts-success-actions">
              <Link className="btn btn-primary" href={`/token/${result.token}`}>
                Open the token
              </Link>
              <button className="btn btn-ghost" type="button" onClick={() => void copy(result.token, "token")}>
                {copied === "token" ? "Copied" : "Copy address"}
              </button>
            </div>
            <a className="link-btn" href={explorerAddress(result.token)} target="_blank" rel="noreferrer">
              View on Basescan <span aria-hidden="true">→</span>
            </a>
          </div>
          <div className="ts-success-card">
            <span className="label">Raise</span>
            <b>{shortAddress(result.raise)}</b>
            <code>{result.raise}</code>
            <div className="ts-success-actions">
              <Link className="btn btn-primary" href={`/raise/${result.raise}`}>
                Open the raise
              </Link>
              <Link className="btn btn-ghost" href={`/room?token=${result.token}`}>
                Enter the room
              </Link>
            </div>
            <a className="link-btn" href={explorerAddress(result.raise)} target="_blank" rel="noreferrer">
              View on Basescan <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
        <div className="ts-success-foot">
          <a className="link-btn" href={explorerTx(result.tx)} target="_blank" rel="noreferrer">
            Transaction <span aria-hidden="true">→</span>
          </a>
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => {
              setResult(null);
              setForm(EMPTY);
            }}
          >
            Create another token
          </button>
        </div>
        <p className="fine">Testnet assets only. No real funds. The founder is the browser wallet.</p>
      </section>
    );
  }

  return (
    <>
      <div className="ts-head">
        <div className="eyebrow">New token / Base Sepolia</div>
        <h1>
          Launch the <em>token.</em>
        </h1>
        <p className="lead">
          A paired token, a milestone raise, and a room with every backer. The build is the pitch.
        </p>
      </div>

      <div className="ts-grid">
        <form
          id="token-form"
          className="ts-form"
          onSubmit={(event) => {
            event.preventDefault();
            void launch();
          }}
        >
          <div className="ts-wallet">
            <div>
              <span className="label">Founder wallet</span>
              <code>{walletAddress ? shortAddress(walletAddress) : "Creating the wallet..."}</code>
            </div>
            <div className="ts-wallet-side">
              <b>{balance !== null ? `${formatEther(balance)} ETH` : "..."}</b>
              <button type="button" className="link-btn" onClick={() => void refreshWallet()}>
                Refresh
              </button>
            </div>
            <a
              className="link-btn ts-faucet"
              href={FAUCET_URL}
              target="_blank"
              rel="noreferrer"
            >
              Get testnet ETH at the {FAUCET_LABEL} <span aria-hidden="true">→</span>
            </a>
            <a
              className="link-btn ts-faucet"
              href={USDC_FAUCET_URL}
              target="_blank"
              rel="noreferrer"
            >
              Get test USDC at the {USDC_FAUCET_LABEL} (choose Base Sepolia) <span aria-hidden="true">→</span>
            </a>
          </div>
          {walletError && <p className="ts-error">{walletError}</p>}
          {balance === BigInt(0) && (
            <p className="ts-warning">
              This wallet has no testnet ETH. Fund it from the faucet before launching. Gas is paid on Base Sepolia.
            </p>
          )}
          {!isPairConfigured() && (
            <p className="ts-warning">
              The factory is not configured here, so the studio cannot deploy. The draft still saves in this browser.
            </p>
          )}

          <section className="ts-section">
            <div className="ts-section-head">
              <span className="label">I / Identity</span>
              <h2>Name the token.</h2>
            </div>
            <div className="ts-fields">
              <label className="ts-field">
                <span>Token name</span>
                <input
                  value={form.name}
                  onChange={(event) => setField("name", event.target.value)}
                  placeholder="NearHr"
                  autoComplete="off"
                />
              </label>
              <label className="ts-field">
                <span>Ticker</span>
                <input
                  value={form.symbol}
                  onChange={(event) => setField("symbol", event.target.value.toUpperCase())}
                  placeholder="NHR"
                  autoComplete="off"
                  maxLength={8}
                />
              </label>
              <label className="ts-field ts-wide">
                <span>One line</span>
                <input
                  value={form.oneLine}
                  onChange={(event) => setField("oneLine", event.target.value)}
                  placeholder="Payroll for distributed teams"
                  autoComplete="off"
                />
              </label>
              <label className="ts-field">
                <span>Founder X</span>
                <input
                  value={form.founderX}
                  onChange={(event) => setField("founderX", event.target.value)}
                  placeholder="founder"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
              <div className="ts-wide">
                <XVerify
                  handle={form.founderX}
                  verified={isXVerified}
                  onVerified={(handle) => {
                    setField("founderX", handle);
                    setVerifiedHandle(handle);
                  }}
                />
              </div>
              <label className="ts-field">
                <span>Live build link</span>
                <input
                  value={form.liveUrl}
                  onChange={(event) => setField("liveUrl", event.target.value)}
                  placeholder="https://"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
              <label className="ts-field">
                <span>What is live today</span>
                <input
                  value={form.live}
                  onChange={(event) => setField("live", event.target.value)}
                  placeholder="A live payroll desk and USDC payouts"
                  autoComplete="off"
                />
              </label>
              <label className="ts-field ts-wide">
                <span>Evidence</span>
                <textarea
                  value={form.evidence}
                  onChange={(event) => setField("evidence", event.target.value)}
                  placeholder="Revenue, usage, contracts, a console, or a public build log. Put the proof in the room."
                />
              </label>
            </div>
          </section>

          <section className="ts-section">
            <div className="ts-section-head">
              <span className="label">II / Supply</span>
              <h2>Fixed at 1,000,000.</h2>
            </div>
            <div className="ts-supply">
              <div className="ts-supply-top">
                <b className="serif">1,000,000</b>
                <span className="ts-pill">Fixed supply</span>
              </div>
              <div className="ts-allocation-bar" aria-hidden="true">
                {ALLOCATION.map((item) => (
                  <i key={item.label} style={{ width: `${item.value}%`, background: item.color }} />
                ))}
              </div>
              <div className="ts-allocation">
                {ALLOCATION.map((item) => (
                  <div key={item.label}>
                    <i style={{ background: item.color }} />
                    <span>{item.label}</span>
                    <b>{item.value}%</b>
                    <em>{item.note}</em>
                  </div>
                ))}
              </div>
            </div>
            <p className="ts-note">
              Founder tokens stay locked for a 12 month cliff, then release linearly over 36 months. Founder cash
              starts at zero. Four proof gated tranches release only after passing milestone votes tied to a live demo,
              a commit hash, a live URL, and an invoice manifest.
            </p>
          </section>

          <section className="ts-section">
            <div className="ts-section-head">
              <span className="label">III / Raise</span>
              <h2>Set the terms.</h2>
            </div>
            <div className="ts-fields">
              <label className="ts-field">
                <span>Minimum raise (USDC)</span>
                <input
                  value={form.softCap}
                  onChange={(event) => setField("softCap", event.target.value)}
                  placeholder="0.01"
                  inputMode="decimal"
                />
              </label>
              <label className="ts-field">
                <span>Target raise (USDC)</span>
                <input
                  value={form.hardCap}
                  onChange={(event) => setField("hardCap", event.target.value)}
                  placeholder="0.05"
                  inputMode="decimal"
                />
              </label>
              <label className="ts-field">
                <span>Raise window (days)</span>
                <input
                  value={form.days}
                  onChange={(event) => setField("days", event.target.value)}
                  placeholder="14"
                  inputMode="numeric"
                />
              </label>
              <label className="ts-field">
                <span>Vote quorum (%)</span>
                <input
                  value={form.quorum}
                  onChange={(event) => setField("quorum", event.target.value)}
                  placeholder="30"
                  inputMode="numeric"
                />
              </label>
              <label className="ts-field">
                <span>Pair</span>
                <input value="USDC settlement asset" readOnly aria-readonly="true" />
              </label>
              <label className="ts-field">
                <span>Vote window</span>
                <input value="3 days per milestone" readOnly aria-readonly="true" />
              </label>
            </div>
          </section>

          <section className="ts-section">
            <div className="ts-section-head">
              <span className="label">IV / Milestones</span>
              <h2>Name the gates.</h2>
            </div>
            <div className="ts-fields">
              {form.milestones.map((milestone, index) => (
                <label className="ts-field ts-wide" key={index}>
                  <span>Milestone {index + 1}</span>
                  <input
                    value={milestone}
                    onChange={(event) => setMilestone(index, event.target.value)}
                    placeholder={
                      index === 0
                        ? "The first working release"
                        : index === 1
                          ? "The next proof of demand"
                          : index === 2
                            ? "The next proof gate"
                            : "The scale gate"
                    }
                    autoComplete="off"
                  />
                </label>
              ))}
            </div>
          </section>

          <div className="ts-submit">
            <button className="btn btn-primary" type="submit" disabled={busy || !isPairConfigured()}>
              {busy ? "Creating the token..." : "Create the token"}
            </button>
            <button className="btn btn-ghost" type="button" onClick={saveDraft} disabled={busy}>
              {saved ? "Draft saved" : "Save draft"}
            </button>
            {error && <span className="ts-error">{error}</span>}
          </div>
        </form>

        <aside className="ts-aside">
          <div className="ts-preview">
            <div className="ts-preview-top">
              <span className="label">Live preview</span>
              <span className="ts-pill">Token</span>
            </div>
            <div className="ts-token-mark serif">{(form.name || "P").trim().charAt(0).toUpperCase()}</div>
            <h2 className="serif">{form.name.trim() || "Your token"}</h2>
            <div className="ts-ticker">{form.symbol.trim() || "TICKER"} / USDC + NVDAc</div>
            <p>{form.oneLine.trim() || "The one line that makes the room lean in."}</p>
            <div className="ts-preview-supply">
              <span>Fixed supply</span>
              <b className="serif">1,000,000</b>
            </div>
            <div className="ts-preview-split">
              <span>Supply split</span>
              <span>30 / 50 / 15 / 5</span>
            </div>
            <div className="ts-preview-allocation" aria-hidden="true">
              {ALLOCATION.map((item) => (
                <i key={item.label} style={{ width: `${item.value}%`, background: item.color }} />
              ))}
            </div>
            <div className="ts-preview-rows">
              <div>
                <span>Founder X</span>
                <b>{form.founderX.trim() ? `@${form.founderX.trim().replace(/^@+/, "")}` : "Not set"}</b>
              </div>
              <div>
                <span>Founder allocation</span>
                <b>12m cliff / 36m linear</b>
              </div>
              <div>
                <span>Target raise</span>
                <b>{form.hardCap.trim() ? `${form.hardCap} USDC` : "Not set"}</b>
              </div>
              <div>
                <span>Window</span>
                <b>{form.days ? `${form.days} days` : "Not set"}</b>
              </div>
            </div>
            <button
              className="btn btn-primary ts-preview-cta"
              type="submit"
              form="token-form"
              disabled={busy || !isPairConfigured()}
            >
              {busy ? "Creating the token..." : "Create the token"}
            </button>
            {error && <p className="ts-preview-error">{error}</p>}
            <div className="ts-preview-arch" aria-hidden="true" />
          </div>
          <p className="ts-aside-note">
            Deploys a project token and a USDC raise on Base Sepolia. At finalize the liquidity allocation seeds a USDC
            pool and a test stock pool. No KYC. Testnet only. The stock side is a mock test asset behind a testnet
            compliance stub.
          </p>
        </aside>
      </div>
    </>
  );
}
