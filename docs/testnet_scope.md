# Testnet scope

> Historical plan. The implementation uses testnet ETH instead of test USDC and a 1,000,000 token supply instead of the PDF supply. See `docs/feature-audit.md` for the current comparison.

## The one loop

One founder. One project. One stock. One raise. One vote. One room. One chart.

The demo is the loop, not the platform. Every feature that does not serve the loop is out.

## Users

1. Founder: applies with a built product, connects X, GitHub, a live URL, and a wallet.
2. Investor: signs in with Google or X, links a wallet, commits test USDC, and enters the room.
3. Moderator: platform role. Can remove posts and pin disclosures.

## Contracts on Base Sepolia

1. `MockUSDC`: 6 decimals, open faucet.
2. `MockStock`: 8 decimals, B20 style interface, multiplier 1.0, allow all policy. The demo stock is NVDAc. The price comes from the real mainnet NVDAc feed.
3. `ProjectToken`: 18 decimals, fixed supply, no financial rights on testnet.
4. `RaiseEscrow`: minimum and maximum raise, commit window, refund if the minimum is missed, first tranche at close, milestone vote, later tranches.
5. `PairPool`: constant product pool for the project token and the mock stock. The pool seeds at close with 20% of the raise. The project treasury owns the LP, locked 12 months in the demo.

## App

1. Project page: product, Proof report, Signal report, stock pair, raise terms, cap table.
2. Raise page: commit test USDC, progress, minimum, maximum, countdown.
3. Room: one per project. Investors only. Server side position check. Founder posts evidence. Investors comment.
4. Dashboard: founder sees the raise, the tranches, the room, and the pair chart.
5. Testnet pop up: simulated balances, no ownership, no revenue, no governance rights, no real funds.

## Agents

1. Proof: founder report. Identity signals, product ownership, build history, fraud screen, confidence, sources. A human review flag for red flags.
2. Signal: idea report. Attention vs Evidence, momentum, crowding, white space, capital flow, who is building, why now, moonshot case, kill criteria.

For the first demo, the reports use a seeded dataset for the hero project and real public data where it is cheap. The agent output must show sources and a confidence label. No generic LLM summary.

## Out of scope for this build

1. Mainnet money.
2. KYC.
3. Multiple stocks.
4. Multiple projects in the live demo. Seed three projects, but the hero flow is one.
5. Mobile app.
6. Legal wrapper.
7. Secondary market beyond the one pool.
8. Real revenue share.
9. Fiat on ramp.
10. DAO governance beyond the milestone vote.

## The 15 day plan

1. Nov 28 to 29: repo, testnet contracts, pair pool, first build post.
2. Nov 30 to Dec 2: escrow, milestone vote, tests, deploy.
3. Dec 3 to 5: app shell, auth, wallet, project page, raise page.
4. Dec 6 to 8: room, dashboard, pair chart, seeded projects, end to end.
5. Dec 9: three raises, ten votes, edge cases, refund.
6. Dec 10: security pass, tests, live deploy.
7. Dec 11: Loom, X post, submission form. Submit early.
8. Dec 12: buffer. Deadline 11:59 PM UTC.

## Traction target

3 projects, 100 wallets, 3 raises, 10 milestone votes, 30 room posts. Every number is verifiable onchain or in the app database.

## Build in public

Eight dated posts from Nov 28 to Dec 11. Each post has a screenshot or a transaction hash. Tag @buildonbase. The first post is the NVDAc policy proof.

Research by Obadaini Philip.
