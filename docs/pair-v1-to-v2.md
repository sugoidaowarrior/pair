# From v1 to v2: the full PAIR rebuild

*Research by Obadaini Philip*

A founder can raise 800 ETH and take 800 ETH. The backer gets a token, a vesting chart, and a story about what the founder will build next. Most fundraising asks the investor to trust the story. PAIR was built to make the contract carry that trust.

Version one was a stock paired launchpad on Base Sepolia. Version two is a dual pool launchpad: it settles in USDC, pays the founder zero at close, puts four proof gates between a vote and a payout, wires a refund button into block zero, and opens both a USDC pool and a test stock pool at finalize. This is the whole path between them: what version one was, why it was rebuilt, and what version two does now.

## The original bet

Launchpads were pricing the wrong thing. A normal launch gives the founder ETH at close and gives the buyer a token whose only backing is the same founder's story. The token has no asset behind it except attention. If the founder sells, the buyer holds the story alone.

Stock pairing was the first answer. Put a productive asset on the other side of the pool. Make the token trade against a stock instead of another volatile token or idle cash. Then add rules that force the founder to build: fixed supply, vesting, a founder cash cap, milestone votes, and a room where backers can watch the work.

PAIR started as a hackathon sprint with a deliberately narrow scope: one founder, one build, one raise, one room. It was built on Base Sepolia because a testnet is the only honest place to test a model with no legal wrapper and no real stock. The first build was NearHr, a working payroll product.

The app shipped with no platform KYC for founders or backers, a browser wallet, a founder dashboard, an investor desk, and a token gated room. It was a real testnet product. It was not the final design.

## What version one actually was

A version one raise settled in testnet ETH on Base Sepolia. The project token did not pair with ETH. At finalize it paired with a test stock token modeled on NVDAc. The pool held 150,000 project tokens and the stock leg, and LpLocker locked the LP for a 12 month cliff followed by a 12 month linear release. The raise money did not buy pool liquidity. Thirty percent of accepted ETH was earmarked for the founder and seventy percent became the project treasury.

Supply was fixed at 1,000,000 tokens: founder 30 percent, investors 50 percent, liquidity 15 percent, treasury 5 percent. Founder tokens had a 12 month cliff and a 36 month linear release.

Founder cash was capped at 30 percent of the raise for life. Ten percent landed at close. Two more founder tranches followed milestone votes and brought the lifetime cap to 30 percent. The rest stayed in an ETH treasury. The founder opened milestone votes with a recipient, an amount, and a memo of up to 180 characters; three milestone votes existed. Holders voted with the size of their original ETH contribution. The founder and treasury could not vote, and the founder could not receive a budget himself.

NearHr ran its first test raise on that version. The contracts passed 31 contract tests and the app passed 9 tests. It was a real testnet product, and it had real holes.

## Why version one was rebuilt

Living with version one made the gaps hard to defend.

1. **Cash at close was still cash for nothing.** A founder could call `withdrawFounder` the day the raise finalized and take ten percent before shipping anything. A 30 percent lifetime cap is better than an open wallet, but it still pays the founder to finish the raise rather than to build.
2. **A milestone was a story.** The proposal carried a recipient, an amount, and 180 characters. It did not carry a demo recording, a commit hash, a live URL, or an invoice manifest. A friendly holder group could pass a vague milestone and unlock another ten percent.
3. **Voting weight did not follow skin in the game.** Weight was the original ETH contribution forever. A holder could sell every token and keep the same vote. The person with the least capital at risk still controlled the next tranche.
4. **The treasury was ETH.** ETH is volatile and the budget was denominated in ETH. A dollar invoice could move against the treasury while a vote was open. The pool leg was stock, not cash, so it could not act as a stable reserve.
5. **There was no exit.** If the founder stopped shipping, the ETH stayed in the contract. Holders could vote, but they could not leave with their share except by selling the token into the pool.
6. **The stock pair was doing too much work.** On testnet it was a mock. On mainnet a stock pair is a securities question before it is a code question. It needs a regulated issuer, transfer restrictions, KYC, and counsel. Version one sold the most regulated part of the idea as the default.

Two smaller gaps belonged beside those six. Version one enforced the hard cap but did not track an exact pro rata refund for excess commitments. Its voting exclusions covered the founder and treasury but not a pool or a locker, because the stock pool was the only pair.

Version one was a good sketch and a real testnet build. It was not the contract I want holding real money.

## The version two rebuild

A version two raise moves the financial core to test USDC with 6 decimals. The founder takes zero at close. The treasury is USDC, not ETH and not the project token. Four proof gates stand between a vote and a payout. Control is capped time weighted voting. The exit is automatic. At finalize the raise opens two pools. Version two is still stock paired. The difference is that version one raised ETH and paired only with stock; version two settles in USDC and pairs with USDC and test stock.

| Area | Version one | Version two |
| --- | --- | --- |
| Settlement | Testnet ETH | Circle native test USDC on Base Sepolia, 6 decimals |
| Founder cash | 10 percent at close, then two tranches, 30 percent lifetime cap | 0 percent at close, no founder withdraw function, vendor reimbursement cap 0 bps |
| Milestones | Three gates with a recipient and amount budget | Four proof gates with demo recording URI, commit hash, live URL, and invoice manifest |
| Voting | Original ETH contribution weight | min(accepted USDC, 30 day TWAB in USDC), insiders excluded |
| Exit | None | Dead man's switch plus atomic pro rata ragequit |
| Treasury | ETH | USDC, optional ERC 4626 hook off by default |
| Pair legs | Project token paired with test stock NVDAc | Two pools at finalize: 100,000 project tokens with USDC and 50,000 project tokens with test stock |
| Oversubscription | Cap enforcement only | Exact pro rata refund liability |
| Supply | 1,000,000 fixed | 1,000,000 fixed, no admin mint, no emissions |
| Tests | 31 contract and 9 app | 33 contract and 9 app |

### Zero at close

At finalize, 20 percent of accepted USDC goes to the USDC pool and 80 percent becomes the milestone treasury. On a full 800 test USDC NearHr raise, that is 160 test USDC for the pool and 640 test USDC in treasury, split into four 160 test USDC tranches. The founder wallet receives nothing at close. There is no `withdrawFounder` function. `VENDOR_REIMBURSEMENT_CAP_BPS` is 0. If a later version enables vendor reimbursement, it pays approved vendors directly and never the founder wallet. No calendar timer releases a dollar.

### Proof before money

`MILESTONE_COUNT` is 4. Each tranche is `treasuryAssets / remaining tranches`. A proposal reverts unless four fields are present and each is at most 512 characters: the demo recording URI from the token gated room, the commit hash, the live URL, and the invoice manifest URI. The event emits every field so the room and the voting screen can show the evidence beside the vote.

Voting is Approve or Reject. The live NearHr raise sets a 30 percent quorum, a 3 day vote period, and a 30 day milestone interval.

### Control follows skin in the game

`voteWeight = min(accepted USDC contribution, 30 day TWAB at the final raise rate)`. The 30 day average means a contributor who sells every token sees their weight fall to zero. A flash borrower can hold a large balance for one block, but the average barely moves and the contribution cap still binds.

Checkpoints store a cumulative balance integral per account and update on every transfer. The founder, factory treasury, raise, USDC pool, test stock pool, both LP lockers, and zero address cannot vote. Claims from the raise do not double count because the raise is excluded. Quorum and vote period are configurable; the live raise uses 30 percent and 3 days.

### Exit is built into block zero

Two consecutive rejected milestones, or 30 days past a milestone deadline with no submitted proof, let anyone trigger the dead man's switch. Payouts freeze permanently. Eligible holders can burn their tokens and claim `treasuryAssets * eligibleAmount / totalEligibleOutstanding` in USDC.

The denominator is live eligible supply, which starts at 500,000 tokens at finalize. Claims add to an account's eligible balance. Transfers move eligibility with the tokens. Tokens sent to the founder, treasury, raise, USDC pool, test stock pool, or either LP locker leave the eligible supply, so excluded supply cannot dilute the pool. The test suite checks the invariant: after a full exit, total eligible supply is 1 and treasury assets are 1 USDC base unit.

An exit right that needs founder approval is not an exit. This one does not ask.

### Supply and the two pools

Total supply is fixed at 1,000,000. There is no admin mint and no emissions. Founder 300,000 with a 12 month cliff and a 36 month linear release. Investors 500,000. Liquidity 150,000. Treasury 50,000. Treasury tokens do not vote.

At finalize the liquidity allocation splits. One hundred thousand project tokens pair with 20 percent of accepted USDC in the USDC pool. Fifty thousand project tokens pair with 50,000 mock stock in the stock pool. Each pool has its own LpLocker with a 12 month cliff and a 12 month linear release. The live raise has no pool and no LP before finalize, so its LP is not locked yet.

The yield hook is an optional ERC 4626 path. It is off in the live deployment because `yieldVault` is the zero address. An IP fallback hash is stored at launch so a wind down has terms fixed before any money moves. Oversubscription creates an exact pro rata refund liability, claimable after finalize. A failed soft cap opens refunds for investors.

### The room is the evidence gate

Version two keeps the room and makes it part of the money path. One room per project. Access requires a wallet signature and an onchain position check: a contribution, the founder address, or a project token balance. The room page and every room API route require the access cookie. The feed is shared through Vercel Blob. There is no platform KYC for founders or backers on testnet.

The demo recording that unlocks a tranche comes from this room, so the room is not a community perk. The proof and signal agents read public sources and the chain and produce an investor dossier. They recommend. They never sign and never move funds. The current app has the dossier and no human review panel yet.

### The stock side stays honest

Version two did not abandon the stock pair. It kept the stock pair and added a USDC pool beside it. The USDC pool is the primary liquidity leg for settlement; the stock pool still opens at finalize. The stock is `MockStock`, named NVDAc Test Stock, behind `ComplianceAdapterStub`. The stub reports mode `STOCK_PAIRED_TESTNET` and jurisdiction `TESTNET_ONLY`; the permissive `TestnetPolicyRegistry` is not a compliance system. The four policy tests check a pool as receiver and a pool as executor, not only a swap recipient.

A production ERC 3643 compatible adapter, transfer rules, counsel, and a regulated stock leg are required before any stock paired mainnet raise. The testnet build does not fake KYC to make the chart look finished.

## From the design to a live chain

The v2 code landed in stages. The first v2 suite deployed against a local mock test dollar. The dual pool came next. Then the stock pool was proven on chain and the settlement asset moved to Circle native test USDC.

The proof raise is a throwaway 2 test USDC raise at `0xeEc045b3c5b15D0Ef24300C3E41Ec9b8f1FdB60f` on the previous test USDC suite. It hit its hard cap, finalized, and opened both pools. The USDC pool held 0.4 test USDC and 100,000 project tokens. The stock pool held 50,000 project tokens and 50,000 mock NVDAc. Each pool's LP went to its own locker. The raise read back `Success`, with 1.6 test USDC in treasury and 50,000 tokens of stock liquidity. Its finalize transaction is `0x27a9669cad5c9e2ebb077274b48a6a99dd8b18a8601450f2bb539e877ac35b83`. It is not NearHr and it is not surfaced on Builds. It is the live proof that the dual pool path works on chain.

On 25 December 2026, the live suite moved to Circle native test USDC at `0x036CbD53842c5426634e7929541eC2318f3dCF7e`. A new PairFactory at `0x7CeF7204a8190cf0265Cc32072196B98bAB4C7Db` was deployed, reusing the raise implementation, pool factory, policy registry, and compliance adapter. A fresh NearHr raise at `0x12c0EFAA0978831253c29aF9c9f1057307160352` and token at `0x09A19a3A48A2A1b79CB38a61b6925Cc6CBaf2BDf` were created through it. The earlier suite is preserved under `previousMockUsdc` in `contracts/deployments/base-sepolia.json`. It was archived, not erased.

The app now links the Circle faucet with an instruction to choose Base Sepolia, beside the existing test ETH faucet link. The Circle dollar is the issuer's test token with 6 decimals, so wallets and explorers label it as USDC. The mock dollar is retired from the live app, though Foundry tests still use a local MockUSDC helper.

Live NearHr terms: 100 test USDC soft cap, 800 test USDC hard cap, 30 day raise window, 3 day vote period, 30 percent quorum, 30 day milestone interval, and four proof gates. The raise is still Active. No pool exists yet; both pools open only when it finalizes. The deployer created the raise, so the founder wallet and factory treasury share one address. That address is excluded from voting and budget payments. A browser wallet founder demo should create a new raise; do not fake founder access.

## Live record

| Item | Address |
| --- | --- |
| PAIR v2 factory | `0x7CeF7204a8190cf0265Cc32072196B98bAB4C7Db` |
| Circle native test USDC | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| Test stock | `0xFb32E5fB733cf5E77C2e8c17de6Ccf08FA45A29b` |
| Pool factory | `0xBAcf124A70722B57b3a2bee69a6E2F4dBc69F660` |
| Raise implementation | `0xe212b00D741534067E26431c041270b0Ab12d6Ff` |
| Compliance adapter | `0x609a079C1912A0B6F8E05Bc8C06500a25005DDA2` |
| Policy registry | `0x0F6F5b81359d7B833FCA4d56d31edfb53535EB1C` |
| NearHr raise | `0x12c0EFAA0978831253c29aF9c9f1057307160352` |
| NearHr token | `0x09A19a3A48A2A1b79CB38a61b6925Cc6CBaf2BDf` |

The contracts pass 33 Foundry tests: 29 raise and factory tests plus 4 policy tests. The app passes 9 tests on a production build. The TypeScript check and the production build are clean. The live app is at https://pair-gilt.vercel.app, the docs are at https://pair-gilt.vercel.app/docs, and the source is at https://github.com/sugoidaowarrior/pair.

## What is still not solved

PAIR is a testnet build. No real funds move. The code has no external audit. The ragequit and TWAB logic is new and heavy; a formal invariant review and fuzzing pass should precede mainnet. The yield hook is off and its mock vault is not an audited vault. The compliance adapter is a stub, the stock is a mock, and the permissive policy registry is not a compliance system.

There are no external users. At mainnet a stock paired raise needs a legal wrapper, KYC at the edge, transfer restrictions, a real issuer, and counsel. The platform must not enable trading for US users. The Google OAuth callback is still unproven in production, the browser wallet is a testnet development wallet with its key in browser storage, and `npm audit` reports high severity findings through `@vercel/blob` that are not triaged. An unrelated RWA launchpad called Pair Protocol already uses the PAIR ticker on Robinhood Chain; the brand and ticker decision is still open. None of this is hidden in the docs.

## What did not change

Fixed supply of 1,000,000. Founder vesting. The LP lock. The room as the place where evidence lives. No platform KYC on testnet. The conviction that most launchpads optimize the sale while the real question is who can extract cash, when, under what proof, and who controls the reserve.

Version two keeps the stock pair and adds a USDC pool beside it. USDC is the reserve. Proof is the release mechanism. The holder has an exit that does not ask the founder.

## How to verify any raise

Open the app, read the docs, and inspect the contracts. Then ask five questions.

1. Can the founder take cash at close?
2. What proof unlocks each tranche?
3. Whose vote counts, and what happens after they sell?
4. What triggers the exit, and who can pull it?
5. What is fixed, and what is still a mainnet gate?

If the answer is "the founder gets the raise," you know what you are buying. If a founder will not answer those questions, the deck is doing the work the contract should do.

The detailed records are in `docs/verification.md`, `docs/contract-audit.md`, `docs/feature-audit.md`, and `contracts/deployments/base-sepolia.json`. The v1 reference deployment is preserved under `v1` in that deployment file, and legacy raises stay readable through the legacy route.

## The bar

Version one proved the model could exist on testnet. Version two makes the founder start at zero, ties every dollar to proof, gives the holder an exit, and keeps the stock pair honest as a mock.

The testnet is live. The first build is NearHr. The code is public. Read the contracts, then tell me what breaks.

Capital should follow evidence. Community should be the product. That is PAIR.

## Caption for X

PAIR v1 raised ETH and paired only with stock. PAIR v2 settles in USDC and is still stock paired: a USDC pool and a test stock pool open at finalize. Founder cash at close is 0 percent. Read the full rebuild. @buildonbase

https://pair-gilt.vercel.app

## Suggested image order

1. `00_x_banner_5x2.png` for the main post.
2. `01_v1.png` after the section on what version one was.
3. `02_six_holes.png` after the section on why it was rebuilt.
4. `03_dual_pool.png` after the section that says version two is still stock paired.
5. `04_proof.png` after the section on zero at close, evidence, and voting.
6. `05_exit.png` after the section on the exit and fixed supply.
7. `06_live.png` at the end with the live record and limits.

## Alt text for images

1. PAIR v1 to v2 banner. From v1 to v2, the full rebuild. Still stock paired, now dual pool. Founder cash at close is 0 percent, with 80 percent milestone treasury, 20 percent USDC pool, and a 50,000 token mock stock leg.
2. Card. Version one was stock paired on ETH. 1,000,000 fixed supply, 30 percent founder cash cap, 150,000 project tokens in one stock pool, and 31 contract tests.
3. Card. Six holes made the rebuild necessary: cash at close, a story milestone, sold out voting, an ETH treasury, no exit, and stock pair overload.
4. Card. Version two is still stock paired and now dual pool. 100,000 project tokens pair with 20 percent of accepted USDC in the USDC pool, and 50,000 project tokens pair with 50,000 mock NVDAc in the stock pool.
5. Card. Zero at close. Founder cash at close is 0 percent. 80 percent is a milestone treasury, 20 percent is the USDC pool leg, and four proof gates need a demo recording URI, commit hash, live URL, and invoice manifest. Vote weight is capped at 30 day TWAB.
6. Card. Exit and fixed supply. Two consecutive rejected milestones or 30 days with no proof freeze payouts and open an exact pro rata ragequit. Supply is fixed at 1,000,000 tokens.
7. Card. Read back onchain, still testnet. 33 Foundry tests, 9 app tests, both pools opened in a 2 test USDC proof raise, and the live NearHr raise is Active.
