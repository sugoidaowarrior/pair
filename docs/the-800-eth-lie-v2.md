# The 800 ETH Lie: How to Fix Fundraising in One Raise

Founders can raise 800 ETH and take 800 ETH. Investors get a deck and a vesting chart. I built PAIR to make that structurally impossible. Version two goes further: the founder takes zero at close, and every dollar after that has to be earned with proof.

## You have seen this scene

You back a founder you believe in. The raise closes. The founder wallet gets a number you have never seen. Your side gets a token with a vesting chart. The product is still a promise.

I have watched this happen to good founders. They tell themselves it is just how fundraising works.

It is not. It is a design choice. And the design is broken in the place nobody wants to look: cash.

## The lie is not the raise. The lie is the cash.

Tokens and cash are different assets. A vesting chart locks tokens. It does not lock cash. A founder can raise 800 ETH, take 800 ETH as personal liquidity, and still hold 30 percent of the token supply with a 36 month linear release. Investors get two promises: the product will work, and the founder will not leave. The contract does not enforce either one.

Most tokenomics is engineered for launch day. Low float. High FDV. Emissions. Insider vesting. Liquidity mining. It answers one question: how do we create demand for the token?

It does not answer the question that decides whether the project survives: who can extract cash, when, under what proof, and who controls the reserve?

I got into token economics because I wanted to know why tokens with real technology still fail. The answer was not the technology. It was the order of liquidity. Insiders get exit liquidity before users get utility. The treasury holds the project token. Emissions reward mercenary capital. Governance follows the tokens that can be borrowed.

So I built PAIR. Then I found the holes in my own first version, and I rebuilt it.

## What version one got wrong

The first PAIR capped founder cash at 30 percent of the raise. Ten percent landed at close. Two more tranches followed milestone votes. The founder could not vote, could not receive a budget, and the rest of the treasury stayed in ETH for vendor spend.

That was better than handing over the raise. It was not good enough.

Ten percent at close is still cash for nothing. Three milestone gates leave too much room for a friendly vote on a vague deliverable. Voting weight based only on the original contribution lets someone sell every token and still control the treasury. A treasury in ETH is volatile. A founder who stops shipping has no automatic exit path. And a stock pair on testnet was a promise pretending to be a product.

Version two fixes the structure, not the copy.

## What PAIR version two does

PAIR is a launchpad for products that already work. V1 launches settle in USDC. The build is the pitch. The room is the evidence gate. Every backer gets a seat in the room with the founder.

1. **Founder cash starts at zero.** There is no founder withdraw function. At close the founder wallet receives 0 percent. The 80 percent of accepted USDC that becomes the milestone treasury unlocks in four equal tranches. Each tranche needs a passed holder vote tied to objective evidence. The vendor reimbursement cap constant is 0 bps in this deployment.
2. **The money is USDC.** Raise commitments are USDC with 6 decimals. The treasury is USDC. The USDC pool leg is 20 percent of accepted USDC. A second pool pairs 50,000 project tokens with 50,000 mock test stock. An optional ERC 4626 vault hook can route yield back into the treasury, and it is disabled by default on testnet.
3. **Control follows skin in the game.** Voting weight is `min(accepted USDC contribution, 30 day token TWAB converted at the final raise rate)`. A contributor who sells every token loses weight over the window. Flash bought tokens cannot spike weight because the contribution cap still binds. The founder, treasury, USDC pool, test stock pool, and both LP lockers are excluded. Voting is a simple Approve or Reject with a configurable quorum.
4. **Evidence comes before money.** A milestone proposal reverts unless all four fields are present: the demo recording URI from the token gated room, the commit hash, the live URL, and the invoice manifest. The event carries every field so the room and the voting screen render the evidence directly.
5. **Exit is built into block zero.** Two consecutive rejected milestones, or 30 days past a milestone deadline with no submitted proof, let anyone trigger the dead man's switch. Payouts freeze permanently. Eligible holders can burn their tokens and claim an exact pro rata share of the remaining treasury USDC.
6. **Supply is fixed forever.** One million tokens. No admin mint. No emissions. Founder tokens have a 12 month cliff and a 36 month linear release. Each pool LP has a 12 month cliff and a 12 month linear lock. An upfront IP fallback hash is stored at launch so a wind down has predefined terms.
7. **The room is not a perk.** The token gated room is where the founder posts the demo that unlocks the money. The door is a position check, not a platform KYC form.

## Why this is different from MetaDAO

MetaDAO is the closest model, and I am not going to misstate it. MetaDAO already locks 100 percent of raised USDC in an onchain treasury and gives the team a time based monthly budget allowance. It does not hand the founder the raise at close.

The difference is what unlocks the money, and what happens when governance fails.

| Area | MetaDAO | PAIR version two |
| --- | --- | --- |
| Cash release | Calendar based monthly allowance plus a reactive veto | Zero at close. Four proof gated tranches tied to evidence and an Approve or Reject vote |
| Decision layer | Conditional futarchy trading markets | Capped 30 day TWAB voting with a contribution cap and excluded insiders |
| Failure path | Ad hoc liquidation votes | Automatic dead man's switch after two rejections or 30 days past a milestone deadline, then atomic pro rata ragequit |
| Supply | Governance can mint | Hard fixed supply of 1,000,000, no admin mint, no emissions |
| Evidence | Separate governance forum | Token gated room wired as the mandatory demo and evidence gate |

MetaDAO locked the money on a calendar and asks traders to bet on whether to stop the spend. PAIR locks the money behind proof, puts the live demo inside the token gated room, caps supply forever, and builds the refund button into block zero.

Most launchpads optimize the sale. PAIR optimizes what happens after the money lands.

## Version one versus version two

| Area | Version one | Version two |
| --- | --- | --- |
| Settlement | Testnet ETH | USDC with 6 decimals |
| Founder cash | 10 percent at close, then two tranches, 30 percent lifetime cap | 0 percent at close, vendor cap constant 0 bps, four proof gated tranches |
| Milestones | Three gates, recipient and amount budget | Four gates with demo URI, commit hash, live URL, and invoice manifest |
| Voting | Original contribution weight | Capped 30 day TWAB and contribution cap, insiders excluded |
| Exit | None | Dead man's switch plus pro rata ragequit |
| Pair legs | Test stock NVDAc | Two pools at finalize: project token/USDC (100,000 tokens) and project token/test stock (50,000 tokens). The stock side is a mock test asset behind a testnet compliance stub |

## Where it stands

**Live on testnet.** USDC settlement, zero upfront founder cash, four proof gated tranches, capped TWAB voting, the dead man's switch, ragequit, and the optional ERC 4626 yield hook off by default. At finalize each raise seeds a project token/USDC pool with 100,000 tokens and 20 percent of accepted USDC, and a project token/test stock pool with 50,000 tokens and 50,000 mock stock.

**Mainnet gate.** The stock side is a testnet mock behind a permissive compliance stub. `mode()` returns `STOCK_PAIRED_TESTNET` and `jurisdiction()` returns `TESTNET_ONLY`. A production adapter compatible with ERC 3643, transfer restrictions, counsel, and a regulated stock leg have to exist before any stock paired mainnet raise. I will not fake KYC on testnet to make a chart look finished.

## What is not solved

PAIR is a testnet build on Base Sepolia. The first live build is NearHr. The contracts pass 33 Foundry tests: 29 raise and factory tests and 4 policy tests. The app passes 9 tests on a production build. The PAIR v2 factory and the NearHr raise are live on Base Sepolia, with a hard cap of 800 test USDC.

The yield hook is opt in and off. The compliance adapter is a stub. The stock side is a mock and a production adapter is still required before any stock paired mainnet raise. There are no external users. I am not claiming mainnet. I am claiming the model is real enough to test.

At mainnet, no KYC with real stock and financial rights is not viable. PAIR needs a legal wrapper, KYC, transfer restrictions, and a real issuer. That is the next problem, not a reason to pretend it is solved. The hard part is not the contract. The hard part is legal. A real stock has rights, transfer rules, and a regulated issuer.

## Two trade offs I will name

The ragequit payout uses the live eligible supply as its denominator. It starts at 500,000 tokens at finalize. Claims add to an account's eligible balance. Transfers move eligibility with the tokens. Tokens sent to the founder, treasury, raise, USDC pool, test stock pool, or either LP locker leave the eligible supply. That lets a secondary buyer inherit the exit right, and it stops excluded supply from diluting the pool. The invariant is tested: after a full exit, total eligible supply is 1 and treasury assets are 1 base unit of USDC.

The TWAB design stores a cumulative balance integral per account. Transfers update the sender and the receiver. Claims from the raise do not double count because the raise is an excluded address. This is more code than a static contribution check. It is the cost of making a sold out voter lose weight without letting a flash buyer spike it.

## How to check any raise

If you are a founder: ask whether you need a lump sum to feel safe. If you do, PAIR is not for you. If you can raise against evidence and let the cash follow the work, PAIR is built for you.

If you are an investor: stop asking for a deck. Ask five questions.

1. What is the founder upfront cash cap?
2. What asset holds the treasury, and who controls it?
3. How is voting weight protected from flash loans and sold out voters?
4. What triggers the automatic exit and ragequit button?
5. What proof is required before a single dollar moves?

If the answer is “the founder gets the raise,” you know what you are buying.

If founders will not answer those five questions, the deck is doing the work the contract should do.

That is not cynicism. It is the minimum bar.

## The bar

Most fundraising asks investors to trust a story.

PAIR asks them to inspect the build, hold the founder to zero at close, and approve every dollar against proof.

Capital should follow evidence.

Community should be the product.

That is PAIR.

The testnet is live. The first build is NearHr. The V2 code is public. Read the docs, then tell me what breaks.

## Caption for X

Founders can raise 800 ETH and take 800 ETH.

Investors get a deck and a vesting chart.

That is not fundraising. It is a transfer of trust.

PAIR version two gives the founder zero at close. The treasury is USDC. Four tranches unlock only after a demo recording, a commit hash, a live URL, an invoice manifest, and a holder vote. Voting weight is capped 30 day TWAB, so sold out voters lose weight and flash buyers cannot spike it. Two rejected milestones or 30 days past a milestone deadline freeze the money and open a pro rata ragequit.

No founder withdraw function. Fixed supply of 1,000,000. The refund button is in block zero.

Read it before you raise. Send it to one founder who is about to raise. Then tell me: would you raise with zero at close? @buildonbase
