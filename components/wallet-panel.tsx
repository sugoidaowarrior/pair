"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  const [copied, setCopied] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);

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
    setTxHash(null);
    if (!account) return;
    if (!isAddress(recipient)) {
      setError("Enter a valid wallet address.");
      return;
    }
    if (!amount.trim()) {
      setError("Enter an amount.");
      return;
    }
    let value: bigint;
    try {
      value = parseEther(amount);
    } catch {
      setError("Enter a valid amount.");
      return;
    }
    if (value <= BigInt(0)) {
      setError("Enter an amount above zero.");
      return;
    }
    if (balance !== null && value > balance) {
      setError("The amount is larger than the balance.");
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
      await refreshBalance(account.address);
    } catch {
      setSendState("error");
      setError("The transaction did not go through. Check the balance and try again.");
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

      {error && <div className="wallet-alert wallet-wide">{error}</div>}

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
            href="https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet"
            target="_blank"
            rel="noreferrer"
          >
            Get testnet ETH <span aria-hidden="true">→</span>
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
                onChange={(event) => setRecipient(event.target.value)}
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
                onChange={(event) => setAmount(event.target.value)}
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
