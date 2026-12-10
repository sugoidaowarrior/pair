# Contract review

Scope: `contracts/src` at the current working tree, the deployed Base Sepolia factory `0x2ddda54a4c993cfEbe432c7da33Ee44d8e7807C2`, and the 21 test contract assertions in `contracts/test/Pair.t.sol`. This is an internal review, not an external audit. The testnet contracts hold no real funds.

## Result

`npm run test:contracts` passes 21 of 21 tests. `forge build` succeeds. The reviewed contracts compile with Solidity 0.8.24 and use OpenZeppelin `SafeERC20` and `ReentrancyGuard`.

The main economic paths are covered: factory wiring, the active raise, hard cap enforcement, the close tranche, three milestone votes, token claims, refunds on failure, pool swaps, slippage, quorum, double vote prevention, founder only actions, and a past deadline.

## Findings

### F1. High: the pair liquidity is not locked

`ProjectRaise.finalize` seeds the pool and sends the LP tokens to `treasury`:

```
pairPool.addLiquidity(amount0, amount1, treasury);
```

`PairPool` has no lock, cliff, or vesting. The treasury can call `removeLiquidity` immediately after finalize. That defeats the 12 month lock described in the initial PDF and removes the market floor the raise is supposed to create.

Recommendation: mint the LP position to a lock contract with a 12 month cliff and a public beneficiary. Add a test that a treasury withdrawal before the cliff reverts. The deployed NearHr raise will use the current implementation unless a new factory and implementation are deployed and the raise is migrated.

### F2. High for mainnet: the stock policy is not checked

`PairPool` moves the stock token with `safeTransfer` and `safeTransferFrom` only. It never calls the B20 `isAuthorized` policy on the stock or on the pool address. The testnet `MockStock` is an ordinary ERC20 with no policy. That is acceptable for a testnet demo, but it is not safe to point at a real B20 equity token.

Recommendation: add a policy adapter that checks the stock sender, receiver, and executor scopes before a deposit, swap, or remove. Add a fallback stock if the issuer blocks the pool. Do this before any mainnet deployment.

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
4. The implementation is not upgradeable. A bug needs a new implementation and a migration, which is an honest constraint for a young system.

## Test gaps

There is no invariant or fuzz suite. There is no fork test against the real B20 policy. There is no test for LP lock, founder or treasury voting, a per wallet cap, or a preclose refund. There is no external audit and no legal opinion. The current suite is a strong testnet suite, not a mainnet assurance package.

## Verdict

The tested testnet loop is sound for a demo. It is not ready for mainnet money. The LP lock and the B20 policy check are the two must fix items before any real stock is placed in a pool. The token model and governance findings need a product decision, not only a code patch.
