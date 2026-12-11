# PAIR contracts

The Base Sepolia contract layer for PAIR.

## Model

Each raise deploys a project token with a fixed supply of 1,000,000. The split is founder 30%, investors 50%, liquidity 15%, and treasury 5%.

Founder tokens stay in the raise. Ten percent of the supply unlocks on each milestone vote, so the full 30% is only available after all three gates.

The raise releases the founder capital in four parts: 30% at close, then 30%, 20%, and 20% after the three milestone votes. Investors vote with the weight of their contribution, the quorum is 30% of the raise, and a milestone passes when yes beats no.

The project token and the test stock token form a constant product pool at 0.30% fee. The pool is created when the raise finalizes. The LP is held by `LpLocker` for a 365 day cliff followed by a 365 day linear release. `PairPool` checks the B20 policy registry for the sender, receiver, and executor before value moves.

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

The suite covers the factory, the raise lifecycle, the pool swap, the refund path, the quorum, a rejected vote that can retry, the access controls, the past deadline check, the LP cliff and linear release, and four B20 policy paths. All 26 tests pass.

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

## Deployed on Base Sepolia

Current app suite:

```text
Factory              0xC97F66f3E936AFD898fE8e706FCC63100a7409F1
Stock                0xd1650553a8Ca75b47E3FA4d8A1e75645cAC88Bf5
Pool factory         0xfB8fd8F713A7F9a2360A2a9F026b52396E7aC10c
Raise implementation 0x19047b48672D2a1311a3d4783f354b0CF607EC2d
Policy registry      0x52D8def569965d6b7CB4D5C6EB46E2CAA28aAe18
Live NearHr raise    0x683Af637178fd7Dc15d00E39eCb682D59322a202
Live NearHr token    0x9D91281b34d7afC83D52B7D46CefE732AFa4a584
Test raise           0x5DE05119509DF104315aEF8Cf099bf62CdF31da9
Test project token   0x5335864B871957fbe8241AdbB3B30050596FDDdb
Test pool            0xD2B3BdBeE5948b7cfde388432dc748b688fDF42e
Test LP locker       0x0d31d201d5Bf478ED8C2151cA1e275B5CAbafDd3
```

The old app suite is retained for the legacy links:

```text
Factory              0x2ddda54a4c993cfEbe432c7da33Ee44d8e7807C2
Stock                0x7b93F154EFAd6A1C4633c453daC2983e8d86adfb
Pool factory         0x7505f1c31d6da9642B10Db51199f605e17d379F6
Raise implementation 0x99618C80B8cA2b57349724c586cE8dd8015cacC1
NearHr raise         0x269ab61dCC2B58a70944B56563F9EfcA401f4019
NearHr token         0xcF7B7ce0B2f4a71e11f3dE9856401BAa3fd71e47
```

The machine readable record is in `deployments/base-sepolia.json`. The deployer key is not in the repo.

## Notes

The stock token is a test token on Base Sepolia. The real B20 stock is on Base mainnet. No real funds move on testnet, and the contracts have not had an external audit.
