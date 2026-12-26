"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  createPublicClient,
  createWalletClient,
  formatEther,
  formatUnits,
  http,
  isAddress,
  parseUnits,
  type Address,
  type Transport,
  type WalletClient
} from "viem";
import { baseSepolia } from "viem/chains";
import type { PrivateKeyAccount } from "viem/accounts";
import type { SessionUser } from "@/lib/auth";
import {
  erc20Abi,
  explorerAddress,
  explorerTx,
  raiseAbi,
  raiseStateLabel,
  tokenAbi
} from "@/lib/contracts";
import { ensureWallet, getWalletAccount } from "@/lib/wallet";
import { assertPairChain } from "@/lib/chain-guard";
import { FAUCET_LABEL, FAUCET_URL, USDC_FAUCET_LABEL, USDC_FAUCET_URL } from "@/lib/faucet";
import { explainTransactionError } from "@/lib/tx-errors";

type RaiseData = {
  founder: Address;
  treasury: Address;
  usdc: Address;
  yieldVault: Address;
  projectToken: Address;
  softCap: bigint;
  hardCap: bigint;
  deadline: bigint;
  totalRaised: bigint;
  totalCommitted: bigint;
  state: number;
  pool: Address;
  stockToken: Address;
  stockPool: Address;
  stockLpLocker: Address;
  stockLiquidity: bigint;
  stockName: string;
  stockSymbol: string;
  oversubscribed: boolean;
  refundLiability: bigint;
  founderTokensUnlocked: bigint;
  founderTokensClaimed: bigint;
  founderTokenCliffEnd: bigint;
  founderTokenVestEnd: bigint;
  projectTreasury: bigint;
  treasuryAssets: bigint;
  nextTranche: bigint;
  nextMilestone: number;
  voteOpen: boolean;
  voteEnd: bigint;
  voteId: bigint;
  voteMilestone: number;
  votesFor: bigint;
  votesAgainst: bigint;
  consecutiveRejections: bigint;
  milestoneDeadline: bigint;
  quorumBps: number;
  votePeriod: bigint;
  milestoneInterval: bigint;
  deadmanReason: number;
  canTriggerDeadman: boolean;
  ipFallbackHash: string;
  demoRecordingURI: string;
  commitHash: string;
  liveURL: string;
  invoiceManifestURI: string;
  name: string;
  symbol: string;
  usdcSymbol: string;
  contribution: bigint;
  acceptedContribution: bigint;
  claimable: bigint;
  refundDue: bigint;
  claimed: boolean;
  eligible: bigint;
  votingWeight: bigint;
  twab: bigint;
  hasVoted: boolean;
  passed: [boolean, boolean, boolean, boolean];
};

type PairWallet = WalletClient<Transport, typeof baseSepolia, PrivateKeyAccount>;

function usdc(value: bigint) {
  const n = Number(formatUnits(value, 6));
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function tokens(value: bigint) {
  const n = Number(formatUnits(value, 18));
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function short(address: string) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function RaiseDetailV2({ address, user }: { address: Address; user: SessionUser }) {
  const [data, setData] = useState<RaiseData | null>(null);
  const [walletAddress, setWalletAddress] = useState<Address | null>(null);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [walletEth, setWalletEth] = useState<bigint | null>(null);
  const [walletUsdc, setWalletUsdc] = useState<bigint | null>(null);
  const [tx, setTx] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [demoRecordingURI, setDemoRecordingURI] = useState("");
  const [commitHash, setCommitHash] = useState("");
  const [liveURL, setLiveURL] = useState("");
  const [invoiceManifestURI, setInvoiceManifestURI] = useState("");
  const [evidenceError, setEvidenceError] = useState<string | null>(null);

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
      const zero = "0x0000000000000000000000000000000000000000" as Address;
      const [
        founder,
        treasury,
        usdcAddress,
        yieldVault,
        projectToken,
        softCap,
        hardCap,
        deadline,
        totalRaised,
        totalCommitted,
        state,
        pool,
        oversubscribed,
        refundLiability,
        founderTokensUnlocked,
        founderTokensClaimed,
        founderTokenCliffEnd,
        founderTokenVestEnd,
        projectTreasury,
        treasuryAssets,
        nextTranche,
        nextMilestone,
        voteOpen,
        voteEnd,
        voteId,
        voteMilestone,
        votesFor,
        votesAgainst,
        consecutiveRejections,
        milestoneDeadline,
        quorumBps,
        votePeriod,
        milestoneInterval,
        deadmanReason,
        canTriggerDeadman,
        ipFallbackHash,
        demo,
        commit,
        live,
        invoice,
        contribution,
        acceptedContribution,
        claimable,
        refundDue,
        claimed,
        eligible,
        votingWeight,
        twab
      ] = await Promise.all([
        publicClient.readContract({ address, abi: raiseAbi, functionName: "founder" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "treasury" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "usdc" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "yieldVault" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "projectToken" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "softCap" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "hardCap" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "deadline" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "totalRaised" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "totalCommitted" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "state" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "pool" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "oversubscribed" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "refundLiability" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "founderTokensUnlocked" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "founderTokensClaimed" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "founderTokenCliffEnd" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "founderTokenVestEnd" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "projectTreasury" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "treasuryAssets" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "nextTranche" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "nextMilestone" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "voteOpen" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "voteEnd" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "voteId" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "voteMilestone" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "votesFor" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "votesAgainst" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "consecutiveRejections" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "milestoneDeadline" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "quorumBps" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "votePeriod" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "milestoneInterval" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "deadmanReason" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "canTriggerDeadman" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "ipFallbackHash" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "demoRecordingURI" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "commitHash" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "liveURL" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "invoiceManifestURI" }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "contributions", args: [walletAddress] }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "acceptedContribution", args: [walletAddress] }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "getClaimable", args: [walletAddress] }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "refundDue", args: [walletAddress] }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "claimed", args: [walletAddress] }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "eligibleTokens", args: [walletAddress] }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "votingWeight", args: [walletAddress] }),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "twab30d", args: [walletAddress] })
      ]);

      const [stockToken, stockPool, stockLpLocker, stockLiquidity] = await Promise.all([
        publicClient.readContract({ address, abi: raiseAbi, functionName: "stockToken" }).catch(() => zero),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "stockPool" }).catch(() => zero),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "stockLpLocker" }).catch(() => zero),
        publicClient.readContract({ address, abi: raiseAbi, functionName: "stockLiquidity" }).catch(() => BigInt(0))
      ]);
      const [stockName, stockSymbol] =
        stockToken === zero
          ? ["Test stock", "STOCK"]
          : await Promise.all([
              publicClient
                .readContract({ address: stockToken as Address, abi: erc20Abi, functionName: "name" })
                .catch(() => "Test stock"),
              publicClient
                .readContract({ address: stockToken as Address, abi: erc20Abi, functionName: "symbol" })
                .catch(() => "STOCK")
            ]);

      const [name, symbol, usdcSymbol] = await Promise.all([
        publicClient.readContract({ address: projectToken, abi: tokenAbi, functionName: "name" }),
        publicClient.readContract({ address: projectToken, abi: tokenAbi, functionName: "symbol" }),
        publicClient.readContract({ address: usdcAddress, abi: erc20Abi, functionName: "symbol" }).catch(() => "USDC")
      ]);

      const [ethBalance, usdcBalance, passedOne, passedTwo, passedThree, passedFour, hasVoted] =
        await Promise.all([
          publicClient.getBalance({ address: walletAddress }),
          publicClient
            .readContract({
              address: usdcAddress,
              abi: erc20Abi,
              functionName: "balanceOf",
              args: [walletAddress]
            })
            .catch(() => BigInt(0)),
          publicClient.readContract({ address, abi: raiseAbi, functionName: "milestonePassed", args: [1] }),
          publicClient.readContract({ address, abi: raiseAbi, functionName: "milestonePassed", args: [2] }),
          publicClient.readContract({ address, abi: raiseAbi, functionName: "milestonePassed", args: [3] }),
          publicClient.readContract({ address, abi: raiseAbi, functionName: "milestonePassed", args: [4] }),
          publicClient.readContract({ address, abi: raiseAbi, functionName: "hasVoted", args: [voteId, walletAddress] })
        ]);

      setData({
        founder,
        treasury,
        usdc: usdcAddress,
        yieldVault: yieldVault === zero ? zero : yieldVault,
        projectToken,
        softCap,
        hardCap,
        deadline,
        totalRaised,
        totalCommitted,
        state: Number(state),
        pool,
        stockToken,
        stockPool,
        stockLpLocker,
        stockLiquidity,
        stockName,
        stockSymbol,
        oversubscribed,
        refundLiability,
        founderTokensUnlocked,
        founderTokensClaimed,
        founderTokenCliffEnd,
        founderTokenVestEnd,
        projectTreasury,
        treasuryAssets,
        nextTranche,
        nextMilestone: Number(nextMilestone),
        voteOpen,
        voteEnd,
        voteId,
        voteMilestone: Number(voteMilestone),
        votesFor,
        votesAgainst,
        consecutiveRejections,
        milestoneDeadline,
        quorumBps: Number(quorumBps),
        votePeriod,
        milestoneInterval,
        deadmanReason: Number(deadmanReason),
        canTriggerDeadman,
        ipFallbackHash,
        demoRecordingURI: demo,
        commitHash: commit,
        liveURL: live,
        invoiceManifestURI: invoice,
        name,
        symbol,
        usdcSymbol,
        contribution,
        acceptedContribution,
        claimable,
        refundDue,
        claimed,
        eligible,
        votingWeight,
        twab,
        hasVoted,
        passed: [passedOne, passedTwo, passedThree, passedFour]
      });
      setWalletEth(ethBalance);
      setWalletUsdc(usdcBalance);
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
    document.getElementById("commit-error")?.scrollIntoView({ block: "center" });
  }, [formError]);

  useEffect(() => {
    if (!evidenceError) return;
    document.getElementById("evidence-error")?.scrollIntoView({ block: "center" });
  }, [evidenceError]);

  async function walletClient(): Promise<{ wallet: PairWallet; account: PrivateKeyAccount }> {
    await assertPairChain(publicClient);
    const stored = ensureWallet(user.sub);
    const account = getWalletAccount(stored);
    const wallet = createWalletClient({
      account,
      chain: baseSepolia,
      transport: http(rpcUrl || undefined)
    });
    return { wallet, account };
  }

  async function run(
    action: (wallet: PairWallet, account: PrivateKeyAccount) => Promise<`0x${string}`>,
    onError?: (message: string) => void
  ) {
    setBusy(true);
    setError(null);
    setTx(null);
    try {
      const { wallet, account } = await walletClient();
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

  async function commit() {
    if (!data) return;
    setError(null);
    setFormError(null);
    setTx(null);
    const clean = amount.trim();
    if (!clean) {
      setFormError("Enter a USDC amount first.");
      return;
    }
    let value: bigint;
    try {
      value = parseUnits(clean, 6);
    } catch {
      setFormError("Enter a valid USDC amount with up to 6 decimals.");
      return;
    }
    if (value <= BigInt(0)) {
      setFormError("Enter a USDC amount above zero.");
      return;
    }
    if (walletUsdc !== null && value > walletUsdc) {
      setFormError(`This wallet has ${usdc(walletUsdc)} ${data.usdcSymbol}. Enter a smaller amount.`);
      return;
    }
    if (walletEth !== null && walletEth === BigInt(0)) {
      setFormError("This wallet has no Base Sepolia ETH for gas. Add testnet ETH first.");
      return;
    }
    setBusy(true);
    try {
      const { wallet, account } = await walletClient();
      const allowance = await publicClient.readContract({
        address: data.usdc,
        abi: erc20Abi,
        functionName: "allowance",
        args: [account.address, address]
      });
      if (allowance < value) {
        const approval = await wallet.writeContract({
          address: data.usdc,
          abi: erc20Abi,
          functionName: "approve",
          args: [address, value]
        });
        await publicClient.waitForTransactionReceipt({ hash: approval });
      }
      const hash = await wallet.writeContract({
        address,
        abi: raiseAbi,
        functionName: "commit",
        args: [value]
      });
      setTx(hash);
      await publicClient.waitForTransactionReceipt({ hash });
      setAmount("");
      await load();
    } catch (err) {
      setFormError(explainTransactionError(err));
    } finally {
      setBusy(false);
    }
  }

  function openMilestoneVote() {
    if (!data) return;
    setEvidenceError(null);
    const fields = [demoRecordingURI, commitHash, liveURL, invoiceManifestURI].map((value) => value.trim());
    if (fields.some((value) => value.length === 0)) {
      setEvidenceError("All four evidence fields are required before a milestone vote can open.");
      return;
    }
    if (fields.some((value) => value.length > 512)) {
      setEvidenceError("Keep every evidence field at 512 characters or fewer.");
      return;
    }
    void run(
      (wallet) =>
        wallet.writeContract({
          address,
          abi: raiseAbi,
          functionName: "openMilestoneVote",
          args: [fields[0], fields[1], fields[2], fields[3]]
        }),
      setEvidenceError
    );
  }

  if (loading || !data) {
    return (
      <section className="live-loading-card" aria-live="polite">
        {error ? (
          <>
            <div className="live-error" role="alert">
              {error}
            </div>
            <button className="btn btn-primary" type="button" onClick={() => window.location.reload()}>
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
  const zero = "0x0000000000000000000000000000000000000000";
  const isActive = data.state === 0;
  const isSuccess = data.state === 1;
  const isFailed = data.state === 2;
  const isLiquidated = data.state === 3;
  const isFounder = data.founder.toLowerCase() === walletAddress?.toLowerCase();
  const hasContribution = data.contribution > BigInt(0);
  const canCommit = isActive && now < Number(data.deadline);
  const canFinalize = isActive && (now >= Number(data.deadline) || data.totalCommitted >= data.hardCap);
  const canClaim = (isSuccess || isLiquidated) && data.claimable > BigInt(0) && !data.claimed;
  const canRefund = data.refundDue > BigInt(0);
  const canVote =
    isSuccess && data.voteOpen && now < Number(data.voteEnd) && data.votingWeight > BigInt(0) && !data.hasVoted;
  const canClaimFounderTokens = isFounder && (isSuccess || isLiquidated) && data.founderTokensUnlocked > BigInt(0);
  const canOpenEvidence =
    isFounder &&
    isSuccess &&
    !data.voteOpen &&
    data.nextMilestone <= 4 &&
    data.consecutiveRejections < BigInt(2) &&
    now <= Number(data.milestoneDeadline) + 30 * 86_400;
  const canFinalizeVote = isSuccess && data.voteOpen && now >= Number(data.voteEnd);
  const canTrigger = isSuccess && data.canTriggerDeadman;
  const canRagequit = isLiquidated && data.eligible > BigInt(0);
  const quorum = (data.totalRaised * BigInt(data.quorumBps)) / BigInt(10_000);
  const participated = data.votesFor + data.votesAgainst;
  const quorumPct = quorum > BigInt(0) ? Math.min(100, Number((participated * BigInt(10_000)) / quorum) / 100) : 0;
  const deadmanDate = new Date((Number(data.milestoneDeadline) + 30 * 86_400) * 1000).toLocaleDateString();
  const stateLabel = raiseStateLabel(data.state);

  const currentEvidence = [
    ["Live demo recording", data.demoRecordingURI],
    ["Commit hash", data.commitHash],
    ["Live URL", data.liveURL],
    ["Invoice manifest", data.invoiceManifestURI]
  ].filter(([, value]) => Boolean(value));

  return (
    <>
      <div className="live-head">
        <div className="eyebrow">Live raise / Base Sepolia / V2</div>
        <h1>{data.name}.</h1>
        <p className="lead">
          {data.symbol} paired with {data.usdcSymbol}
          {data.stockToken !== zero ? ` and ${data.stockSymbol}` : ""}. Founder {short(data.founder)}. Fixed supply, zero
          upfront founder cash, proof gated tranches.
        </p>
        <div className="live-head-actions">
          <span className="pill">
            <span className="dot blue" />
            {stateLabel}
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

      {data.oversubscribed && (
        <div className="live-legacy" role="status">
          <b>Oversubscribed.</b> Commitments above the hard cap are settled pro rata. Excess USDC is refundable from this
          contract. Refund pool: {usdc(data.refundLiability)} {data.usdcSymbol}.
        </div>
      )}

      {isLiquidated && (
        <div className="live-legacy" role="alert">
          <b>Liquidation is open.</b> Milestone payouts are frozen permanently. Eligible holders can burn their tokens
          for a pro rata share of the remaining treasury.
        </div>
      )}

      {error && (
        <div className="live-error" role="alert">
          {error}
        </div>
      )}
      {tx && (
        <div className="live-tx">
          Transaction confirmed on Base Sepolia.{" "}
          <a href={explorerTx(tx)} target="_blank" rel="noreferrer">
            View on Basescan <span aria-hidden="true">→</span>
          </a>
        </div>
      )}

      <div className="live-stats">
        <div>
          <b>
            {usdc(data.totalRaised)} {data.usdcSymbol}
          </b>
          <span>Accepted of {usdc(data.hardCap)} {data.usdcSymbol} hard cap</span>
        </div>
        <div>
          <b>
            {usdc(data.softCap)} {data.usdcSymbol}
          </b>
          <span>Minimum raise</span>
        </div>
        <div>
          <b>{new Date(Number(data.deadline) * 1000).toLocaleDateString()}</b>
          <span>Raise deadline</span>
        </div>
        <div>
          <b>{isLiquidated ? "Liquidated" : data.nextMilestone > 4 ? "Complete" : `Milestone ${data.nextMilestone}`}</b>
          <span>{data.voteOpen ? "Vote open" : isSuccess ? "Proof gated" : stateLabel}</span>
        </div>
      </div>

      <div className="live-grid">
        <section className="live-card">
          <div className="label">Commit</div>
          <h2>
            {isActive
              ? canCommit
                ? "Back the build."
                : "The raise is closed."
              : isFailed
                ? "The raise missed the minimum."
                : isLiquidated
                  ? "Treasury is in liquidation."
                  : "The raise succeeded."}
          </h2>
          {isActive && canCommit ? (
            <>
              <p className="fine">
                Send {data.usdcSymbol} to the raise. The wallet approves the transfer and then signs the commitment.
              </p>
              <div className="live-currency" role="note">
                <b>{data.usdcSymbol} only</b>
                <span>
                  Zero upfront founder cash. All four milestone tranches need founder evidence and a token holder vote.
                </span>
              </div>
              <div className="live-form">
                <label className="form-field">
                  <span>Amount ({data.usdcSymbol})</span>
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
                    placeholder="250"
                    inputMode="decimal"
                    aria-invalid={Boolean(formError)}
                    aria-describedby={formError ? "commit-error" : undefined}
                  />
                </label>
                <div className="live-note">
                  Wallet balance: {walletUsdc !== null ? `${usdc(walletUsdc)} ${data.usdcSymbol}` : "reading"}. Gas:{" "}
                  {walletEth !== null ? `${formatEther(walletEth)} ETH` : "reading"}.
                </div>
                {formError && (
                  <div id="commit-error" className="form-error" role="alert" aria-live="assertive">
                    {formError}
                  </div>
                )}
                {walletEth !== null && walletEth === BigInt(0) && (
                  <a className="link-btn" href={FAUCET_URL} target="_blank" rel="noreferrer">
                    Get testnet ETH at the {FAUCET_LABEL}
                  </a>
                )}
                <a className="link-btn" href={USDC_FAUCET_URL} target="_blank" rel="noreferrer">
                  Get test USDC at the {USDC_FAUCET_LABEL} (choose Base Sepolia)
                </a>
                <button className="btn btn-primary" type="button" disabled={busy} onClick={() => void commit()}>
                  {busy ? "Signing..." : `Commit ${data.usdcSymbol}`}
                </button>
                <p className="live-note">
                  Commitments above the hard cap can be refunded pro rata after finalize. There is no founder upfront
                  withdrawal to front run the milestone gates.
                </p>
              </div>
            </>
          ) : canFinalize ? (
            <>
              <p className="fine">
                The raise is ready to finalize. Finalize opens the USDC pool and the stock pool, locks both liquidity
                positions, and arms milestone one.
              </p>
              <button
                className="btn btn-primary"
                type="button"
                disabled={busy}
                onClick={() =>
                  void run((wallet) => wallet.writeContract({ address, abi: raiseAbi, functionName: "finalize" }))
                }
              >
                {busy ? "Finalizing..." : "Finalize the raise"}
              </button>
            </>
          ) : (
            <p className="fine">
              {isSuccess
                ? "The raise succeeded. Token claims and milestone voting are open."
                : isLiquidated
                  ? "Future milestone payouts are frozen. Use the ragequit action below."
                  : isFailed
                    ? "Contributors can claim a full refund below."
                    : "The raise is waiting for its deadline."}
            </p>
          )}
        </section>

        <section className="live-card">
          <div className="label">Your position</div>
          <h2>{hasContribution ? "In the room." : "Not a backer yet."}</h2>
          <div className="live-meta">
            <div>
              <span>Committed</span>
              <b>
                {usdc(data.contribution)} {data.usdcSymbol}
              </b>
            </div>
            <div>
              <span>Accepted after pro rata</span>
              <b>
                {usdc(data.acceptedContribution)} {data.usdcSymbol}
              </b>
            </div>
            <div>
              <span>Claimable tokens</span>
              <b>
                {tokens(data.claimable)} {data.symbol}
              </b>
            </div>
            <div>
              <span>Refund due</span>
              <b>
                {usdc(data.refundDue)} {data.usdcSymbol}
              </b>
            </div>
            <div>
              <span>Effective voting weight</span>
              <b>
                {usdc(data.votingWeight)} {data.usdcSymbol}
              </b>
            </div>
            <div>
              <span>30 day TWAB</span>
              <b>
                {tokens(data.twab)} {data.symbol}
              </b>
            </div>
          </div>
          <div className="live-actions">
            {canClaim && (
              <button
                className="btn btn-primary"
                type="button"
                disabled={busy}
                onClick={() =>
                  void run((wallet) => wallet.writeContract({ address, abi: raiseAbi, functionName: "claimTokens" }))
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
                  void run((wallet) => wallet.writeContract({ address, abi: raiseAbi, functionName: "refund" }))
                }
              >
                {isFailed ? "Claim full refund" : "Refund excess"}
              </button>
            )}
            {data.claimed && <span className="live-note">Tokens claimed and eligible for votes and ragequit.</span>}
          </div>
        </section>
      </div>

      <div className="live-grid mt4">
        <section className="live-card">
          <div className="label">Milestone gates</div>
          <h2>Four proofs. Four tranches.</h2>
          <div className="live-milestones">
            {[1, 2, 3, 4].map((milestone) => (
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
          <p className="live-note">
            Next tranche: {usdc(data.nextTranche)} {data.usdcSymbol}. Treasury under milestones:{" "}
            {usdc(data.treasuryAssets)} {data.usdcSymbol}. Founder claimable now: 0 percent.
          </p>

          {data.voteOpen && (
            <div className="live-budget-note">
              <b>Milestone {data.voteMilestone} vote</b>
              <span>
                Approve {usdc(data.votesFor)} {data.usdcSymbol} / Reject {usdc(data.votesAgainst)} {data.usdcSymbol}.
                Quorum {data.quorumBps / 100} percent. Participation {quorumPct.toFixed(1)} percent.
              </span>
              <small>
                Ends {new Date(Number(data.voteEnd) * 1000).toLocaleString()}. Effective weight is the lower of original
                accepted contribution and the 30 day token TWAB.
              </small>
            </div>
          )}

          {currentEvidence.length > 0 && (
            <div className="live-budget-note">
              <b>Current evidence packet</b>
              {currentEvidence.map(([label, value]) => (
                <small key={label}>
                  {label}:{" "}
                  {label === "Commit hash" ? (
                    value
                  ) : /^https?:\/\//i.test(value) ? (
                    <a href={value} target="_blank" rel="noreferrer">
                      {value}
                    </a>
                  ) : (
                    value
                  )}
                </small>
              ))}
            </div>
          )}

          {canVote && (
            <div className="live-vote">
              <div className="live-note">
                Your weight: {usdc(data.votingWeight)} {data.usdcSymbol}. Approve or reject milestone{" "}
                {data.voteMilestone}.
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
                  Approve milestone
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
                  Reject milestone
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
              The vote is open. {data.hasVoted ? "You have voted." : "Only holders with effective voting weight vote."}
            </p>
          )}
        </section>

        <section className="live-card">
          <div className="label">Dead man's switch</div>
          <h2>{isLiquidated ? "Liquidation is open." : "Built into block zero."}</h2>
          <div className="live-meta">
            <div>
              <span>Consecutive rejections</span>
              <b>{data.consecutiveRejections.toString()} of 2</b>
            </div>
            <div>
              <span>Milestone deadline</span>
              <b>
                {data.milestoneDeadline > BigInt(0)
                  ? new Date(Number(data.milestoneDeadline) * 1000).toLocaleDateString()
                  : "Not armed"}
              </b>
            </div>
            <div>
              <span>Idle trigger date</span>
              <b>{isSuccess || isLiquidated ? deadmanDate : "Not armed"}</b>
            </div>
            <div>
              <span>Treasury for holders</span>
              <b>
                {usdc(data.treasuryAssets)} {data.usdcSymbol}
              </b>
            </div>
            <div>
              <span>Eligible tokens</span>
              <b>
                {tokens(data.eligible)} {data.symbol}
              </b>
            </div>
          </div>
          <p className="live-note">
            Anyone can trigger the switch on two consecutive rejected milestones, or 30 days after a milestone deadline
            with no evidence packet. Triggering permanently freezes milestone payouts.
          </p>
          {canTrigger && (
            <button
              className="btn btn-primary"
              type="button"
              disabled={busy}
              onClick={() =>
                void run((wallet) =>
                  wallet.writeContract({ address, abi: raiseAbi, functionName: "triggerDeadman" })
                )
              }
            >
              {busy ? "Triggering..." : "Trigger the dead man's switch"}
            </button>
          )}
          {isLiquidated && (
            <>
              <div className="live-budget-note">
                <b>Ragequit</b>
                <span>
                  Burn eligible tokens and take a pro rata share of the {usdc(data.treasuryAssets)} {data.usdcSymbol}{" "}
                  treasury. The denominator is the live eligible supply, so excluded founder and treasury tokens cannot
                  dilute the pool.
                </span>
              </div>
              {canRagequit ? (
                <button
                  className="btn btn-primary"
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run((wallet) => wallet.writeContract({ address, abi: raiseAbi, functionName: "ragequit" }))
                  }
                >
                  {busy ? "Redeeming..." : "Burn tokens and redeem USDC"}
                </button>
              ) : (
                <p className="live-note">
                  {data.claimed
                    ? "No eligible token balance is available for ragequit on this wallet."
                    : "Claim tokens first, then ragequit to redeem the pro rata USDC share."}
                </p>
              )}
            </>
          )}
          {isSuccess && !canTrigger && (
            <p className="live-note">
              No trigger is active. The switch arms on two rejected milestones or after the 30 day grace window.
            </p>
          )}
        </section>
      </div>

      <div className="live-grid mt4">
        <section className="live-card">
          <div className="label">Founder</div>
          <h2>{isFounder ? "Your raise." : "The founder side."}</h2>
          <div className="live-meta">
            <div>
              <span>Founder wallet</span>
              <b title={data.founder}>{short(data.founder)}</b>
            </div>
            <div>
              <span>Connected wallet</span>
              <b>{walletAddress ? short(walletAddress) : "Not connected"}</b>
            </div>
            <div>
              <span>Founder cash at close</span>
              <b>0 percent</b>
            </div>
            <div>
              <span>Founder tokens unlocked</span>
              <b>
                {tokens(data.founderTokensUnlocked)} {data.symbol}
              </b>
            </div>
            <div>
              <span>Founder tokens claimed</span>
              <b>
                {tokens(data.founderTokensClaimed)} {data.symbol}
              </b>
            </div>
            <div>
              <span>Project treasury</span>
              <b>
                {usdc(data.projectTreasury)} {data.usdcSymbol}
              </b>
            </div>
          </div>
          <p className="live-note">
            Founder cash starts at zero. Four proof gated tranches release only after a passed milestone vote with
            quorum. Founder tokens have a 12 month cliff, then a 36 month linear release. Token vesting is separate from
            cash tranches.
          </p>
          {isFounder && canOpenEvidence && (
            <div className="live-budget">
              <div className="live-budget-head">
                <b>Open milestone {data.nextMilestone} vote</b>
                <span>
                  Next tranche: {usdc(data.nextTranche)} {data.usdcSymbol}
                </span>
              </div>
              <label className="form-field">
                <span>Live demo recording URI</span>
                <input
                  className="live-input"
                  value={demoRecordingURI}
                  onChange={(event) => setDemoRecordingURI(event.target.value)}
                  placeholder="https://.../demo-recording"
                  maxLength={512}
                />
              </label>
              <label className="form-field">
                <span>Commit hash</span>
                <input
                  className="live-input"
                  value={commitHash}
                  onChange={(event) => setCommitHash(event.target.value)}
                  placeholder="0x... or git commit"
                  maxLength={512}
                />
              </label>
              <label className="form-field">
                <span>Live URL</span>
                <input
                  className="live-input"
                  value={liveURL}
                  onChange={(event) => setLiveURL(event.target.value)}
                  placeholder="https://product.example"
                  maxLength={512}
                />
              </label>
              <label className="form-field">
                <span>Invoice manifest URI</span>
                <input
                  className="live-input"
                  value={invoiceManifestURI}
                  onChange={(event) => setInvoiceManifestURI(event.target.value)}
                  placeholder="https://.../invoice-manifest"
                  maxLength={512}
                />
              </label>
              {evidenceError && (
                <div id="evidence-error" className="form-error" role="alert" aria-live="assertive">
                  {evidenceError}
                </div>
              )}
              <button className="btn btn-primary" type="button" disabled={busy} onClick={openMilestoneVote}>
                {busy ? "Opening..." : `Open milestone ${data.nextMilestone} vote`}
              </button>
              <p className="live-note">
                Every field is enforced on chain. Record the demo inside the{" "}
                <Link href={`/room?token=${data.projectToken}`}>token gated room</Link>, then submit the four evidence
                links here. Empty evidence reverts.
              </p>
            </div>
          )}
          {isFounder && !canOpenEvidence && isSuccess && (
            <p className="live-note">
              {data.voteOpen
                ? "A vote is already open."
                : data.nextMilestone > 4
                  ? "All four milestones are complete."
                  : data.consecutiveRejections >= BigInt(2)
                    ? "Two milestones were rejected. The dead man's switch can be triggered."
                    : "A milestone vote cannot open right now."}
            </p>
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
          {!isFounder && (
            <p className="live-note">Only the founder wallet can open a milestone vote or claim founder tokens.</p>
          )}
        </section>

        <section className="live-card">
          <div className="label">Terms</div>
          <h2>Fixed supply. Capped upside.</h2>
          <div className="live-meta">
            <div>
              <span>Total supply</span>
              <b>1,000,000 {data.symbol}</b>
            </div>
            <div>
              <span>Founder</span>
              <b>300,000 tokens</b>
            </div>
            <div>
              <span>Investors</span>
              <b>500,000 tokens</b>
            </div>
            <div>
              <span>Liquidity</span>
              <b>150,000 tokens</b>
            </div>
            <div>
              <span>Pool split</span>
              <b>100,000 USDC pool, 50,000 stock pool</b>
            </div>
            <div>
              <span>Treasury</span>
              <b>50,000 tokens</b>
            </div>
            <div>
              <span>Founder vesting</span>
              <b>12 month cliff, then 36 month linear</b>
            </div>
            <div>
              <span>LP lock</span>
              <b>12 month cliff, then 12 month linear</b>
            </div>
          </div>
          <p className="live-note">
            No admin mint. No emissions. No founder cash at close. At finalize the liquidity allocation seeds two
            constant product pools: 100,000 {data.symbol} with the raised {data.usdcSymbol}, and 50,000 {data.symbol} with
            {" "}
            {data.stockToken !== zero ? data.stockName : "a test stock"}. Both LP positions are locked for 12 months,
            then released linearly over 12 months. The test stock is a mock and carries no claim on any real security.
          </p>
          <div className="live-budget-note">
            <b>IP fallback</b>
            <span>
              {data.ipFallbackHash.slice(0, 10)}...{data.ipFallbackHash.slice(-8)}
            </span>
            <small>
              <Link href="/legal#ip-fallback">Read the IP fallback template</Link>
            </small>
          </div>
        </section>
      </div>

      <div className="live-grid mt4">
        <section className="live-card">
          <div className="label">Contracts</div>
          <h2>The pools.</h2>
          <div className="live-contracts">
            <div>
              <span>Project token</span>
              <a href={explorerAddress(data.projectToken)} target="_blank" rel="noreferrer">
                {data.projectToken.slice(0, 10)}...{data.projectToken.slice(-6)}
              </a>
            </div>
            <div>
              <span>Settlement asset</span>
              <a href={explorerAddress(data.usdc)} target="_blank" rel="noreferrer">
                {data.usdc.slice(0, 10)}...{data.usdc.slice(-6)}
              </a>
            </div>
            <div>
              <span>Yield vault</span>
              {data.yieldVault === zero ? (
                <b className="live-note">Disabled on testnet</b>
              ) : (
                <a href={explorerAddress(data.yieldVault)} target="_blank" rel="noreferrer">
                  {data.yieldVault.slice(0, 10)}...{data.yieldVault.slice(-6)}
                </a>
              )}
            </div>
            <div>
              <span>USDC pool</span>
              {data.pool === zero ? (
                <b className="live-note">Opens at finalize</b>
              ) : (
                <a href={explorerAddress(data.pool)} target="_blank" rel="noreferrer">
                  {data.pool.slice(0, 10)}...{data.pool.slice(-6)}
                </a>
              )}
            </div>
            <div>
              <span>Test stock</span>
              {data.stockToken === zero ? (
                <b className="live-note">Not on this raise</b>
              ) : (
                <a href={explorerAddress(data.stockToken)} target="_blank" rel="noreferrer">
                  {data.stockSymbol} / {data.stockToken.slice(0, 10)}...{data.stockToken.slice(-6)}
                </a>
              )}
            </div>
            <div>
              <span>Stock pool</span>
              {data.stockPool === zero ? (
                <b className="live-note">Opens at finalize</b>
              ) : (
                <a href={explorerAddress(data.stockPool)} target="_blank" rel="noreferrer">
                  {data.stockPool.slice(0, 10)}...{data.stockPool.slice(-6)}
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
            This is the V2 raise on Base Sepolia testnet: test USDC settlement with a mock test stock pool. The stock
            side is not a security and gives no rights in any company. Test assets have no real value.
          </p>
        </section>

        <section className="live-card">
          <div className="label">Room</div>
          <h2>The evidence gate.</h2>
          <p className="fine">
            The token gated room is where the live demo is recorded and the evidence packet is reviewed. It is not a
            chat perk. A milestone vote reverts on chain without the recording, commit hash, live URL, and invoice
            manifest.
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
