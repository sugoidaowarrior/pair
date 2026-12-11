# Contract review

Scope: `contracts/src` at the current working tree, the deployed Base Sepolia factory `0x2ddda54a4c993cfEbe432c7da33Ee44d8e7807C2`, and the 26 tests in `contracts/test/Pair.t.sol` and `contracts/test/B20Policy.t.sol`. This is an internal review, not an external audit. The testnet contracts hold no real funds.

## Result

`npm run test:contracts` passes 26 of 26 tests. `forge build` succeeds. The contracts compile with Solidity 0.8.24 and use OpenZeppelin `SafeERC20` and `ReentrancyGuard`.

The source now contains the two fixes that were previously missing:

1. The pair LP is held by `LpLocker` for a 365 day cliff followed by a 365 day linear release. The treasury cannot release it early and can only take the vested amount.
2. `PairPool` checks the B20 policy registry for the sender, receiver, and executor scopes before a deposit, swap, or withdrawal. `PoolFactory` carries the registry address into every new pool.

The test suite proves both paths. Four B20 tests cover an allowed pool, a blocked pool receiver, a blocked pool executor, and a blocked swap receiver. One LP test proves that treasury release reverts before the cliff, is zero at the cliff, is about half at the midpoint, and is full at the end of the linear release.

## Deployment status

The deployed factory `0x2ddda54a4c993cfEbe432c7da33Ee44d8e7807C2` predates these changes. The existing NearHr raise, the PGC test raise, and their pools use the old implementation. The source is ready for a new factory deployment, but the live testnet demo has not been migrated. Setting `B20_POLICY_REGISTRY` is optional and zero on the testnet. On mainnet it must be the real policy registry, and the issuer or authorized participant must authorize the pool.

## Findings

### F1. Resolved in source: the pair liquidity is locked

`ProjectRaise.finalize` now adds liquidity to itself, creates an `LpLocker` for the treasury with a 365 day cliff and a 365 day linear release, and transfers every LP token into the locker. `LpLocker` has no owner and no early release path. `testLpCliffAndLinearRelease` proves the treasury cannot release before `cliffEnd`, receives zero at the cliff, about half at the midpoint, and the full amount at `vestEnd`.

Remaining risk: this is only true for raises created through a factory whose implementation includes `LpLocker`. The deployed factory does not. A migration means a new implementation, a new factory, and a new raise.

### F2. Resolved in source: the B20 policy is checked before value moves

`PairPool` reads the policy id from each token for three scopes: sender, receiver, and executor. It asks the registry `isAuthorized(policyId, account)` before `addLiquidity`, `removeLiquidity`, and `swapExactIn`. The pool checks itself as the token receiver, not only the LP recipient. That matters because the pool is the contract that holds the stock.

`B20Policy.t.sol` proves a valid pool can add liquidity, and a policy denial blocks the pool as receiver, the pool as executor, and an unauthorized swap receiver.

Remaining risk: the check is only as good as the registry and the issuer authorization. The testnet `MockStock` has no policy. Mainnet needs the real registry, a pool that the issuer allows, and a fallback path if the issuer changes the policy.

### F3. Medium: the token model differs from the initial PDF

The implementation uses a fixed supply of 1,000,000 tokens:

```
founder       300,000  30 percent
investors     500,000  50 percent
liquidity     150,000  15 percent
treasury       50,000   5 percent
```

The initial PDF models 22,831,050 tokens, with 30 percent founder, 15 percent investors, 25 percent project treasury, 20 percent platform custody reserve, and 10 percent community. The current contract is a simpler testnet model. It does not implement the platform reserve, the community allocation, or the 3 to 5 percent platform fee.

Recommendation: either treat the current model as an explicit testnet simplification in every document, or deploy the PDF model before making tokenomics claims. Do not mix the two cap tables in the same pitch.

### F4. Medium: the governance guardrails in the PDF are missing

The initial PDF specifies a 10 percent cap per wallet, a 20 percent quorum of invested tokens, and an exclusion for the founder and the treasury. The implementation uses the contribution as the vote weight, accepts any `quorumBps` from the factory, and does not exclude the founder or the treasury. A founder or treasury wallet that contributes can vote on its own milestone.

Recommendation: add the per wallet cap, enforce the quorum floor, and reject votes from the founder and treasury before mainnet. The current tests prove that a noncontributor cannot vote, but they do not prove the stronger exclusions.

### F5. Medium: the pool seed and the refund path do not match the PDF

The pool receives an arbitrary `stockLiquidity` supplied at creation. It does not calculate a 20 percent raise seed. `refund` is available only after a failed finalize. There is no preclose cancel or refund path.

Recommendation: define the seed in the contract, or label the current `stockLiquidity` as a testnet input. Add a cancel path with a clear state transition if the product requires refunds before the deadline.

### F6. Low: swaps have no deadline

`PairPool.swapExactIn` has a `minOut` but no transaction deadline. A pending swap can be held and executed later if the price moves. `minOut` limits the damage, but a deadline is the standard control.

Recommendation: add a `deadline` argument and revert when it has passed.

### F7. Informational: build metadata contains local paths

`forge build` warns that the Solidity metadata contains absolute filesystem paths. This does not affect runtime behavior, but it can reveal a local path in published artifacts. Clear the metadata or build with a clean path before verification.

## Positive controls

1. `commit`, `finalize`, `withdrawFounder`, `claimTokens`, `refund`, `finalizeMilestone`, and the pool actions are guarded by `nonReentrant`.
2. Token movement uses `SafeERC20`.
3. The hard cap, soft cap, deadline, state transitions, quorum, one vote per wallet, founder only actions, and stock custody are covered by tests.
4. The LP lock has no owner, no admin, and no early release.
5. The B20 preflight covers sender, receiver, and executor for both tokens. It is inert when the registry is zero.
6. The implementation is not upgradeable. A bug needs a new implementation and a migration, which is an honest constraint for a young system.

## Test gaps

There is no invariant or fuzz suite. There is no fork test against the real B20 policy. There is no test for founder or treasury voting, a per wallet cap, or a preclose refund. There is no external audit and no legal opinion. The current suite is a strong testnet suite, not a mainnet assurance package. The new contracts are not deployed to Base Sepolia yet.

## Verdict

The testnet loop is sound for a demo. The two highest technical gaps are fixed in source and covered by tests. Mainnet still needs the real registry, the issuer authorization, the token model decision, the governance guards, a legal wrapper, and an external audit. The deployed demo managed by the old factory should be migrated before any new raise is described as LP locked or policy checked.
