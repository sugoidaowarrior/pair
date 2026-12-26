# Contract review

Scope: `contracts/src` at the working tree on branch `feat/pair-v2-architecture`. This is an internal review, not an external audit. The PAIR v2 suite was deployed to Base Sepolia after the test pass. The testnet contracts hold no real funds.

Version names: this upgrade is PAIR v2. Each v2 raise settles in test USDC and seeds a USDC pool and a test stock pool at finalize. The stock side is a mock test asset behind a permissive testnet compliance stub.

## Result

`npm run test:contracts` passes 33 of 33 tests: 29 in `contracts/test/Pair.t.sol` and 4 in `contracts/test/B20Policy.t.sol`. `forge build` succeeds with Solidity 0.8.24, optimizer 200, `via_ir = true`, and OpenZeppelin 5.1.0. The only remaining Forge lint warnings are `unsafe-typecast` in `PairPool.sol` and `environment-read-across-mutation` in `Pair.t.sol`. The production app builds and the app suite passes 9 of 9 tests.

## PAIR v2 controls

1. **Zero upfront founder cash.** There is no `withdrawFounder` function. At close the founder wallet receives 0 USDC. `VENDOR_REIMBURSEMENT_CAP_BPS` is 0. The vendor path is not enabled in this deployment.
2. **Four proof gated tranches.** `MILESTONE_COUNT` is 4. The treasury is 80 percent of accepted USDC, since `LIQUIDITY_USDC_BPS` is 2,000. Each tranche is `treasuryAssets / remaining tranches` and unlocks only after a passed milestone vote. At finalize the liquidity tokens split into a 100,000 token USDC pool and a 50,000 token test stock pool.
3. **Evidence gate.** `openMilestoneVote` reverts with `demo evidence`, `commit evidence`, `live evidence`, or `invoice evidence` when any of the four fields is empty or over 512 characters. `MilestoneProposed` carries every field.
4. **Capped TWAB voting.** `votingWeight(account)` is the minimum of the accepted USDC contribution and the 30 day token TWAB scaled by the final raise rate. Founder, treasury, raise, USDC pool, test stock pool, and both LP lockers are excluded. Checkpoints store a cumulative balance integral per account, fed by the token observer on every transfer.
5. **USDC treasury.** Settlement, refunds, tranche payouts, pool liquidity, and ragequit payouts are USDC with 6 decimals. The treasury is not denominated in ETH or in the project token.
6. **Optional ERC 4626 hook.** `vaultShares` tracks an opt in position. `_ensureLiquid()` redeems before payouts. `_treasuryAssets()` counts `previewRedeem(vaultShares)`. The default testnet deployment leaves the vault address at zero.
7. **Dead man's switch.** Two consecutive rejected milestones, or 30 days past a milestone deadline with no submitted proof, let anyone call the trigger. Liquidation freezes all later tranche payouts permanently.
8. **Pro rata ragequit.** Eligible holders burn tokens and receive `treasuryAssets * eligibleTokens / totalEligibleOutstanding`. The denominator is the live eligible supply. Claims, transfers, and sends to excluded addresses move the denominator with the tokens.
9. **Oversubscription.** `refundLiability` tracks excess commitments. `totalRaised` is capped at the hard cap. Excess USDC is claimable after finalize.
10. **Fixed supply and vesting.** 1,000,000 tokens. No mint function. Founder 300,000 with a 12 month cliff and a 36 month linear release. Liquidity 150,000: 100,000 to the USDC pool and 50,000 to the test stock pool, each LP locked 12 months then linear over 12 months. Treasury 50,000. Investors 500,000.
11. **Compliance boundary.** `ComplianceAdapterStub` has `mode()` returning `STOCK_PAIRED_TESTNET` and `jurisdiction()` returning `TESTNET_ONLY`. The raise does not call the adapter. Both pools check the permissive testnet policy registry, which is not a compliance system.
12. **Dual liquidity pools.** At finalize the raise creates a project token/USDC pool with 100,000 project tokens and 20 percent of accepted USDC, and a project token/test stock pool with 50,000 project tokens and 50,000 mock stock. Each pool has its own `LpLocker`; both pools and both lockers are excluded from voting.

## Test coverage map

The 29 raise and factory tests include:

1. `testFactoryWiringAndZeroUpfront`
2. `testNoFounderWithdrawFunction`
3. `testRaiseLifecycleAndMilestoneTranches`
4. `testMilestoneRequiresEvidence`
5. `testFounderTokenCliffAndVest`
6. `testVotingWeightCapsAndExclusions`
7. `testSoldOutVoterLosesWeightAndFlashBuyCannotSpike`
8. `testQuorumRequired`
9. `testDeadmanTriggersOnTwoRejectionsAndRagequit`
10. `testDeadmanTriggersOnOverdueDeadline`
11. `testRagequitBeforeLiquidationReverts`
12. `testOversubscriptionRefundsExactExcess`
13. `testSoftCapFailureRefund`
14. `testYieldVaultToggleAndYieldRouting`
15. `testLpCliffAndLinearRelease`
16. `testPoolSwapToUSDC`
17. `testSlippageReverts`
18. `testFixedSupplyAndNoMint`
19. `testCommitAndCloseGuards`
20. `testFinalizeBeforeCloseReverts`
21. `testClaimBeforeSuccessReverts`
22. `testClaimTwiceReverts`
23. `testRefundOnSuccessWithoutExcessReverts`
24. `testFounderOnlyVoteOpen`
25. `testVoteOpenTwiceReverts`
26. `testNoDoubleVote`
27. `testZeroCommitReverts`
28. `testCreatePastDeadlineReverts`
29. `testStockPoolSwapAndLock`

The 4 policy tests are `testAuthorizedPoolCanAddLiquidity`, `testPolicyBlocksThePoolAsExecutor`, `testPolicyBlocksThePoolAsReceiver`, and `testPolicyBlocksAnUnauthorizedReceiver`.

## Trade offs

1. **Ragequit denominator.** The denominator is live eligible supply, not the original investor allocation. That lets a buyer inherit the exit right and makes a seller lose it. The trade off is more state movement on every token transfer. `testDeadmanTriggersOnTwoRejectionsAndRagequit` proves the invariant that after a full exit total eligible supply is 1 and treasury assets are 1 USDC base unit.
2. **TWAB checkpointing.** Cumulative per account integrals cost more gas than a static contribution lookup. This is the price of making sold out voters lose weight while blocking flash bought weight. The contribution cap binds even if a flash buyer holds tokens across the window.
3. **Vendor reimbursement stays at 0.** The brief allowed 0 percent with a documented constant. `VENDOR_REIMBURSEMENT_CAP_BPS` is 0 and no vendor path is wired. Enabling it later needs a verified vendor registry and its own review.
4. **Yield is off.** The ERC 4626 hook is present and tested against `MockERC4626Vault`, a minimal mock that is not an audited vault and not an investment product. Do not enable it with real money without a vault review.
5. **The compliance adapter is a stub.** V2 raises seed a test stock pool with a mock asset, and the policy registry is a permissive testnet mock. A production ERC 3643 compatible adapter, transfer rules, counsel, and a regulated stock leg must exist before any stock paired mainnet raise.

## Deployment status

The PAIR v2 contracts are deployed on Base Sepolia. The current addresses are:

1. Factory: `0x7CeF7204a8190cf0265Cc32072196B98bAB4C7Db`.
2. USDC: `0x036CbD53842c5426634e7929541eC2318f3dCF7e` (Circle native test USDC on Base Sepolia).
3. Test stock: `0xFb32E5fB733cf5E77C2e8c17de6Ccf08FA45A29b`.
4. Pool factory: `0xBAcf124A70722B57b3a2bee69a6E2F4dBc69F660`.
5. Policy registry: `0x0F6F5b81359d7B833FCA4d56d31edfb53535EB1C`.
6. Raise implementation: `0xe212b00D741534067E26431c041270b0Ab12d6Ff`.
7. Compliance adapter: `0x609a079C1912A0B6F8E05Bc8C06500a25005DDA2`.
8. Live NearHr raise: `0x12c0EFAA0978831253c29aF9c9f1057307160352`.
9. Live NearHr token: `0x09A19a3A48A2A1b79CB38a61b6925Cc6CBaf2BDf`.

On the previous test USDC suite, a throwaway 2 USDC verification raise at `0xeEc045b3c5b15D0Ef24300C3E41Ec9b8f1FdB60f` finalized on Base Sepolia. Finalize transaction: `0x27a9669cad5c9e2ebb077274b48a6a99dd8b18a8601450f2bb539e877ac35b83`. The USDC pool holds 100,000 project tokens and 0.4 test USDC; the stock pool holds 50,000 project tokens and 50,000 mock NVDAc, with its LP in `0x9559ef461C2a22EEc819a83BDa45D3C0a311B0bb`. It is not a surfaced project.

The deploy transactions and the raise creation transaction are recorded in `contracts/deployments/base-sepolia.json`. The v1 reference deployment is preserved under `v1` in the same file. The redeploy commands are in `README.md`.

## Residual risks

1. No external audit.
2. Ragequit and TWAB logic is new and heavy. A formal invariant review and fuzzing pass should precede mainnet.
3. A buyer can acquire tokens and the exit right in the secondary pool. That is intended, but it means the exit right trades with the token.
4. Governance vote buying and collusion are not solved by TWAB.
5. The public Base Sepolia RPC is flaky. Reads use retries and a timeout.
6. The compliance boundary is honest only because it is a stub. Do not describe a stock paired raise as compliant.

Research by Obadaini Philip.
