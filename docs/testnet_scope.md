# Testnet scope

This is the PAIR v2 testnet scope on Base Sepolia. V2 raises settle in test USDC and seed two pools at finalize: a USDC pool and a test stock pool. Testnet assets only. No real funds move. Mainnet is a separate legal and compliance problem and it is not live.

Version names: the upgrade is PAIR v2. A live v2 raise settles in test USDC and seeds a USDC pool and a test stock pool at finalize. The stock side is a mock test asset behind a permissive testnet compliance stub. It is not a compliant security offering.

## The one loop

One founder. One build. One raise. Four proof gates. One room. One exit.

The demo is the loop, not the platform. Every feature that does not serve the loop is out.

## Users

1. Founder: applies with a built product, connects X, GitHub, a live URL, and a wallet.
2. Investor: signs in with Google, links a browser wallet, commits test USDC, and enters the token gated room.
3. Nobody KYC checks on testnet. The room gate proves a position, never identity.

## Contracts on Base Sepolia

1. `Circle native test USDC`: 6 decimals on Base Sepolia, funded by the Circle faucet. This is the settlement asset for V2 raises. The Foundry tests still use a local `MockUSDC` helper.
2. `MockERC4626Vault`: a minimal ERC 4626 shaped mock for the optional yield hook. Off by default. Never enabled by the default testnet deployment.
3. `ComplianceAdapterStub`: `mode()` returns `STOCK_PAIRED_TESTNET` and `jurisdiction()` returns `TESTNET_ONLY`. It is a permissive testnet stub, not a compliance system.
4. `ProjectToken`: 18 decimals, fixed 1,000,000 supply, no admin mint, no emissions, observer hook into the raise for TWAB checkpoints.
5. `ProjectRaise`: USDC soft cap and hard cap, oversubscription refund liability, zero upfront founder cash, four proof gated milestone tranches, capped 30 day TWAB voting, the dead man's switch, pro rata ragequit, optional ERC 4626 yield routing, stored IP fallback hash, and both pools created at finalize.
6. `PairFactory`: clones the raise implementation, deploys a project token, creates the shared `MockStock`, and wires the raise to the pool factory and the compliance adapter.
7. `PairPool`: constant product pool for a project token and a paired token. The raise creates a project token/USDC pool and a project token/test stock pool.
8. `LpLocker`: holds each pool's LP on a 12 month cliff then 12 month linear release.
9. `MockStock`, `TestnetPolicyRegistry`, and `IB20`: the mock test stock, the permissive testnet policy registry used by both pools, and the B20 policy interfaces.

## App

1. Project page: product, Proof report, Signal report, evidence, raise terms, cap table, room, and the live PAIR v2 labels.
2. Raise page: the router probes `usdc()`. PAIR v2 raises show USDC commitments, pro rata excess refunds, token claims, the four evidence fields, capped TWAB voting weight, quorum progress, the dead man's switch panel, and the ragequit action. A legacy v1 raise still renders through the legacy ETH component.
3. Room: one per project. Investors only. Server side position check. The room is the mandatory evidence source for milestone proposals.
4. Dashboard: the founder sees the raise, four tranches, the room, and the pair chart.
5. Documentation: the whole loop, V1 vs V2, the dual pool terms, limits, and the V2 redeploy commands.

## Agents

1. Proof: founder report. Identity signals, product ownership, build history, fraud screen, confidence, sources. A human review flag for red flags.
2. Signal: idea report. Attention, evidence, momentum, crowding, white space, capital flow, who is building, why now, moonshot case, kill criteria.

The agent output must show sources and a confidence label. No generic LLM summary.

## Out of scope for this testnet

1. Mainnet money and real USDC.
2. KYC.
3. Stock paired mainnet raises. The test stock is a mock. A production ERC 3643 compatible adapter must replace the stub before any stock paired mainnet raise.
4. Multiple projects in the live demo. NearHr is the hero flow.
5. Mobile app.
6. Legal wrapper.
7. Secondary market beyond the one pool.
8. Real revenue share.
9. Fiat on ramp.
10. DAO governance beyond the milestone vote.

## Explicitly deferred

1. A production ERC 3643 compliance adapter. The stub has mode `STOCK_PAIRED_TESTNET` and jurisdiction `TESTNET_ONLY`.
2. An audited ERC 4626 vault. The hook stays off until one is selected.
3. An external audit and a mainnet deployment.
4. A real issuer and a regulated stock leg.

Research by Obadaini Philip.
