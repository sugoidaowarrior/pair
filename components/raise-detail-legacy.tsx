"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  createPublicClient,
  createWalletClient,
  formatEther,
  http,
  isAddress,
  parseEther,
  type Address,
  type Transport,
  type WalletClient
} from "viem";
import { baseSepolia } from "viem/chains";
import type { PrivateKeyAccount } from "viem/accounts";
import type { SessionUser } from "@/lib/auth";
import {
  explorerAddress,
  explorerTx,
  raiseAbiV1 as raiseAbi,
  raiseStateLabel,
  tokenAbi
} from "@/lib/contracts";
import { ensureWallet, getWalletAccount } from "@/lib/wallet";
import { assertPairChain } from "@/lib/chain-guard";
import { LEGACY_RAISES } from "@/lib/live-project";
import { FAUCET_LABEL, FAUCET_URL } from "@/lib/faucet";
import { explainTransactionError } from "@/lib/tx-errors";

type RaiseData = {
  founder: Address;
  treasury: Address;
  projectToken: Address;
  stockToken: Address;
  softCap: bigint;
  hardCap: bigint;
  deadline: bigint;
  totalRaised: bigint;
  state: number;
  pool: Address;
  founderClaimable: bigint;
  founderTokensUnlocked: bigint;
  founderTokensClaimed: bigint;
  founderTokenCliffEnd: bigint;
  founderTokenVestEnd: bigint;
  projectTreasury: bigint;
  budgetRecipient: Address;
  budgetAmount: bigint;
  budgetMemo: string;
  nextMilestone: number;
  voteOpen: boolean;
  voteEnd: bigint;
  voteId: bigint;
  voteMilestone: number;
  votesFor: bigint;
  votesAgainst: bigint;
  name: string;
  symbol: string;
  contribution: bigint;
  claimable: bigint;
  claimed: boolean;
  hasVoted: boolean;
  passed: [boolean, boolean, boolean];
};

type PairWallet = WalletClient<Transport, typeof baseSepolia, PrivateKeyAccount>;

export function RaiseDetailLegacy({ address, user }: { address: Address; user: SessionUser }) {
  const [data, setData] = useState<RaiseData | null>(null);
  const [walletAddress, setWalletAddress] = useState<Address | null>(null);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [walletBalance, setWalletBalance] = useState<bigint | null>(null);
  const [tx, setTx] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [budgetRecipient, setBudgetRecipient] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [budgetMemo, setBudgetMemo] = useState("");
  const [budgetError, setBudgetError] = useState<string | null>(null);

  const rpcUrl = process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC;
  const publicClient = useMemo(
    () => createPublicClient({ chain: baseSepolia, transport: http(rpcUrl || undefined) }),
    [rpcUrl]
  );

  useEffect(() => {
    try {
      const stored = ensureWallet(user.sub);
      setWalletAddress(getWalletAccount(stored).address);
    } catch {
      setError("The browser wallet could not be loaded. Refresh the page to create it again.");
      setLoading(false);
    }
  }, [user.sub]);

  const load = useCallback(async () => {
    if (!walletAddress) return;
    try {
      const [
        founder,
        treasury,
        projectToken,
        stockToken,
        softCap,
        hardCap,
        deadline,
        totalRaised,
        state,
        pool,
        founderClaimable,
        founderTokensUnlocked,
        founderTokensClaimed,
        founderTokenCliffEnd,
        founderTokenVestEnd,
        projectTreasury,
        budgetRecipient,
        budgetAmount,
        budgetMemo,
        nextMilestone,
        voteOpen,
        voteEnd,
        voteId,
        voteMilestone,
        votesFor,
        votesAgainst,
        contribution,
        claimable,
        claimed
      ] = await Promise.all([
        publicClient.readContract({ address, abi: raiseAbi, functionName: "founder" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "treasury" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "projectToken" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "stockToken" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "softCap" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "hardCap" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "deadline" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "totalRaised" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "state" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "pool" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "founderClaimable" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "founderTokensUnlocked" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "founderTokensClaimed" }).catch(() => BigInt(0)),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "founderTokenCliffEnd" }).catch(() => BigInt(0)),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "founderTokenVestEnd" }).catch(() => BigInt(0)),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "projectTreasury" }).catch(() => BigInt(0)),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "budgetRecipient" }).catch(
          () => "0x0000000000000000000000000000000000000000" as Address
        ),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "budgetAmount" }).catch(() => BigInt(0)),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "budgetMemo" }).catch(() => ""),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "nextMilestone" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "voteOpen" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "voteEnd" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "voteId" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "voteMilestone" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "votesFor" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "votesAgainst" }),
        publicClient.readContract({
          address,
          abi: raiseAbi,
          functionName: "contributions",
          args: [walletAddress]
        }),
        publicClient.readContract({
          address,
          abi: raiseAbi,
          functionName: "getClaimable",
          args: [walletAddress]
        }),
        publicClient.readContract({
          address,
          abi: raiseAbi,
          functionName: "claimed",
          args: [walletAddress]
        })
      ]);

      const [name, symbol] = await Promise.all([
        publicClient.readContract({ address: projectToken, abi: tokenAbi, functionName: "name" }),
        publicClient.readContract({ address: projectToken, abi: tokenAbi, functionName: "symbol" })
      ]);
      const nextBalance = await publicClient.getBalance({ address: walletAddress });

      const [passedOne, passedTwo, passedThree, hasVoted] = await Promise.all([
        publicClient.readContract({
          address,
          abi: raiseAbi,
          functionName: "milestonePassed",
          args: [1]
        }),
        publicClient.readContract({
          address,
          abi: raiseAbi,
          functionName: "milestonePassed",
          args: [2]
        }),
        publicClient.readContract({
          address,
          abi: raiseAbi,
          functionName: "milestonePassed",
          args: [3]
        }),
        publicClient.readContract({
          address,
          abi: raiseAbi,
          functionName: "hasVoted",
          args: [voteId, walletAddress]
        })
      ]);

      setData({
        founder,
        treasury,
        projectToken,
        stockToken,
        softCap,
        hardCap,
        deadline,
        totalRaised,
        state,
        pool,
        founderClaimable,
        founderTokensUnlocked,
        founderTokensClaimed,
        founderTokenCliffEnd,
        founderTokenVestEnd,
        projectTreasury,
        budgetRecipient,
        budgetAmount,
        budgetMemo,
        nextMilestone,
        voteOpen,
        voteEnd,
        voteId,
        voteMilestone,
        votesFor,
        votesAgainst,
        name,
        symbol,
        contribution,
        claimable,
        claimed,
        hasVoted,
        passed: [passedOne, passedTwo, passedThree]
      });
      setWalletBalance(nextBalance);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The raise could not be read.");
    } finally {
      setLoading(false);
    }
  }, [address, publicClient, walletAddress]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!formError) return;
    const node = document.getElementById("commit-error");
    node?.scrollIntoView({ block: "center" });
  }, [formError]);

  useEffect(() => {
    if (!budgetError) return;
    const node = document.getElementById("budget-error");
    node?.scrollIntoView({ block: "center" });
  }, [budgetError]);

  async function run(
    action: (wallet: PairWallet, account: PrivateKeyAccount) => Promise<`0x${string}`>,
    onError?: (message: string) => void
  ) {
    setBusy(true);
    setError(null);
    setTx(null);
    try {
      await assertPairChain(publicClient);
      const stored = ensureWallet(user.sub);
      const account = getWalletAccount(stored);
      const wallet = createWalletClient({
        account,
        chain: baseSepolia,
        transport: http(rpcUrl || undefined)
      });
      const hash = await action(wallet, account);
      setTx(hash);
      await publicClient.waitForTransactionReceipt({ hash });
      await load();
    } catch (err) {
      const message = explainTransactionError(err);
      if (onError) onError(message);
      else setError(message);
    } finally {
      setBusy(false);
    }
  }

  if (loading || !data) {
    return (
      <section className="live-loading-card" aria-live="polite">
        {error ? (
          <>
            <div className="live-error" role="alert">
              {error}
            </div>
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => window.location.reload()}
            >
              Try again
            </button>
          </>
        ) : (
          <>
            <div className="live-loading">Reading the raise...</div>
            <div className="live-skeleton" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
          </>
        )}
      </section>
    );
  }

  const now = Math.floor(Date.now() / 1000);
  const isActive = data.state === 0;
  const isSuccess = data.state === 1;
  const isFailed = data.state === 2;
  const isFounder = data.founder.toLowerCase() === walletAddress?.toLowerCase();
  const hasContribution = data.contribution > BigInt(0);
  const isLegacy = Object.values(LEGACY_RAISES).some(
    (legacyAddress) => legacyAddress.toLowerCase() === address.toLowerCase()
  );
  const canCommit = isActive && !isLegacy && now < Number(data.deadline) && data.totalRaised < data.hardCap;
  const canFinalize = isActive && (now >= Number(data.deadline) || data.totalRaised >= data.hardCap);
  const canClaim = isSuccess && hasContribution && !data.claimed;
  const canRefund = isFailed && hasContribution;
  const canVote =
    isSuccess &&
    data.voteOpen &&
    now < Number(data.voteEnd) &&
    hasContribution &&
    !data.hasVoted;
  const canWithdraw = isFounder && isSuccess && data.founderClaimable > BigInt(0);
  const canClaimFounderTokens =
    isFounder && isSuccess && !isLegacy && data.founderTokensUnlocked > BigInt(0);
  const canOpen = isFounder && isSuccess && !isLegacy && !data.voteOpen && data.nextMilestone <= 3;
  const canFinalizeVote = isSuccess && data.voteOpen && now >= Number(data.voteEnd);

  function commit() {
    if (!data) return;
    setError(null);
    setFormError(null);
    const clean = amount.trim();
    if (!clean) {
      setFormError("Enter an ETH amount first.");
      return;
    }
    let value: bigint;
    try {
      value = parseEther(clean);
    } catch {
      setFormError("Enter a valid ETH amount, for example 0.01.");
      return;
    }
    if (value <= BigInt(0)) {
      setFormError("Enter an ETH amount above zero.");
      return;
    }
    if (walletBalance === null) {
      setFormError("The wallet balance is still loading. Try again in a moment.");
      return;
    }
    if (walletBalance === BigInt(0)) {
      setFormError("This wallet has 0 testnet ETH. Add testnet ETH to the wallet first, then back the build.");
      return;
    }
    if (value >= walletBalance) {
      setFormError(
        `This wallet has ${formatEther(walletBalance)} ETH. Enter a smaller amount and leave a little ETH for gas.`
      );
      return;
    }
    const remaining = data.hardCap - data.totalRaised;
    if (value > remaining) {
      setFormError(`This raise has ${formatEther(remaining)} ETH left. Enter a smaller amount.`);
      return;
    }
    void run(
      (wallet) =>
        wallet.writeContract({
          address,
          abi: raiseAbi,
          functionName: "commit",
          value
        }),
      setFormError
    );
  }

  function openBudgetVote() {
    if (!data) return;
    setBudgetError(null);
    const clean = budgetAmount.trim();
    let value = BigInt(0);
    if (clean) {
      try {
        value = parseEther(clean);
      } catch {
        setBudgetError("Enter a valid budget amount, for example 0.02.");
        return;
      }
    }
    if (value < BigInt(0)) {
      setBudgetError("The budget cannot be negative.");
      return;
    }
    if (value > data.projectTreasury) {
      setBudgetError(
        `The project treasury has ${formatEther(data.projectTreasury)} ETH. Enter a smaller budget or zero.`
      );
      return;
    }
    const recipient = budgetRecipient.trim();
    if (value > BigInt(0) && !isAddress(recipient)) {
      setBudgetError("Enter the vendor or project wallet that should receive the budget.");
      return;
    }
    if (value > BigInt(0) && recipient.toLowerCase() === data.founder.toLowerCase()) {
      setBudgetError("The budget cannot be paid to the founder wallet. Use a vendor or project wallet.");
      return;
    }
    if (budgetMemo.trim().length > 180) {
      setBudgetError("Keep the budget memo at 180 characters or fewer.");
      return;
    }
    void run(
      (wallet) =>
        wallet.writeContract({
          address,
          abi: raiseAbi,
          functionName: "openMilestoneVote",
          args: [value > BigInt(0) ? (recipient as Address) : "0x0000000000000000000000000000000000000000", value, budgetMemo.trim()]
        }),
      setBudgetError
    );
  }

  return (
    <>
      <div className="live-head">
        <div className="eyebrow">Live raise / Base Sepolia</div>
        <h1>{data.name}.</h1>
        <p className="lead">
          {data.symbol} paired with NVDAc test stock. The founder is {data.founder.slice(0, 6)}...{data.founder.slice(-4)}.
        </p>
        <div className="live-head-actions">
          <span className="pill">
            <span className="dot blue" />
            {raiseStateLabel(data.state)}
          </span>
          <Link className="link-btn" href={`/token/${data.projectToken}`}>
            Token <span aria-hidden="true">→</span>
          </Link>
          <a className="link-btn" href={explorerAddress(address)} target="_blank" rel="noreferrer">
            Basescan <span aria-hidden="true">→</span>
          </a>
          <button className="link-btn" type="button" onClick={() => void load()}>
            Refresh
          </button>
        </div>
      </div>

      {isLegacy && (
        <div className="live-legacy" role="status">
          <b>Legacy raise.</b> New commitments are closed on this page.{" "}
          <Link href="/builds">Open the live builds</Link> to see the current raise.
        </div>
      )}

      {error && (
        <div className="live-error" role="alert">
          {error}
        </div>
      )}
      {tx && (
        <div className="live-tx">
          Commit confirmed on Base Sepolia.{" "}
          <a href={explorerTx(tx)} target="_blank" rel="noreferrer">
            View on Basescan <span aria-hidden="true">→</span>
          </a>
        </div>
      )}

      <div className="live-stats">
        <div>
          <b>{formatEther(data.totalRaised)} ETH</b>
          <span>Raised of {formatEther(data.hardCap)} ETH</span>
        </div>
        <div>
          <b>{formatEther(data.softCap)} ETH</b>
          <span>Minimum raise</span>
        </div>
        <div>
          <b>{new Date(Number(data.deadline) * 1000).toLocaleDateString()}</b>
          <span>Deadline</span>
        </div>
        <div>
          <b>{data.nextMilestone > 3 ? "Done" : `Milestone ${data.nextMilestone}`}</b>
          <span>{data.voteOpen ? "Vote open" : "Next gate"}</span>
        </div>
      </div>

      <div className="live-grid">
        <section className="live-card">
          <div className="label">Commit</div>
          <h2>
            {isLegacy
              ? "This raise is a record."
              : canCommit
                ? "Back the build."
                : isActive
                  ? "The raise is closed."
                  : "Commit closed."}
          </h2>
          {isLegacy ? (
            <>
              <p className="fine">This page is kept for history. New commitments are closed.</p>
              <Link className="btn btn-primary" href="/builds">
                Open the live build
              </Link>
            </>
          ) : canCommit ? (
            <>
              <p className="fine">Send testnet ETH to the raise. The wallet signs the transaction.</p>
              <div className="live-currency" role="note">
                <b>ETH only</b>
                <span>USDC is the NearHr payroll payout rail, not the raise currency.</span>
              </div>
              <div className="live-form">
                <label className="form-field">
                  <span>Amount (ETH)</span>
                  <input
                    className={`live-input${formError ? " is-invalid" : ""}`}
                    value={amount}
                    type="number"
                    step="any"
                    min="0"
                    onChange={(event) => {
                      setAmount(event.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="0.005"
                    inputMode="decimal"
                    aria-invalid={Boolean(formError)}
                    aria-describedby={formError ? "commit-error" : undefined}
                  />
                </label>
                <div className="live-note">
                  Wallet balance: {walletBalance !== null ? `${formatEther(walletBalance)} ETH` : "reading"}. The
                  amount must leave testnet ETH for gas.
                </div>
                {formError && (
                  <div id="commit-error" className="form-error" role="alert" aria-live="assertive">
                    {formError}
                  </div>
                )}
                {walletBalance === BigInt(0) && (
                  <a className="link-btn" href={FAUCET_URL} target="_blank" rel="noreferrer">
                    Get testnet ETH at the {FAUCET_LABEL}
                  </a>
                )}
                <button className="btn btn-primary" type="button" disabled={busy} onClick={commit}>
                  {busy ? "Signing..." : "Commit ETH"}
                </button>
              </div>
            </>
          ) : canFinalize ? (
            <>
              <p className="fine">The window is closed. Finalize the raise to open the pool and move to milestone votes.</p>
              <button
                className="btn btn-primary"
                type="button"
                disabled={busy}
                onClick={() =>
                  void run((wallet) =>
                    wallet.writeContract({ address, abi: raiseAbi, functionName: "finalize" })
                  )
                }
              >
                {busy ? "Finalizing..." : "Finalize the raise"}
              </button>
            </>
          ) : (
            <p className="fine">
              {isSuccess ? "The raise succeeded. The pool is open." : "The raise did not reach the minimum."}
            </p>
          )}
        </section>

        <section className="live-card">
          <div className="label">Your position</div>
          <h2>{hasContribution ? "In the room." : "Not a backer yet."}</h2>
          <div className="live-meta">
            <div>
              <span>Contribution</span>
              <b>{formatEther(data.contribution)} ETH</b>
            </div>
            <div>
              <span>Claimable</span>
              <b>{formatEther(data.claimable)} {data.symbol}</b>
            </div>
          </div>
          <div className="live-actions">
            {canClaim && (
              <button
                className="btn btn-primary"
                type="button"
                disabled={busy}
                onClick={() =>
                  void run((wallet) =>
                    wallet.writeContract({ address, abi: raiseAbi, functionName: "claimTokens" })
                  )
                }
              >
                Claim tokens
              </button>
            )}
            {canRefund && (
              <button
                className="btn btn-primary"
                type="button"
                disabled={busy}
                onClick={() =>
                  void run((wallet) =>
                    wallet.writeContract({ address, abi: raiseAbi, functionName: "refund" })
                  )
                }
              >
                Refund
              </button>
            )}
            {data.claimed && <span className="live-note">Tokens claimed.</span>}
          </div>
        </section>
      </div>

      <div className="live-grid mt4">
        <section className="live-card">
          <div className="label">Milestones</div>
          <h2>The gates.</h2>
          <div className="live-milestones">
            {[1, 2, 3].map((milestone) => (
              <div key={milestone} className={`live-milestone${data.passed[milestone - 1] ? " passed" : ""}`}>
                <span>{String(milestone).padStart(2, "0")}</span>
                <div>
                  <b>Milestone {milestone}</b>
                  <small>
                    {data.passed[milestone - 1]
                      ? "Released"
                      : data.voteMilestone === milestone && data.voteOpen
                        ? "Voting now"
                        : "Locked"}
                  </small>
                </div>
              </div>
            ))}
          </div>
          {data.voteOpen && (
            <div className="live-budget-note">
              <b>Budget on the table</b>
              <span>
                {data.budgetAmount > BigInt(0)
                  ? `${formatEther(data.budgetAmount)} ETH to ${data.budgetRecipient.slice(0, 6)}...${data.budgetRecipient.slice(-4)}`
                  : "No project treasury spend attached to this vote"}
              </span>
              {data.budgetMemo && <small>{data.budgetMemo}</small>}
            </div>
          )}
          {canVote && (
            <div className="live-vote">
              <div className="live-note">
                Vote on milestone {data.voteMilestone}. For {formatEther(data.votesFor)} / Against{" "}
                {formatEther(data.votesAgainst)}.
              </div>
              <div className="live-actions">
                <button
                  className="btn btn-primary"
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run((wallet) =>
                      wallet.writeContract({ address, abi: raiseAbi, functionName: "vote", args: [true] })
                    )
                  }
                >
                  Vote yes
                </button>
                <button
                  className="btn btn-ghost"
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run((wallet) =>
                      wallet.writeContract({ address, abi: raiseAbi, functionName: "vote", args: [false] })
                    )
                  }
                >
                  Vote no
                </button>
              </div>
            </div>
          )}
          {canFinalizeVote && (
            <button
              className="btn btn-ghost"
              type="button"
              disabled={busy}
              onClick={() =>
                void run((wallet) =>
                  wallet.writeContract({ address, abi: raiseAbi, functionName: "finalizeMilestone" })
                )
              }
            >
              Finalize the milestone vote
            </button>
          )}
          {data.voteOpen && !canVote && (
            <p className="live-note">
              The vote is open. {data.hasVoted ? "You have voted." : "Only backers can vote."}
            </p>
          )}
        </section>

        <section className="live-card">
          <div className="label">Founder</div>
          <h2>{isFounder ? "Your raise." : "The founder side."}</h2>
          <div className="live-meta">
            <div>
              <span>Founder wallet</span>
              <b title={data.founder}>
                {data.founder.slice(0, 6)}...{data.founder.slice(-4)}
              </b>
            </div>
            <div>
              <span>Connected wallet</span>
              <b title={walletAddress ?? undefined}>
                {walletAddress ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : "Not connected"}
              </b>
            </div>
            <div>
              <span>Claimable now</span>
              <b>{formatEther(data.founderClaimable)} ETH</b>
            </div>
            <div>
              <span>Claimable founder tokens</span>
              <b>{formatEther(data.founderTokensUnlocked)} {data.symbol}</b>
            </div>
            <div>
              <span>Founder tokens claimed</span>
              <b>{formatEther(data.founderTokensClaimed)} {data.symbol}</b>
            </div>
            <div>
              <span>Project treasury</span>
              <b>{formatEther(data.projectTreasury)} ETH</b>
            </div>
          </div>
          <p className="live-note">
            Founder cash is capped at 30 percent of the raise. The rest stays in the project treasury and needs a
            milestone budget vote.
          </p>
          {!isFounder && walletAddress && (
            <p className="live-note">
              This raise was created by the founder wallet above. The connected wallet is different, so founder controls
              stay hidden. A founder is fixed when the raise is created. To use the connected wallet as a founder, create
              a new raise from it.
            </p>
          )}
          {isSuccess && data.founderTokenCliffEnd > BigInt(0) && (
            <p className="live-note">
              Founder tokens have a 12 month cliff, then a 36 month linear release. Milestone votes release cash and
              project budgets; they do not release founder tokens early.
            </p>
          )}
          <div className="live-actions">
            {canWithdraw && (
              <button
                className="btn btn-primary"
                type="button"
                disabled={busy}
                onClick={() =>
                  void run((wallet) =>
                    wallet.writeContract({ address, abi: raiseAbi, functionName: "withdrawFounder" })
                  )
                }
              >
                Withdraw the tranche
              </button>
            )}
            {canClaimFounderTokens && (
              <button
                className="btn btn-primary"
                type="button"
                disabled={busy}
                onClick={() =>
                  void run((wallet) =>
                    wallet.writeContract({ address, abi: raiseAbi, functionName: "claimFounderTokens" })
                  )
                }
              >
                Claim founder tokens
              </button>
            )}
            {canOpen && (
              <div className="live-budget">
                <div className="live-budget-head">
                  <b>Milestone {data.nextMilestone} budget</b>
                  <span>Project treasury: {formatEther(data.projectTreasury)} ETH</span>
                </div>
                <label className="form-field">
                  <span>Vendor or project wallet</span>
                  <input
                    className={`live-input${budgetError ? " is-invalid" : ""}`}
                    value={budgetRecipient}
                    onChange={(event) => {
                      setBudgetRecipient(event.target.value);
                      if (budgetError) setBudgetError(null);
                    }}
                    placeholder="0x..."
                    spellCheck={false}
                  />
                </label>
                <label className="form-field">
                  <span>Budget (ETH)</span>
                  <input
                    className="live-input"
                    value={budgetAmount}
                    onChange={(event) => {
                      setBudgetAmount(event.target.value);
                      if (budgetError) setBudgetError(null);
                    }}
                    placeholder="0.05"
                    inputMode="decimal"
                  />
                </label>
                <label className="form-field">
                  <span>Memo</span>
                  <input
                    className="live-input"
                    value={budgetMemo}
                    onChange={(event) => {
                      setBudgetMemo(event.target.value);
                      if (budgetError) setBudgetError(null);
                    }}
                    placeholder="Audit, payroll, infrastructure"
                    maxLength={180}
                  />
                </label>
                {budgetError && (
                  <div id="budget-error" className="form-error" role="alert" aria-live="assertive">
                    {budgetError}
                  </div>
                )}
                <button className="btn btn-primary" type="button" disabled={busy} onClick={openBudgetVote}>
                  {busy ? "Opening..." : `Open milestone ${data.nextMilestone} vote`}
                </button>
                <p className="live-note">
                  Leave the budget at zero to vote on the milestone alone. A budget can only be paid to a vendor or
                  project wallet, never to the founder wallet.
                </p>
              </div>
            )}
          </div>
          {!isFounder && <p className="live-note">Only the founder wallet can withdraw and open votes.</p>}
        </section>
      </div>

      <div className="live-grid mt4">
        <section className="live-card">
          <div className="label">Contracts</div>
          <h2>The pair.</h2>
          <div className="live-contracts">
            <div>
              <span>Project token</span>
              <a href={explorerAddress(data.projectToken)} target="_blank" rel="noreferrer">
                {data.projectToken.slice(0, 10)}...{data.projectToken.slice(-6)}
              </a>
            </div>
            <div>
              <span>Stock token</span>
              <a href={explorerAddress(data.stockToken)} target="_blank" rel="noreferrer">
                {data.stockToken.slice(0, 10)}...{data.stockToken.slice(-6)}
              </a>
            </div>
            <div>
              <span>Pool</span>
              {data.pool === "0x0000000000000000000000000000000000000000" ? (
                <b className="live-note">Opens at finalize</b>
              ) : (
                <a href={explorerAddress(data.pool)} target="_blank" rel="noreferrer">
                  {data.pool.slice(0, 10)}...{data.pool.slice(-6)}
                </a>
              )}
            </div>
            <div>
              <span>Treasury</span>
              <a href={explorerAddress(data.treasury)} target="_blank" rel="noreferrer">
                {data.treasury.slice(0, 10)}...{data.treasury.slice(-6)}
              </a>
            </div>
          </div>
          <p className="live-note">
            The stock is a test token on Base Sepolia. It is not real NVDA equity. The project token is not a security
            offering.
          </p>
        </section>

        <section className="live-card">
          <div className="label">Room</div>
          <h2>The same room.</h2>
          <p className="fine">
            Every backer gets a seat. The founder posts the evidence. The milestone vote decides the next tranche.
          </p>
          <div className="live-actions">
            <Link className="btn btn-ghost" href={`/room?token=${data.projectToken}`}>
              Open the room
            </Link>
            <Link className="btn btn-ghost" href={explorerAddress(address)} target="_blank" rel="noreferrer">
              Read the contract
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
