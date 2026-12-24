# Feature audit

This compares the research monograph, the v1 testnet launch, and the PAIR v2 architecture upgrade on branch `feat/pair-v2-architecture`. The PDF remains the design source. Version names: this upgrade is PAIR v2. The launch tiers are tier V1, USDC paired and the live target, and tier V2, stock paired and roadmap only.

## What is live today

1. The home page links to `/docs` and to the live NearHr build.
2. The builds page has one live build, NearHr.
3. The NearHr project page has Overview, Signal, Proof, Milestones, and Room tabs. It reads the live PAIR v2 USDC raise and labels the stock tier as roadmap work.
4. The raise page reads the live Base Sepolia v1 raise. A v1 raise renders through the legacy component. A v2 raise renders through the USDC component.
5. The founder dashboard, investor desk, token studio, wallet, agents desk, legal page, and docs page load.
6. The room feed is shared through Vercel Blob. The private room is gated by a wallet signature and an onchain position.
7. The PAIR v2 factory and NearHr raise are live on Base Sepolia. The contracts pass 32 Foundry tests and the app passes 9 tests.

## V1 reference versus the PAIR v2 upgrade

| Area | V1 reference | PAIR v2 |
| --- | --- | --- |
| Settlement | Testnet ETH | USDC with 6 decimals |
| Founder cash | 10 percent at close, 20 percent across two tranches, 30 percent lifetime cap | 0 percent at close. Vendor cap constant 0 bps. Four proof gated tranches of the 80 percent treasury |
| Milestones | Three gates with recipient and amount budget | Four gates with demo URI, commit hash, live URL, invoice manifest |
| Voting weight | Original contribution | min(accepted USDC contribution, 30 day TWAB at the raise rate) |
| Voting exclusions | Founder and treasury | Founder, treasury, raise, pool, and LP locker |
| Exit | None | Dead man's switch after two rejections or a 30 day idle deadline, then pro rata ragequit |
| Pair leg | Test stock NVDAc | USDC. Stock pairing is tier V2 roadmap work behind an ERC 3643 compatible adapter |
| Supply | 1,000,000 fixed | 1,000,000 fixed, no admin mint, no emissions |
| Yield | None | Optional ERC 4626 hook, off by default |
| Oversubscription | Cap enforcement only | Exact pro rata refund liability |
| Tests | 31 contract, 9 app | 32 contract, 9 app |

## What the upgrade fixed

1. Removed the 30 percent founder cash path. There is no founder withdraw function and the vendor cap constant is 0 bps.
2. Replaced ETH with USDC across settlement, treasury, pool liquidity, refunds, and ragequit.
3. Moved from original contribution voting to capped 30 day TWAB voting with a contribution cap and exclusions for founder, treasury, raise, pool, and LP locker.
4. Added the four field evidence gate and emits the fields for the room and voting dashboard.
5. Added the permissionless dead man's switch and atomic pro rata ragequit with a live eligible supply denominator.
6. Added exact pro rata oversubscription refunds.
7. Added the optional ERC 4626 hook and the compliance adapter stub. Both are off limits for real money.
8. Added a raise screen router so the deployed v1 raise stays readable while v2 raises use the new USDC interface.
9. Updated the app currency, labels, cap table copy, docs page, README, essay, and tests.

## What remains roadmap

1. An external audit and a mainnet deployment.
2. A production ERC 3643 compatible compliance adapter for stock paired raises. The stub returns `TESTNET_ONLY`.
3. An audited ERC 4626 vault. The hook stays off.
4. A legal wrapper, KYC at the edge, transfer restrictions, a real issuer, and counsel for mainnet.
5. A human decision on the PAIR ticker collision with Pair Protocol on Robinhood Chain. The repo, package names, and URLs were not renamed.

Research by Obadaini Philip.
