# PAIR contracts

The Base Sepolia contract layer for PAIR.

## Model

Each raise deploys a project token with a fixed supply of 1,000,000. The split is founder 30%, investors 50%, liquidity 15%, and treasury 5%.

Founder tokens stay in the raise. They have a 12 month cliff, then a 36 month linear release. No founder tokens unlock at close. Milestone votes control founder cash and project budgets, not the token vest.

Founder cash is capped at 30% of the raise: 10% at close, 10% after milestone 1, and 10% after milestone 2. The other 70% stays in the project treasury. Each milestone vote can attach a vendor budget and memo. The budget can only be paid to a vendor or project wallet, never to the founder wallet. Investors vote with the weight of their contribution, the quorum is 30% of the raise, and a milestone passes when yes beats no.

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

The suite covers the factory, the raise lifecycle, the founder cash cap, the project treasury budget vote, the founder token cliff and linear vest, the pool swap, the refund path, the quorum, a rejected vote that can retry, the access controls, the past deadline check, the LP cliff and linear release, and four B20 policy paths. All 31 tests pass.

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
Factory              0xAf1a697229f4626CEfB75C5fe7151498c5935E05
Stock                0x0F1Ce13781C556c8E1bA6DbA2295e7F5c34496c4
Pool factory         0x9b80B3F1F196FB4b46dD203f07d327771fe7f899
Raise implementation 0x260038CD031c9D91ed2cA991b5BA966F89B32df5
Policy registry      0x52D8def569965d6b7CB4D5C6EB46E2CAA28aAe18
Live NearHr raise    0x235b5B842A944527376eF57206bf11FF2C039efe
Live NearHr token    0x33123D13A4Ee156c3a3346F40727Ca733eaA0B8B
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
