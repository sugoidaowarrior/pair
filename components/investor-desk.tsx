"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createPublicClient, formatEther, formatUnits, http, type Address } from "viem";
import { baseSepolia } from "viem/chains";
import {
  PAIR_FACTORY,
  factoryAbi,
  isPairConfigured,
  raiseAbi,
  raiseStateLabel,
  tokenAbi
} from "@/lib/contracts";
import { ensureWallet } from "@/lib/wallet";

type Position = {
  address: Address;
  name: string;
  symbol: string;
  committed: bigint;
  total: bigint;
  cap: bigint;
  state: number;
};

export function InvestorDesk({ sub }: { sub: string }) {
  const [wallet, setWallet] = useState<Address | null>(null);
  const [balance, setBalance] = useState<bigint | null>(null);
  const [positions, setPositions] = useState<Position[]>([]);
  const [openCount, setOpenCount] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "unconfigured">("loading");
  const [currency, setCurrency] = useState("USDC");
  const rpcUrl = process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC;
  const client = useMemo(
    () => createPublicClient({ chain: baseSepolia, transport: http(rpcUrl || undefined) }),
    [rpcUrl]
  );

  useEffect(() => {
    if (!isPairConfigured()) {
      setStatus("unconfigured");
      return;
    }

    let address: Address;
    try {
      address = ensureWallet(sub).address as Address;
    } catch {
      setStatus("error");
      return;
    }
    setWallet(address);

    let cancelled = false;
    const factoryAddress = PAIR_FACTORY as Address;

    async function load() {
      try {
        let isV2 = true;
        try {
          await client.readContract({ address: factoryAddress, abi: factoryAbi, functionName: "usdc" });
        } catch {
          isV2 = false;
        }
        const nextCurrency = isV2 ? "USDC" : "ETH";
        const count = await client.readContract({
          address: factoryAddress,
          abi: factoryAbi,
          functionName: "raiseCount"
        });
        const list: Position[] = [];
        let openRaiseCount = 0;
        for (let index = BigInt(0); index < count; index++) {
          const raiseAddress = await client.readContract({
            address: factoryAddress,
            abi: factoryAbi,
            functionName: "raises",
            args: [index]
          });
          const [committed, projectToken, total, cap, state] = await Promise.all([
            client.readContract({
              address: raiseAddress,
              abi: raiseAbi,
              functionName: "contributions",
              args: [address]
            }),
            client.readContract({
              address: raiseAddress,
              abi: raiseAbi,
              functionName: "projectToken"
            }),
            client.readContract({
              address: raiseAddress,
              abi: raiseAbi,
              functionName: "totalRaised"
            }),
            client.readContract({
              address: raiseAddress,
              abi: raiseAbi,
              functionName: "hardCap"
            }),
            client.readContract({
              address: raiseAddress,
              abi: raiseAbi,
              functionName: "state"
            })
          ]);
          if (Number(state) === 0) openRaiseCount += 1;
          if (committed > BigInt(0)) {
            const [name, symbol] = await Promise.all([
              client.readContract({ address: projectToken, abi: tokenAbi, functionName: "name" }),
              client.readContract({ address: projectToken, abi: tokenAbi, functionName: "symbol" })
            ]);
            list.push({ address: raiseAddress, name, symbol, committed, total, cap, state });
          }
        }
        const nextBalance = await client.getBalance({ address });
        if (!cancelled) {
          setPositions(list);
          setBalance(nextBalance);
          setOpenCount(openRaiseCount);
          setCurrency(nextCurrency);
          setStatus("ready");
        }
      } catch {
        if (!cancelled) setStatus("error");
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [client, sub]);

  const committedTotal = positions.reduce((sum, position) => sum + position.committed, BigInt(0));
  const amount = (value: bigint) => formatUnits(value, currency === "USDC" ? 6 : 18);

  return (
    <>
      <div className="dash-stats">
        <div className="stat-card stat-wallet">
          <div className="n">{wallet ? `${wallet.slice(0, 6)}…${wallet.slice(-4)}` : "..."}</div>
          <div className="l">Your wallet</div>
          <div className="d">Browser held / Base Sepolia</div>
        </div>
        <div className="stat-card">
          <div className="n">{balance === null ? "..." : `${formatEther(balance)} ETH`}</div>
          <div className="l">Wallet balance</div>
          <div className="d">Testnet only</div>
        </div>
        <div className="stat-card">
          <div className="n">{positions.length}</div>
          <div className="l">Positions</div>
          <div className="d">
            {committedTotal > BigInt(0) ? `${amount(committedTotal)} ${currency} committed` : "No commitments yet"}
          </div>
        </div>
        <div className="stat-card">
          <div className="n">{openCount}</div>
          <div className="l">Open raises</div>
          <div className="d">Live on the factory</div>
        </div>
      </div>

      <div className="panel-box mt4">
        <div className="section-head" style={{ border: 0, padding: 0, margin: "0 0 4px" }}>
          <h3>Your positions</h3>
          <span className="tiny">Onchain / Base Sepolia</span>
        </div>
        {status === "loading" && <p className="fine">Reading your positions...</p>}
        {status === "error" && <p className="fine">The factory could not be read. Refresh in a moment.</p>}
        {status === "unconfigured" && <p className="fine">The factory is not configured for this deployment.</p>}
        {status === "ready" && positions.length === 0 && (
          <div className="positions-empty">
            <p>No positions yet. Commit to a live build and it will appear here.</p>
            <Link className="btn btn-primary btn-sm" href="/builds">
              Open the floor
            </Link>
          </div>
        )}
        {status === "ready" && positions.length > 0 && (
          <div className="positions">
            {positions.map((position) => (
              <Link key={position.address} href={`/raise/${position.address}`} className="position-row">
                <div>
                  <div className="position-name">{position.name}</div>
                  <div className="position-symbol">{position.symbol} / paired with {currency === "USDC" ? "USDC + test stock" : currency}</div>
                </div>
                <div className="position-meta">
                  <b>{amount(position.committed)} {currency}</b>
                  <span>Committed</span>
                </div>
                <div className="position-meta">
                  <b>
                    {amount(position.total)} / {amount(position.cap)} {currency}
                  </b>
                  <span>Raised</span>
                </div>
                <div className="position-status">
                  <span className="pill">
                    <span className="dot blue" />
                    {raiseStateLabel(position.state)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
