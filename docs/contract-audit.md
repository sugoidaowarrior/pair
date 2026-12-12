# Contract review

Scope: `contracts/src` at the current working tree, the current app factory `0xAf1a697229f4626CEfB75C5fe7151498c5935E05`, the previous cash capped factory `0x9aD36566DF9A2a550B868673EEc8b8acb05E8C1e`, the legacy factory `0x2ddda54a4c993cfEbe432c7da33Ee44d8e7807C2`, and the 31 tests in `contracts/test/Pair.t.sol` and `contracts/test/B20Policy.t.sol`. This is an internal review, not an external audit. The testnet contracts hold no real funds.

## Result

`npm run test:contracts` passes 31 of 31 tests. `forge build` succeeds. The contracts compile with Solidity 0.8.24 and use OpenZeppelin `SafeERC20` and `ReentrancyGuard`.

The source now contains the two fixes that were previously missing:

1. The pair LP is held by `LpLocker` for a 365 day cliff followed by a 365 day linear release. The treasury cannot release it early and can only take the vested amount.
2. `PairPool` checks the B20 policy registry for the sender, receiver, and executor scopes before a deposit, swap, or withdrawal. `PoolFactory` carries the registry address into every new pool.

The test suite proves both paths. Four B20 tests cover an allowed pool, a blocked pool receiver, a blocked pool executor, and a blocked swap receiver. One LP test proves that treasury release reverts before the cliff, is zero at the cliff, is about half at the midpoint, and is full at the end of the linear release.

## Deployment status

The new app factory is live and the site now points at it:

```
Policy registry   0x52D8def569965d6b7CB4D5C6EB46E2CAA28aAe18
Pool factory      0x9b80B3F1F196FB4b46dD203f07d327771fe7f899
Raise impl        0x260038CD031c9D91ed2cA991b5BA966F89B32df5
Pair factory      0xAf1a697229f4626CEfB75C5fe7151498c5935E05
Mock stock        0x0F1Ce13781C556c8E1bA6DbA2295e7F5c34496c4
Live NearHr raise 0x235b5B842A944527376eF57206bf11FF2C039efe
Live NearHr token 0x33123D13A4Ee156c3a3346F40727Ca733eaA0B8B
```

The previous cash capped suite remains on chain at factory `0x9aD36566DF9A2a550B868673EEc8b8acb05E8C1e` with the NearHr raise `0x3F437368fecB4c57Dd970a3F9C8b1b5bcFe6b46B`. The old factory `0x2ddda54a4c993cfEbe432c7da33Ee44d8e7807C2` and its NearHr and PGC raises remain on chain and are kept in the app as legacy links. The legacy raise is not LP locked and does not use the B20 registry. It is a read only historical reference, not the current app factory.

An earlier test raise was created, committed, and finalized on the prior suite:

```
Raise             0x5DE05119509DF104315aEF8Cf099bf62CdF31da9
Project token     0x5335864B871957fbe8241AdbB3B30050596FDDdb
Pool              0xD2B3BdBeE5948b7cfde388432dc748b688fDF42e
LP locker         0x0d31d201d5Bf478ED8C2151cA1e275B5CAbafDd3
```

The raise is in `Success`, the pool holds 150,000 project tokens and 1 stock token, and the locker holds the entire LP supply. `cliffEnd` is 1828541091 and `vestEnd` is 1860077091. `release` from the treasury before the cliff reverts with `locked`. The stock returns policy id 1 for all four scopes and the registry authorizes the pool. This proves the testnet policy path is live on the new test suite. The app now shows the new NearHr raise, while the old token, raise, and room links still work through the legacy map.

## Findings

### F1. Resolved in source: the pair liquidity is locked

`ProjectRaise.finalize` now adds liquidity to itself, creates an `LpLocker` for the treasury with a 365 day cliff and a 365 day linear release, and transfers every LP token into the locker. `LpLocker` has no owner and no early release path. `testLpCliffAndLinearRelease` proves the treasury cannot release before `cliffEnd`, receives zero at the cliff, about half at the midpoint, and the full amount at `vestEnd`.

Remaining risk: this is only true for raises created through the new factory. The old factory and its legacy raises are not LP locked. The app now uses the new factory for new raises and keeps the old links as historical references.

### F2. Resolved in source: the B20 policy is checked before value moves

`PairPool` reads the policy id from each token for three scopes: sender, receiver, and executor. It asks the registry `isAuthorized(policyId, account)` before `addLiquidity`, `removeLiquidity`, and `swapExactIn`. The pool checks itself as the token receiver, not only the LP recipient. That matters because the pool is the contract that holds the stock.

`B20Policy.t.sol` proves a valid pool can add liquidity, and a policy denial blocks the pool as receiver, the pool as executor, and an unauthorized swap receiver.

Remaining risk: the check is only as good as the registry and the issuer authorization. The testnet registry allows every account and the testnet stock returns fixed policy ids, so the path is exercised but not a real policy. Mainnet needs the real registry, a pool that the issuer allows, and a fallback path if the issuer changes the policy.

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

### F4. Partly resolved: the founder and treasury are excluded; the wallet cap and quorum floor are still missing

The implementation excludes the founder and treasury from milestone votes, which closes the self vote path. The initial PDF also specifies a 10 percent cap per wallet and a 20 percent quorum of invested tokens. The implementation uses the contribution as the vote weight and accepts any `quorumBps` from the factory. A founder or treasury wallet that contributes can no longer vote, but the per wallet cap and fixed 20 percent floor are still open.

Recommendation: add the per wallet cap and enforce the quorum floor before mainnet. The current tests prove a noncontributor and the founder cannot vote, but they do not prove a wallet cap.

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

There is no invariant or fuzz suite. There is no fork test against the real B20 policy. There is no test for a per wallet cap or a preclose refund. There is no external audit and no legal opinion. The current suite is a strong testnet suite, not a mainnet assurance package. The new test suite is deployed and the app is migrated; the old legacy raises remain on the old factory.

## Verdict

The testnet loop is sound for a demo. The two highest technical gaps are fixed in source, covered by tests, and exercised on a new Base Sepolia test raise. Mainnet still needs the real registry, the issuer authorization, the token model decision, the governance guards, a legal wrapper, and an external audit. The app now uses the new factory; the old raises remain as legacy references.
