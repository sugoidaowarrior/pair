"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  createPublicClient,
  createWalletClient,
  formatEther,
  http,
  isAddress,
  parseEther
} from "viem";
import { baseSepolia } from "viem/chains";
import type { PrivateKeyAccount } from "viem/accounts";
import type { SessionUser } from "@/lib/auth";
import { ensureWallet, getWalletAccount, type StoredWallet } from "@/lib/wallet";
import { assertPairChain } from "@/lib/chain-guard";
import { FAUCET_LABEL, FAUCET_URL, USDC_FAUCET_LABEL, USDC_FAUCET_URL } from "@/lib/faucet";
import { explainTransactionError } from "@/lib/tx-errors";

type SendState = "idle" | "sending" | "sent" | "confirmed" | "error";
type BalanceState = "idle" | "loading" | "error";

export function WalletPanel({ user }: { user: SessionUser }) {
  const [wallet, setWallet] = useState<StoredWallet | null>(null);
  const [account, setAccount] = useState<PrivateKeyAccount | null>(null);
  const [balance, setBalance] = useState<bigint | null>(null);
  const [balanceState, setBalanceState] = useState<BalanceState>("idle");
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [sendState, setSendState] = useState<SendState>("idle");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const errorRef = useRef<HTMLDivElement | null>(null);
  const sendErrorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!error) return;
    errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);

  useEffect(() => {
    if (!sendError) return;
    sendErrorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [sendError]);

  const rpcUrl = process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC;
  const publicClient = useMemo(
    () => createPublicClient({ chain: baseSepolia, transport: http(rpcUrl || undefined) }),
    [rpcUrl]
  );

  useEffect(() => {
    try {
      const stored = ensureWallet(user.sub);
      setWallet(stored);
      setAccount(getWalletAccount(stored));
    } catch {
      setError("The wallet could not be created in this browser.");
    }
  }, [user.sub]);

  const refreshBalance = useCallback(
    async (address?: string) => {
      const target = address ?? account?.address;
      if (!target) return;
      setBalanceState("loading");
      try {
        const value = await publicClient.getBalance({ address: target as `0x${string}` });
        setBalance(value);
        setBalanceState("idle");
      } catch {
        setBalanceState("error");
      }
    },
    [account?.address, publicClient]
  );

  useEffect(() => {
    if (account) void refreshBalance(account.address);
  }, [account, refreshBalance]);

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setError("Copy did not work. Select the text instead.");
    }
  }

  async function send() {
    setError(null);
    setSendError(null);
    setTxHash(null);
    if (!account) {
      setSendError("The wallet is still being created in this browser. Try again in a moment.");
      setSendState("error");
      return;
    }
    if (balance === null) {
      setSendError("The wallet balance is still loading. Try again in a moment.");
      setSendState("error");
      return;
    }
    if (!isAddress(recipient)) {
      setSendError("Enter a valid wallet address.");
      setSendState("error");
      return;
    }
    if (!amount.trim()) {
      setSendError("Enter an amount.");
      setSendState("error");
      return;
    }
    let value: bigint;
    try {
      value = parseEther(amount);
    } catch {
      setSendError("Enter a valid amount.");
      setSendState("error");
      return;
    }
    if (value <= BigInt(0)) {
      setSendError("Enter an amount above zero.");
      setSendState("error");
      return;
    }
    if (balance === BigInt(0)) {
      setSendError("This wallet has 0 testnet ETH. Add testnet ETH before sending.");
      setSendState("error");
      return;
    }
    if (value >= balance) {
      setSendError(
        `Available balance is ${formatEther(balance)} ETH. Enter a smaller amount and leave a little ETH for gas.`
      );
      setSendState("error");
      return;
    }

    setSendState("sending");
    try {
      await assertPairChain(publicClient);
      const walletClient = createWalletClient({
        account,
        chain: baseSepolia,
        transport: http(rpcUrl || undefined)
      });
      const hash = await walletClient.sendTransaction({
        to: recipient as `0x${string}`,
        value
      });
      setTxHash(hash);
      setSendState("sent");
      await publicClient.waitForTransactionReceipt({ hash });
      setSendState("confirmed");
      setSendError(null);
      setError(null);
      await refreshBalance(account.address);
    } catch (error) {
      setSendState("error");
      setSendError(
        explainTransactionError(error, "The transaction did not go through. Check the balance and try again.")
      );
    }
  }

  return (
    <>
      <div className="wallet-head">
        <div className="eyebrow">Your wallet</div>
        <h1>Send and receive.</h1>
        <p className="lead">
          Every account gets a testnet wallet on Base Sepolia. The key lives in this browser. The platform never holds it.
        </p>
      </div>

      {error && (
        <div className="wallet-alert wallet-wide" role="alert" aria-live="assertive" ref={errorRef}>
          {error}
        </div>
      )}

      <div className="wallet-grid">
        <section className="wallet-card">
          <div className="wallet-card-head">
            <div>
              <div className="label">Receive</div>
              <h2>Your address.</h2>
            </div>
            <span className="pill">
              <span className="dot blue" />
              Base Sepolia
            </span>
          </div>
          {wallet ? (
            <>
              <div className="wallet-qr">
                <QRCodeSVG
                  value={wallet.address}
                  size={160}
                  bgColor="#fff9ef"
                  fgColor="#2a1710"
                  level="M"
                  title="Wallet address"
                />
              </div>
              <div className="wallet-address">{wallet.address}</div>
              <div className="wallet-actions">
                <button className="btn btn-primary btn-sm" type="button" onClick={() => copy(wallet.address, "address")}>
                  {copied === "address" ? "Copied" : "Copy address"}
                </button>
                <a
                  className="btn btn-ghost btn-sm"
                  href={`https://sepolia.basescan.org/address/${wallet.address}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  View on Basescan
                </a>
              </div>
              <p className="fine">Send testnet ETH to this address on Base Sepolia. This address is yours in this browser.</p>
            </>
          ) : (
            <p className="wallet-loading">Creating your wallet...</p>
          )}
        </section>

        <section className="wallet-card">
          <div className="wallet-card-head">
            <div>
              <div className="label">Balance</div>
              <h2>Testnet ETH.</h2>
            </div>
            <button
              className="link-btn"
              type="button"
              onClick={() => void refreshBalance()}
              disabled={!account || balanceState === "loading"}
            >
              {balanceState === "loading" ? "Refreshing" : "Refresh"}
            </button>
          </div>
          <div className="wallet-balance">
            {balance !== null ? formatEther(balance) : "0"} <span>ETH</span>
          </div>
          <p className="fine">Base Sepolia only. This wallet has no real value.</p>
          <a
            className="link-btn"
            href={FAUCET_URL}
            target="_blank"
            rel="noreferrer"
          >
            Get testnet ETH at the {FAUCET_LABEL} <span aria-hidden="true">→</span>
          </a>
          <a
            className="link-btn"
            href={USDC_FAUCET_URL}
            target="_blank"
            rel="noreferrer"
          >
            Get test USDC at the {USDC_FAUCET_LABEL} (choose Base Sepolia) <span aria-hidden="true">→</span>
          </a>
          {balanceState === "error" && <div className="wallet-alert">The balance could not be read. Try refresh.</div>}
        </section>
      </div>

      <div className="wallet-grid mt4">
        <section className="wallet-card">
          <div className="label">Send</div>
          <h2>Send testnet ETH.</h2>
          <p className="fine">Send to any Base Sepolia address. The transaction is signed in this browser.</p>
          <div className="wallet-form">
            <label className="wallet-label">
              Recipient
              <input
                className="wallet-input"
                value={recipient}
                onChange={(event) => {
                  setRecipient(event.target.value);
                  if (sendError) setSendError(null);
                }}
                placeholder="0x..."
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <label className="wallet-label">
              Amount
              <input
                className="wallet-input"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  if (sendError) setSendError(null);
                }}
                placeholder="0.01"
                inputMode="decimal"
              />
            </label>
            <div className="wallet-row">
              <span>Available</span>
              <b>{balance !== null ? `${formatEther(balance)} ETH` : "..."}</b>
            </div>
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => void send()}
              disabled={sendState === "sending" || !account}
            >
              {sendState === "sending" ? "Sending..." : "Send"}
            </button>
            {sendError && (
              <div className="form-error" role="alert" aria-live="assertive" ref={sendErrorRef}>
                {sendError}
              </div>
            )}
          </div>
          {txHash && (
            <div className="wallet-tx">
              <div className="fine">Transaction {sendState === "confirmed" ? "confirmed" : "sent"}</div>
              <a href={`https://sepolia.basescan.org/tx/${txHash}`} target="_blank" rel="noreferrer">
                {txHash.slice(0, 10)}...{txHash.slice(-6)}
              </a>
            </div>
          )}
        </section>

        <section className="wallet-card">
          <div className="label">Backup</div>
          <h2>Keep the key.</h2>
          <p className="fine">
            This wallet is stored in this browser. Export the private key before you clear site data or switch devices.
          </p>
          {wallet &&
            (revealed ? (
              <div className="wallet-key">
                <code>{wallet.privateKey}</code>
                <div className="wallet-actions">
                  <button className="btn btn-ghost btn-sm" type="button" onClick={() => copy(wallet.privateKey, "key")}>
                    {copied === "key" ? "Copied" : "Copy key"}
                  </button>
                  <button className="btn btn-ghost btn-sm" type="button" onClick={() => setRevealed(false)}>
                    Hide
                  </button>
                </div>
              </div>
            ) : (
              <button className="btn btn-ghost" type="button" onClick={() => setRevealed(true)}>
                Reveal private key
              </button>
            ))}
          <div className="wallet-note">Never share the private key. Anyone with it controls the wallet.</div>
        </section>
      </div>

      <div className="wallet-note mt4">
        The platform does not custody this wallet. The key is generated in your browser. Testnet only. No KYC.
      </div>
    </>
  );
}
