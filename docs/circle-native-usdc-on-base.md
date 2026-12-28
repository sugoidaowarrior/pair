# PAIR settles in Circle native test USDC on Base Sepolia

*Research by Obadaini Philip*

PAIR v2 raises now settle in Circle's native test USDC on Base Sepolia. The app no longer uses its own mock dollar. The raise page, wallet page, new raise form, token studio, and docs now point to the Circle faucet, so a tester can get test USDC in a few clicks by choosing Base Sepolia.

The token address is `0x036CbD53842c5426634e7929541eC2318f3dCF7e`. It has 6 decimals and the symbol USDC. It is Circle's test token on Base Sepolia. It is not USDC on Arc, and it is not the old bridged USDbC token. Arc is a separate L1. Base has its own native USDC, and Circle's Base Sepolia token is the testnet version of that asset. Test USDC and test ETH have no real value. Do not send real funds.

## Why switch

A launchpad should not ask a judge, a founder, or an investor to trust a custom dollar contract when the real issuer already has a test token on the same network. Circle's Base Sepolia USDC is the canonical asset. Wallets recognize it. Block explorers label it. It matches the asset PAIR will use on Base mainnet at `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`. It removes one bespoke contract from the demo and replaces the app's own faucet button with the Circle faucet.

The cost is small. The stock side is still a mock NVDAc test asset behind a testnet compliance stub. Switching the settlement dollar does not make the stock real, does not make the raise a security, and does not move PAIR to mainnet.

## What is live now

A new PAIR v2 factory was deployed on Base Sepolia on December 25, 2026 at `0x7CeF7204a8190cf0265Cc32072196B98bAB4C7Db`. Its deployment transaction is `0x0e19a46ef39bf075b4d972148a44148c51103b662420bdf06afac0df0ce83e4b`.

A new NearHr raise was created through it at `0x12c0EFAA0978831253c29aF9c9f1057307160352`. The project token is `0x09A19a3A48A2A1b79CB38a61b6925Cc6CBaf2BDf`. The raise creation transaction is `0x5be29af7ce411992ec3239024ba7bddb6ffa40300f7c5f537f3daf3e3990f436` in block 76230351. The raise has a 100 USDC soft cap, an 800 USDC hard cap, and a deadline of January 23, 2027. It is active.

The factory and the raise both return `0x036CbD53842c5426634e7929541eC2318f3dCF7e` from `usdc()`. The factory `stockToken()` is `0xFb32E5fB733cf5E77C2e8c17de6Ccf08FA45A29b`. The raise holds 50,000 tokens of that test stock. The token supply reads back as 1,000,000. The compliance adapter, policy registry, pool factory, and raise implementation are reused from the prior suite. The yield vault stays at the zero address.

## How to get test USDC

1. Open `https://faucet.circle.com/`.
2. Choose Base Sepolia.
3. Paste the wallet address and claim the test USDC.
4. Get test ETH for gas from the Coinbase Developer faucet, linked beside the Circle link on the raise and wallet pages.

The Circle link now appears next to the Coinbase test ETH link on the raise page as "Get test USDC at the Circle faucet (choose Base Sepolia)". The wallet page, new raise form, token studio, and docs carry the same link. A browser check on the local production build confirmed the faucet link and the USDC balance label on the live NearHr raise page. The live docs page showed the Circle address. The raise page had no horizontal overflow at 800 px.

## What stayed the same

The v2 rules did not move. Total supply is fixed at 1,000,000. At finalize, 100,000 project tokens pair with 20 percent of accepted USDC in the USDC pool. A second pool pairs 50,000 project tokens with 50,000 mock test stock, and each pool has its own LP locker. The other 80 percent of accepted USDC becomes the milestone treasury. Founder cash at close is zero. Four proof gated tranches release only after a passed milestone vote. Voting uses capped 30 day TWAB weight, and the founder, treasury, pools, lockers, and zero address are excluded. The test stock stays a mock under `ComplianceAdapterStub` with mode `STOCK_PAIRED_TESTNET` and jurisdiction `TESTNET_ONLY`. A production ERC 3643 compatible adapter is still required before any stock paired mainnet raise.

One limit is unchanged: the new NearHr raise is still active, so its USDC pool and stock pool do not exist yet. Finalize opens them. The dual pool proof on the previous test USDC suite remains the live example of the finalize path, and the pool code is the same.

## Verification

The Foundry suite passes 33 tests. The app suite passes 9 tests on the production build. The TypeScript check and the production build are clean. The live docs page shows the new factory, Circle test USDC, the new test stock, the new NearHr raise, and the Circle faucet link. The production deployment is live at `https://pair-gilt.vercel.app`. The old suite remains readable in the deployment record under `previousMockUsdc`.

This is a testnet change. It swaps a mock dollar for Circle's native test USDC on Base Sepolia. It does not make the mock stock a real security, does not make the raise a compliant offering, and does not put real funds at risk.

## Caption for X

PAIR v2 raises now settle in Circle native test USDC on Base Sepolia. The Circle faucet link is live in the app. New factory and NearHr raise are live. 33 Foundry tests, 9 app tests. Testnet only. @buildonbase

https://pair-gilt.vercel.app

## Suggested image order

1. `00_x_banner_5x2.png` for the main post or the pinned reply.
2. `01_settlement.png` for the Circle native test USDC switch.
3. `02_live.png` for the new factory, NearHr raise, token, and test stock.
4. `03_faucet.png` for the Circle faucet steps.
5. `04_rules.png` for what did not change.
6. `05_verified.png` for the readback and test counts.
7. `06_testnet.png` for the mock stock and testnet caveat.

## Alt text for images

1. PAIR banner. A real test dollar. Circle native test USDC on Base Sepolia. Settlement asset USDC at 0x036CbD53842c5426634e7929541eC2318f3dCF7e.
2. Card. PAIR v2 raises settle in Circle native test USDC at 0x036CbD53842c5426634e7929541eC2318f3dCF7e on Base Sepolia. 6 decimals.
3. Card. New PAIR v2 factory 0x7CeF7204a8190cf0265Cc32072196B98bAB4C7Db and new NearHr raise 0x12c0EFAA0978831253c29aF9c9f1057307160352 are live. NearHr is active.
4. Card. Get test USDC at https://faucet.circle.com/ by choosing Base Sepolia. Four steps show how to claim test USDC and get test ETH.
5. Card. The rules did not move. Only the dollar did. 80 percent milestone treasury, 20 percent USDC pool, 100,000 project tokens for the USDC pool, 50,000 project tokens for the stock pool.
6. Card. Read back onchain. 33 Foundry tests, 9 app tests, 6 USDC decimals, NearHr active. Factory usdc and raise usdc both return the Circle USDC address.
7. Card. Testnet only. The stock stays mock. Mock NVDAc Test Stock behind ComplianceAdapterStub. NearHr is active. Pools open at finalize. Not mainnet. Not a real security.
