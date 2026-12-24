# Zero at Close: PAIR v2 Is Live on Base Sepolia

*By Obadaini Philip*

PAIR version two is live on Base Sepolia. The founder takes 0 percent at close. The first raise is NearHr, a working HR payroll product with a live build and a token gated room. The raise has a 100 USDC soft cap and an 800 USDC hard cap.

I did not ship a new promise. I changed where the money sits and what has to happen before it moves.

## Six rules now live in the contracts

1. Founder cash at close is 0 percent. There is no founder withdraw function.
2. 80 percent of accepted USDC becomes a milestone treasury, split into four equal tranches. 20 percent becomes the pool leg at finalize.
3. A tranche unlocks only after a passed holder vote and a proposal carrying four evidence fields: the demo recording URI, the commit hash, the live URL, and the invoice manifest.
4. Voting weight is `min(accepted USDC, 30 day token TWAB at the final raise rate)`. The founder, factory treasury, raise, pool, LP locker, and zero address cannot vote.
5. Two consecutive rejected milestones or 30 days past a milestone deadline freeze the treasury and open a pro rata exit for eligible holders.
6. Supply is fixed at 1,000,000 tokens. No admin mint. No emissions.

Every one of those is contract code, not a policy page.

## The founder takes zero at close

Version one capped founder cash at 30 percent of the raise. Ten percent landed at close. Two more payments followed milestone votes. That cap was better than handing over the whole raise, but ten percent at close is still cash for nothing.

Version two removes the first payment and the cap logic around it. The founder wallet receives nothing at close. At finalize, 20 percent of accepted USDC is reserved for the pool and 80 percent becomes the milestone treasury. On a full 800 USDC NearHr raise, that is 160 USDC for liquidity and 640 USDC in treasury, split into four 160 USDC tranches.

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

Eligible holders can then burn their tokens and claim an exact pro rata share of the remaining treasury USDC. The denominator is live eligible supply, which starts at 500,000 tokens at finalize. Claims add to an account's eligible balance. Transfers move eligibility with the tokens. Tokens sent to the founder, treasury, raise, pool, or LP locker leave the eligible supply. That lets a secondary buyer inherit the exit right and stops excluded supply from diluting the pool.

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

The upgrade is PAIR v2. The live launch tier is tier V1, the USDC paired tier. The stock paired tier is tier V2 and it is roadmap only, behind an ERC 3643 compatible compliance adapter. The current adapter is a testnet stub and returns `USDC_ONLY_V1` and `TESTNET_ONLY`.

## What is live right now

| Item | Address |
| --- | --- |
| PAIR v2 factory | `0x291B89e9D6D5B3A5eb6295F945aEE4637bB42989` |
| Test USDC | `0xA759E74A4c38BCB3c407CC836bDE08cC03c2d302` |
| Pool factory | `0x7b169f953Ec3137EB69Ae6BC9120AAb42ffEB4E5` |
| Raise implementation | `0x5953fCE7e62F17a1495ea1F18431438D25F69e98` |
| Compliance adapter | `0x40b06A738D46988e1079474f473727e541BFE3E9` |
| NearHr raise | `0x8c3aE436e7f37C3472E98Cd6b1633157473AE87C` |
| NearHr token | `0xd8389263d84Ab6dbf6E0d69f1467462C7b2C4EB5` |

The NearHr raise runs for 30 days from deployment, with a 100 USDC soft cap, an 800 USDC hard cap, a 3 day vote period, a 30 percent quorum, and a 30 day milestone interval. The yield vault is set to the zero address, so the ERC 4626 hook is off.

The live app is at https://pair-gilt.vercel.app. The docs are at https://pair-gilt.vercel.app/docs. The NearHr raise page sits behind sign in.

One testnet detail: the deployer created the live raise, so the founder wallet and the factory treasury share an address. That address is excluded from voting and from budget payments.

## What is not solved

PAIR is a testnet build on Base Sepolia. The contracts pass 32 Foundry tests: 28 raise and factory tests plus 4 policy tests. The app passes 9 tests on a production build. There is no external audit.

The yield hook is off. The compliance adapter is a stub. The stock tier is roadmap. There are no external users. This is not mainnet, and I am not claiming it is.

At mainnet, real stock and financial rights need a legal wrapper, KYC, transfer restrictions, a real issuer, and counsel. That is the next hard problem, not a reason to pretend testnet is production. The hard part is not only the contract. The hard part is legal and operational.

## How to inspect any raise

Open the docs. Read the contracts. Ask five questions.

1. Can the founder take cash at close?
2. What proof unlocks each tranche?
3. Whose vote counts, and what happens after they sell?
4. What triggers the exit, and who can pull it?
5. What is fixed, and what is still roadmap?

If the answer is "the founder gets the raise," you know what you are buying.

If founders will not answer those questions, the deck is doing the work the contract should do.

## Zero at close is a line in the contract

Most fundraising asks investors to trust a story. PAIR asks them to inspect the build, hold the founder to zero at close, and approve every dollar against proof.

Capital should follow evidence. Community should be the product.

The testnet is live. The first build is NearHr. The code is public. Read it, then tell me what breaks.

## Caption for X

PAIR v2 is live on Base Sepolia.

The founder takes 0 percent at close. 80 percent of accepted USDC becomes a treasury split into four proof gated tranches. A tranche unlocks only after a demo recording, a commit hash, a live URL, an invoice manifest, and a holder vote.

Voting weight is capped 30 day TWAB, so sold out voters lose voice and flash buyers hit the contribution cap.

Two rejected milestones or 30 days past a milestone deadline freeze the treasury and open a pro rata exit.

1,000,000 fixed supply. No founder withdraw function. The first raise is NearHr.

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
