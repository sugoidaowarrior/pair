# Zero at Close: PAIR v2 Is Live on Base Sepolia

*By Obadaini Philip*

PAIR version two is live on Base Sepolia. The founder takes 0 percent at close. The first raise is NearHr, a working HR payroll product with a live build and a token gated room. The raise has a 100 USDC soft cap and an 800 USDC hard cap.

I did not ship a new promise. I changed where the money sits and what has to happen before it moves.

I have never written the version one story. So before the new rules, here is what version one was, why I built it, and why I decided to rebuild it.

## What version one was

Version one was PAIR as a stock paired launchpad. The promise was simple: fund the build, price it in equity. A founder raised in testnet ETH on Base Sepolia. The project token did not pair with ETH. It paired with a stock token, a test asset modeled on NVDAc. At finalize, the pool held 150,000 project tokens and the stock leg, and LpLocker locked the LP for a 12 month cliff and a 12 month linear release. The raise money did not buy pool liquidity. Thirty percent was earmarked for the founder, and seventy percent formed the project treasury.

Supply was fixed at 1,000,000 tokens. Founder 30 percent, investors 50 percent, liquidity 15 percent, treasury 5 percent. Founder tokens had a 12 month cliff and a 36 month linear release. Founder cash was capped at 30 percent of the raise for life: 10 percent at close, 10 percent after milestone one, and 10 percent after milestone two. The rest stayed in an ETH treasury. The founder opened a milestone vote with a recipient, an amount, and a memo of up to 180 characters. Holders voted with the size of their original ETH contribution. Three milestone votes existed. The founder could not vote or receive a budget himself. Backers and the founder shared a token gated room. NearHr was the first build, and its test raise ran on that version too.

The contracts were live on Base Sepolia, with a browser wallet, a founder dashboard, an investor desk, and no platform KYC. It was a real testnet product. It was not the final design.

## Why I built version one

I built version one because I thought launchpads were pricing the wrong thing. A normal launch gives the founder ETH at close and gives the buyer a token whose only backing is the same founder's story. The token has no asset behind it except attention. If the founder sells, the buyer holds the story alone.

Stock pairing was my answer. Put a productive asset on the other side of the pool. Make the token trade against a stock instead of another volatile token or idle cash. Then add rules that force the founder to build: fixed supply, vesting, a 30 percent cash cap, milestone votes, and a room where backers can watch the work.

I still think the diagnosis was right. The first version made a launch feel closer to a company and further from a memecoin. It gave the founder a reason to show up in the room and gave holders a vote over spend. Version one started as a hackathon sprint. The scope was tight on purpose: one founder, one build, one raise, one room. I shipped it on Base Sepolia because a testnet build is the only honest way to test a model with no legal wrapper and no real stock. I wrote the contracts and the app. Then I went quiet about it.

## Why I rebuilt it as version two

I rebuilt PAIR after living with version one long enough to stop defending it. The parts I liked held up in the demo. The parts I had not solved were sitting in the contract.

Six problems mattered.

First, ten percent at close is still cash for nothing. A founder could call `withdrawFounder` the day the raise finalized and take 10 percent before shipping anything. The lifetime cap of 30 percent was better than an open wallet, but it still paid the founder to finish the raise, not to build. I do not want a version of PAIR where the raise itself is the product.

Second, a milestone vote is only as good as the evidence in front of the voter. Version one let the founder propose a recipient, an amount, and 180 characters of memo. The holder voted on a story. There was no demo recording, no commit hash, no live URL, and no invoice manifest attached to the release. A founder with a friendly holder group could pass a vague milestone and unlock another 10 percent. I can call that governance. I cannot call it proof.

Third, voting weight was the original ETH contribution forever. A holder could sell every token and keep the same vote. The person with the least skin in the game still controlled the treasury. That is the exact failure I wanted PAIR to avoid. I needed voting weight to fall when a holder sells, and I needed a flash loan or a short borrow not to spike it.

Fourth, the treasury was ETH. ETH is volatile, and the budget was denominated in ETH. A vendor invoice in dollars could move against the treasury before the vote closed. The pool leg was stock, not cash, so it could not act as a stable reserve. If a founder raised 800 ETH and spent six months building, the second tranche could be worth half the first in dollar terms for no reason connected to the work.

Fifth, there was no exit. If the founder stopped shipping, or if a vote failed, the ETH stayed in the contract. Holders could vote. They could not leave with their share. The only exit was to sell the token into the pool. The contract did not give them a refund button. In a system built to stop founder extraction, the holder had no automatic protection from a founder who simply stopped.

Sixth, the stock pair itself. On testnet it was a mock. On mainnet a stock pair is a securities question before it is a code question. It needs a regulated issuer, transfer restrictions, KYC, and counsel. Version one treated the pair as the identity of the product before those pieces existed. I was selling the most regulated part of the idea as the default. Version two does not pretend that is solved. The live tier pairs with USDC. The stock tier moves to tier V2, behind an ERC 3643 compatible compliance adapter, and the adapter is a stub on testnet.

Version one was a good sketch and a real testnet build. It was not the contract I want holding real money. Version two keeps the fixed supply, the founder vest, the LP lock, the room, and the idea of a launch against a real asset. It removes the upfront founder payment, moves the raise and treasury to USDC, turns milestones into proof gates, makes voting follow skin in the game, and builds the exit into block zero.

## Six rules now live in the contracts

1. Founder cash at close is 0 percent. There is no founder withdraw function.
2. 80 percent of accepted USDC becomes a milestone treasury, split into four equal tranches. 20 percent becomes the USDC pool leg at finalize, and 50,000 project tokens plus 50,000 mock test stock seed a second pool.
3. A tranche unlocks only after a passed holder vote and a proposal carrying four evidence fields: the demo recording URI, the commit hash, the live URL, and the invoice manifest.
4. Voting weight is `min(accepted USDC, 30 day token TWAB at the final raise rate)`. The founder, factory treasury, raise, USDC pool, test stock pool, both LP lockers, and zero address cannot vote.
5. Two consecutive rejected milestones or 30 days past a milestone deadline freeze the treasury and open a pro rata exit for eligible holders.
6. Supply is fixed at 1,000,000 tokens. No admin mint. No emissions.

Every one of those is contract code, not a policy page.

## The founder takes zero at close

Version two removes the first payment and all founder cash withdrawal logic. The founder wallet receives nothing at close. At finalize, 20 percent of accepted USDC is reserved for the pool and 80 percent becomes the milestone treasury. On a full 800 USDC NearHr raise, that is 160 USDC for liquidity and 640 USDC in treasury, split into four 160 USDC tranches.

The treasury is USDC, not ETH and not the project token. The vendor reimbursement cap constant is 0 bps in this deployment. If a later version enables it, reimbursement would pay approved vendors directly and never the founder wallet.

Each tranche needs a holder vote. Each proposal must carry the demo recording URI, the commit hash, the live URL, and the invoice manifest. The contracts reject a proposal that leaves any field empty. No calendar timer releases a dollar.

## Control follows skin in the game

Voting weight is capped time weighted average balance, measured in USDC units:

`voteWeight = min(accepted USDC, 30 day TWAB at the final raise rate)`

A contributor who sells every token sees their 30 day average fall to zero, and their voting weight falls with it. A flash borrower can hold a large balance for one block, but a 30 day average barely moves, and the original USDC contribution is a hard ceiling. The founder, factory treasury, raise, pool, LP locker, and zero address are excluded.

The vote is simple: Approve or Reject. Quorum is configurable and the live raise sets it at 30 percent. The point is not to make governance fancy. It is to stop someone who sold every token from deciding who gets the next tranche.

The TWAB design stores a cumulative balance integral per account. Transfers update the sender and the receiver. Tokens claimed from the raise do not double count because the raise is an excluded address. This is more code than a static contribution check. It is the cost of making a sold out voter lose weight without letting a flash buyer spike it.

## The exit opens before anyone needs it

Two events can trip the dead man's switch: two consecutive rejected milestones, or 30 days past a milestone deadline with no submitted proof. Anyone can trigger it. Once it trips, the state becomes Liquidated, the remaining tranches freeze, and payouts stop permanently.

Eligible holders can then burn their tokens and claim an exact pro rata share of the remaining treasury USDC. The denominator is live eligible supply, which starts at 500,000 tokens at finalize. Claims add to an account's eligible balance. Transfers move eligibility with the tokens. Tokens sent to the founder, treasury, raise, USDC pool, test stock pool, or either LP locker leave the eligible supply. That lets a secondary buyer inherit the exit right and stops excluded supply from diluting the pool.

The invariant is tested: after a full exit, total eligible supply is 1 and treasury assets are 1 base unit of USDC. No holder can claim more than the pool holds.

An exit right that only works when the founder agrees is not an exit. This one does not ask.

## Fixed supply, enforced time

Supply is fixed at 1,000,000 tokens at launch. Founder 30 percent, investors 50 percent, liquidity 15 percent, treasury 5 percent. There is no admin mint and there are no emissions.

Founder tokens have a 12 month cliff and then a 36 month linear release. At finalize, the 15 percent liquidity allocation and the USDC pool leg form the pool. The LP is held by LpLocker for a 12 month cliff and then a 12 month linear release. Treasury tokens do not vote. An upfront IP fallback hash is stored at launch so a wind down has terms fixed before any money moves.

The live raise has no pool and no LP before finalize. Do not call it LP locked. That only becomes true when the pool exists.

## The room is the evidence gate

One room per project. Access requires a wallet signature and a position check on Base Sepolia. The position can be a contribution, the founder address, or a project token balance. There is no platform KYC for founders or backers on testnet.

The room is not a community perk. It is where the founder posts the demo that unlocks the money. A milestone proposal must carry the demo recording URI from the room, the commit hash, the live URL, and the invoice manifest. Backers and the founder share video, screen share, and chat in the same room. The door checks a position, never an identity.

## A note on names

The old testnet build was PAIR v1. It was stock paired, settled in ETH, and paid founder cash at close. The rebuild is PAIR v2.

A v2 raise settles in test USDC. At finalize it seeds two pools: a project token/USDC pool with 100,000 tokens and 20 percent of accepted USDC, and a project token/test stock pool with 50,000 tokens and 50,000 mock stock. The stock side is a testnet mock behind a permissive compliance stub. The stub has mode `STOCK_PAIRED_TESTNET` and jurisdiction `TESTNET_ONLY`. A production adapter compatible with ERC 3643 is still required before any stock paired mainnet raise.

## What is live right now

| Item | Address |
| --- | --- |
| PAIR v2 factory | `0x7CeF7204a8190cf0265Cc32072196B98bAB4C7Db` |
| Circle native test USDC | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| Test stock | `0xFb32E5fB733cf5E77C2e8c17de6Ccf08FA45A29b` |
| Pool factory | `0xBAcf124A70722B57b3a2bee69a6E2F4dBc69F660` |
| Policy registry | `0x0F6F5b81359d7B833FCA4d56d31edfb53535EB1C` |
| Raise implementation | `0xe212b00D741534067E26431c041270b0Ab12d6Ff` |
| Compliance adapter | `0x609a079C1912A0B6F8E05Bc8C06500a25005DDA2` |
| NearHr raise | `0x12c0EFAA0978831253c29aF9c9f1057307160352` |
| NearHr token | `0x09A19a3A48A2A1b79CB38a61b6925Cc6CBaf2BDf` |

The NearHr raise runs for 30 days from deployment, with a 100 USDC soft cap, an 800 USDC hard cap, a 3 day vote period, a 30 percent quorum, and a 30 day milestone interval. The raise is still in its raise phase, so both pools open when it finalizes. The yield vault is set to the zero address, so the ERC 4626 hook is off.

The live app is at https://pair-gilt.vercel.app. The docs are at https://pair-gilt.vercel.app/docs. The NearHr raise page sits behind sign in.

One testnet detail: the deployer created the live raise, so the founder wallet and the factory treasury share an address. That address is excluded from voting and from budget payments.

## What is not solved

PAIR is a testnet build on Base Sepolia. The contracts pass 33 Foundry tests: 29 raise and factory tests plus 4 policy tests. The app passes 9 tests on a production build. There is no external audit.

The yield hook is off. The compliance adapter is a stub. The stock side is a mock and a production adapter is still required before any stock paired mainnet raise. There are no external users. This is not mainnet, and I am not claiming it is.

At mainnet, real stock and financial rights need a legal wrapper, KYC, transfer restrictions, a real issuer, and counsel. That is the next hard problem, not a reason to pretend testnet is production. The hard part is not only the contract. The hard part is legal and operational.

## How to inspect any raise

Open the docs. Read the contracts. Ask five questions.

1. Can the founder take cash at close?
2. What proof unlocks each tranche?
3. Whose vote counts, and what happens after they sell?
4. What triggers the exit, and who can pull it?
5. What is fixed, and what is still a mainnet gate?

If the answer is "the founder gets the raise," you know what you are buying.

If founders will not answer those questions, the deck is doing the work the contract should do.

## Zero at close is a line in the contract

Most fundraising asks investors to trust a story. PAIR asks them to inspect the build, hold the founder to zero at close, and approve every dollar against proof.

Capital should follow evidence. Community should be the product.

The testnet is live. The first build is NearHr. The code is public. Read it, then tell me what breaks.

## Caption for X

PAIR v2 is live on Base Sepolia.

Version one was a stock paired launchpad that raised ETH and capped founder cash at 30 percent. I never wrote it up. This piece does, and it explains the six problems that led to version two.

The founder takes 0 percent at close. 80 percent of accepted USDC becomes a treasury split into four proof gated tranches. A tranche unlocks only after a demo recording, a commit hash, a live URL, an invoice manifest, and a holder vote.

Voting weight is capped 30 day TWAB, so sold out voters lose voice and flash buyers hit the contribution cap.

Two rejected milestones or 30 days past a milestone deadline freeze the treasury and open a pro rata exit.

1,000,000 fixed supply. No founder withdraw function. At finalize the liquidity allocation seeds a USDC pool and a test stock pool. The first raise is NearHr.

Read the article, inspect the contracts, then tell me what breaks. @buildonbase

## Suggested image order

1. `00_x_banner_5x2.png` for the article header and X post.
2. `01_zero_at_close.png` after the section on founder cash.
3. `02_voice.png` after the section on capped TWAB voting.
4. `03_exit.png` after the section on the dead man's switch.
5. `04_supply.png` after the section on fixed supply and vesting.
6. `05_room.png` after the section on the evidence gate.
7. `06_live.png` at the end with the live addresses and raise terms.

## Alt text for images

* `00_x_banner_5x2.png`: PAIR v2 banner. Zero at close, proof unlocks the rest. Founder cash at close is 0 percent, with four proof gated tranches. Live on Base Sepolia.
* `01_zero_at_close.png`: The founder takes 0 percent at close. 80 percent of accepted USDC is a milestone treasury in four tranches, 20 percent is liquidity at finalize. Each tranche needs a demo recording URI, commit hash, live URL, invoice manifest, and a passed holder vote.
* `02_voice.png`: Capped 30 day TWAB voting. Vote weight is the minimum of accepted USDC and 30 day TWAB in USDC. Sold out voters lose weight and flash buyers hit the contribution cap. Insiders are excluded.
* `03_exit.png`: Dead man's switch. Two rejected milestones or 30 days past a milestone deadline freeze the treasury and open a pro rata exit for eligible holders.
* `04_supply.png`: Fixed supply of 1,000,000 tokens. Founder 30 percent, investors 50 percent, liquidity 15 percent, treasury 5 percent. Founder tokens have a 12 month cliff and 36 month linear release. LP has a 12 month cliff and 12 month linear lock.
* `05_room.png`: The token gated room as the evidence gate. A position check opens the door, not a platform KYC form. Demo recording URI, commit hash, live URL, and invoice manifest live with the milestone.
* `06_live.png`: Live Base Sepolia deployment. NearHr raise has a 100 USDC soft cap, 800 USDC hard cap, 30 day deadline, 3 day vote period, 30 percent quorum, 30 day milestone interval, and four proof gates. Factory, test USDC, raise, and token addresses included.
