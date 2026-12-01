# PAIR contracts

The Base Sepolia contract layer for PAIR.

## Model

Each raise deploys a project token with a fixed supply of 1,000,000. The split is founder 30%, investors 50%, liquidity 15%, and treasury 5%.

Founder tokens stay in the raise. Ten percent of the supply unlocks on each milestone vote, so the full 30% is only available after all three gates.

The raise releases the founder capital in four parts: 30% at close, then 30%, 20%, and 20% after the three milestone votes. Investors vote with the weight of their contribution, the quorum is 30% of the raise, and a milestone passes when yes beats no.

The project token and the test stock token form a constant product pool at 0.30% fee. The pool is created when the raise finalizes.

## Contracts

1. `PairFactory` deploys the project token, clones the raise, mints the test stock liquidity, and keeps the raise registry.
2. `ProjectRaise` holds the commitments, the milestone votes, the founder tranches, the token claims, and the pool creation.
3. `ProjectToken` is the fixed supply ERC20.
4. `PairPool` is the project and stock pool with its own LP token.
5. `PoolFactory` deploys the pool so the pool bytecode stays outside the raise.
6. `MockStock` is the test NVDAc token. It is not real equity.

## Tests

```bash
forge test
```

The suite covers the factory, the raise lifecycle, the pool swap, the refund path, the quorum, a rejected vote that can retry, the access controls, and the past deadline check. All 16 tests pass.

## Deploy to Base Sepolia

1. Put the deployer key in `contracts/.env`. The file is ignored.
2. Source it:

```bash
set -a
. ./.env
set +a
```

3. Deploy:

```bash
forge script script/Deploy.s.sol:Deploy --rpc-url base_sepolia --broadcast
```

4. Copy the `PAIR_FACTORY` address into the app as `NEXT_PUBLIC_PAIR_FACTORY`.
5. Restart the app. The founder intake creates a real raise, the builds page lists it, and the raise page handles commitments, finalization, claims, votes, and the pool link.

## Notes

The stock token is a test token on Base Sepolia. The real B20 stock is on Base mainnet. No real funds move on testnet, and the contracts have not had an external audit.
