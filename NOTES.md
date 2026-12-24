# PAIR v2 notes for the human

## Decision needed before mainnet promotion

An unrelated RWA launchpad called Pair Protocol uses the PAIR ticker on Robinhood Chain. Decide the brand and ticker position before any mainnet promotion. This upgrade did not rename the repo, package names, or URLs.

## What this branch changed

1. Contracts: USDC settlement, dual liquidity pools (project token/USDC and project token/test stock) created at finalize, zero upfront founder cash, four proof gated tranches, capped 30 day TWAB voting, dead man's switch, pro rata ragequit, oversubscription refunds, optional ERC 4626 hook, compliance adapter stub.
2. Tests: 33 contract tests pass (29 raise and factory, 4 policy) and 9 app tests pass on a production build.
3. App: raise screen router by `usdc()`, v2 USDC raise screen, v1 legacy screen, currency propagation across dashboard, investor desk, live builds, room, agents, token studio, and docs.
4. Docs: README, docs page, verification, scope, contract review, feature audit, and the essay at `docs/the-800-eth-lie-v2.md`.

## Not done on purpose

1. The V2 redeploy ran on Dec 24, 2026 after explicit approval. The factory and the NearHr raise are live on Base Sepolia. Commands remain in `README.md` and `contracts/README.md` for a fresh deploy.
2. The live V2 raise was clicked through on the local production build in a signed in browser at 800, 1440, and 390 widths. Typecheck, production build, app tests, and contract tests pass. Production read paths were verified over HTTP.
3. The live NearHr page now reads the PAIR v2 USDC raise. The v1 reference deployment remains in `contracts/deployments/base-sepolia.json`.
4. No repo, package, or URL rename.

## Trade offs to remember

1. Ragequit denominator is live eligible supply. A buyer inherits the exit right and a seller loses it. The test suite proves the full exit invariant.
2. TWAB checkpoints cost more gas than a static contribution lookup. The contribution cap still binds for flash buyers.
3. The vendor reimbursement path stays at 0 bps.
4. The ERC 4626 mock vault is not audited, not an investment product, and not deployed by the default script.
5. The compliance adapter is a stub. V2 raises seed a USDC pool and a mock test stock pool. A production ERC 3643 compatible adapter is still required before any stock paired mainnet raise.
