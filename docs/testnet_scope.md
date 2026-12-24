# Testnet scope

This is the PAIR v2 testnet scope on Base Sepolia for launch tier V1, the USDC paired launchpad. Testnet assets only. No real funds move. Mainnet is a separate legal and compliance problem and it is not live.

Version names: the upgrade is PAIR v2. The launch tiers are tier V1, USDC paired and the live target, and tier V2, stock paired and roadmap only.

## The one loop

One founder. One build. One raise. Four proof gates. One room. One exit.

The demo is the loop, not the platform. Every feature that does not serve the loop is out.

## Users

1. Founder: applies with a built product, connects X, GitHub, a live URL, and a wallet.
2. Investor: signs in with Google, links a browser wallet, commits test USDC, and enters the token gated room.
3. Nobody KYC checks on testnet. The room gate proves a position, never identity.

## Contracts on Base Sepolia

1. `MockUSDC`: 6 decimals, public faucet. This is the settlement asset for V1 raises.
2. `MockERC4626Vault`: a minimal ERC 4626 shaped mock for the optional yield hook. Off by default. Never enabled by the default testnet deployment.
3. `ComplianceAdapterStub`: returns `USDC_ONLY_V1` and `TESTNET_ONLY`. No stock pairing on V1 raises.
4. `ProjectToken`: 18 decimals, fixed 1,000,000 supply, no admin mint, no emissions, observer hook into the raise for TWAB checkpoints.
5. `ProjectRaise`: USDC soft cap and hard cap, oversubscription refund liability, zero upfront founder cash, four proof gated milestone tranches, capped 30 day TWAB voting, the dead man's switch, pro rata ragequit, optional ERC 4626 yield routing, stored IP fallback hash.
6. `PairFactory`: clones the raise implementation, deploys a project token, and wires the raise to the pool factory and the compliance adapter.
7. `PairPool`: constant product pool for the project token and USDC.
8. `LpLocker`: holds the LP, 12 month cliff then 12 month linear release.
9. `MockStock`, `TestnetPolicyRegistry`, and `IB20`: kept for the stock tier roadmap and the B20 policy tests. V1 raises do not use them.

## App

1. Project page: product, Proof report, Signal report, evidence, raise terms, cap table, room, and the V2 preview labels.
2. Raise page: the router probes `usdc()`. V2 raises show USDC commitments, pro rata excess refunds, token claims, the four evidence fields, capped TWAB voting weight, quorum progress, the dead man's switch panel, and the ragequit action. The v1 reference raise renders through the legacy ETH component.
3. Room: one per project. Investors only. Server side position check. The room is the mandatory evidence source for milestone proposals.
4. Dashboard: the founder sees the raise, four tranches, the room, and the pair chart.
5. Documentation: the whole loop, V1 vs V2, roadmap, limits, and the V2 redeploy commands.

## Agents

1. Proof: founder report. Identity signals, product ownership, build history, fraud screen, confidence, sources. A human review flag for red flags.
2. Signal: idea report. Attention, evidence, momentum, crowding, white space, capital flow, who is building, why now, moonshot case, kill criteria.

The agent output must show sources and a confidence label. No generic LLM summary.

## Out of scope for tier V1

1. Mainnet money and real USDC.
2. KYC.
3. Stock paired raises. That is tier V2 roadmap work behind an ERC 3643 compatible adapter.
4. Multiple projects in the live demo. NearHr is the hero flow.
5. Mobile app.
6. Legal wrapper.
7. Secondary market beyond the one pool.
8. Real revenue share.
9. Fiat on ramp.
10. DAO governance beyond the milestone vote.

## Explicitly deferred

1. A production ERC 3643 compliance adapter. The stub returns `TESTNET_ONLY`.
2. An audited ERC 4626 vault. The hook stays off until one is selected.
3. The PAIR v2 redeploy to Base Sepolia. The contracts pass 32 Foundry tests on branch, and no live transaction was broadcast by the upgrade.
4. A real issuer and a regulated stock leg.

Research by Obadaini Philip.
