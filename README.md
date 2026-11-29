# PAIR

Fund the build. Price it in equity.

PAIR is a stock paired fundraising protocol on Base. This is a working name. The platform lets founders raise against a working product, pairs every project token with a tokenized stock, releases capital in milestone tranches, and keeps founders and investors in one project room.

## Status

Testnet first. Base Sepolia. No KYC. The mainnet path is documented but not live.

The first technical proof is green: NVDAc, the Base tokenized NVIDIA stock, allows secondary transfers without KYC. KYC applies only to mint and redeem flows with an Authorized Participant. See `spikes/nvdac/results.md`.

## What is in this repo

1. `docs/testnet_scope.md` is the one loop we will ship for the Base Stocks Maxxing Season.
2. `spikes/nvdac/` proves the NVDAc policy and a simulated secondary transfer.
3. The app and contracts will be added next.

## Stack

Next.js, Foundry, SQLite, viem. The testnet app is open and no KYC. The mainnet mode is behind feature flags and is not part of the first build.

## Run the spike

```bash
cd spikes/nvdac
npm install
node probe.mjs
node find_holder.mjs
```

The first script reads the NVDAc token and its policy slots. The second script finds a real holder and simulates a transfer to a fresh address.

## Guardrails

1. The testnet tokens have no value and no financial rights.
2. The demo pop up says the raise is simulated and is not an offer to sell securities.
3. The mainnet product must not enable trading for US users.
4. The project token is a financial governance token and is very likely a security in most markets. Mainnet needs a legal wrapper, KYC at the edge, and counsel.
5. A token and stock pool is a secondary market in two securities. The platform may be deemed an exchange.

Research by Obadaini Philip.
