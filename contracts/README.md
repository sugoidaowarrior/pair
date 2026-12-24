# PAIR contracts

The Base Sepolia contract layer for PAIR. This branch is the PAIR v2 architecture upgrade. Version names: the upgrade is PAIR v2. The launch tiers are tier V1, USDC paired and the live target, and tier V2, stock paired and roadmap only. The PAIR v2 suite is deployed on Base Sepolia.

## Model

Each raise deploys a project token with a fixed supply of 1,000,000. The split is founder 30%, investors 50%, liquidity 15%, and treasury 5%. There is no admin mint and no emissions.

Founder tokens stay in the raise. They have a 12 month cliff, then a 36 month linear release. No founder tokens unlock at close.

Founder cash starts at 0 percent. There is no founder withdraw function and `VENDOR_REIMBURSEMENT_CAP_BPS` is 0. The treasury is 80 percent of accepted USDC. It unlocks in four proof gated tranches, each released only after a passed milestone vote. Voting weight is `min(accepted USDC contribution, 30 day token TWAB at the final raise rate)`. The founder, treasury, raise, pool, and LP locker are excluded.

A milestone proposal reverts unless the demo recording URI, commit hash, live URL, and invoice manifest URI are all present and at most 512 characters. Two consecutive rejected milestones, or 30 days past a milestone deadline with no proof, let anyone trigger the dead man's switch. Liquidation freezes payouts and opens an atomic pro rata ragequit.

The project token and USDC form a constant product pool at 0.30% fee. 20 percent of accepted USDC forms the pool leg. The pool is created when the raise finalizes. The LP is held by `LpLocker` for a 12 month cliff followed by a 12 month linear release. `PairPool` checks the B20 policy registry for the sender, receiver, and executor before value moves. The registry path is legacy stock tier infrastructure and is not used by USDC raises.

## Contracts

1. `MockUSDC`: 6 decimals, public faucet. A test settlement asset, not real USDC.
2. `MockERC4626Vault`: minimal ERC 4626 shaped mock for the optional yield hook. Not audited and not deployed by the default script.
3. `ComplianceAdapterStub`: returns `USDC_ONLY_V1` and `TESTNET_ONLY`. Stock pairing is tier V2 roadmap work.
4. `PairFactory`: deploys the project token, clones the raise, wires the pool factory, USDC, yield vault, and compliance adapter, and keeps the raise registry.
5. `ProjectRaise`: holds the commitments, oversubscription refund liability, milestone votes, tranche payouts, capped TWAB voting, dead man's switch, ragequit, and pool creation.
6. `ProjectToken`: the fixed supply ERC20 with the raise observer hook for TWAB checkpoints.
7. `PairPool`: the project and USDC pool with its own LP token.
8. `PoolFactory`: deploys the pool so the pool bytecode stays outside the raise.
9. `LpLocker`: holds the LP and releases it on the cliff and linear schedule.
10. `MockStock`, `TestnetPolicyRegistry`, `IB20`: stock tier infrastructure for the B20 policy tests.

## Tests

```bash
forge build
forge test
```

Current result: 32 tests pass. 28 are in `test/Pair.t.sol` and 4 are in `test/B20Policy.t.sol`.

The 28 raise and factory tests cover: factory wiring and the zero upfront close, no founder withdraw function, the four milestone lifecycle, the evidence gate, founder token cliff and vest, voting weight caps and exclusions, sold out voter weight and flash buy resistance, quorum, the dead man's switch on two rejections and on an overdue deadline, ragequit before liquidation, exact oversubscription refunds, soft cap failure refunds, the yield vault toggle and routing, LP cliff and release, the pool swap, slippage, fixed supply and no mint, commit and close guards, finalize and claim guards, founder only vote open, double vote and double open guards, zero commit, and past deadline creation.

The 4 policy tests cover an allowed pool, a blocked pool receiver, a blocked pool executor, and a blocked unauthorized receiver.

## Deploy to Base Sepolia

1. Put the deployer key in `contracts/.env`. The file is ignored.
2. Fill `PRIVATE_KEY` and `TREASURY`. `TREASURY` is the protocol treasury, not the founder wallet. If it is unset the script defaults to the deployer. Optional values: `USDC`, `YIELD_VAULT`, `COMPLIANCE_ADAPTER`.
3. Source it:

```bash
set -a
. ./.env
set +a
```

4. Deploy:

```bash
forge script script/Deploy.s.sol:Deploy --rpc-url base_sepolia --broadcast
```

The script deploys `MockUSDC` when `USDC` is empty, `ComplianceAdapterStub` when `COMPLIANCE_ADAPTER` is empty, `PoolFactory(address(0))`, the `ProjectRaise` implementation, and `PairFactory(implementation, poolFactory, treasury, usdc, yieldVault, complianceAdapter)`. It does not deploy `MockERC4626Vault`. Leave `YIELD_VAULT` empty to keep the hook off. The script prints `USDC`, `POOL_FACTORY`, `RAISE_IMPLEMENTATION`, `PAIR_FACTORY`, `COMPLIANCE_ADAPTER`, `YIELD_VAULT`, and `TREASURY`.

5. Copy the printed `PAIR_FACTORY` into the app as `NEXT_PUBLIC_PAIR_FACTORY` in `.env.local` and in Vercel. Redeploy the app.
6. Set any new test raise addresses in `lib/live-project.ts`.
7. Add `--verify` with a Basescan key if you want source verification.

## Deployed on Base Sepolia

The current app reads the PAIR v2 deployment:

```text
Factory              0x291B89e9D6D5B3A5eb6295F945aEE4637bB42989
USDC                 0xA759E74A4c38BCB3c407CC836bDE08cC03c2d302
Compliance adapter   0x40b06A738D46988e1079474f473727e541BFE3E9
Yield vault          0x0000000000000000000000000000000000000000
Pool factory         0x7b169f953Ec3137EB69Ae6BC9120AAb42ffEB4E5
Raise implementation 0x5953fCE7e62F17a1495ea1F18431438D25F69e98
Live NearHr raise    0x8c3aE436e7f37C3472E98Cd6b1633157473AE87C
Live NearHr token    0xd8389263d84Ab6dbf6E0d69f1467462C7b2C4EB5
```

The deployment transactions are recorded in `deployments/base-sepolia.json`. The v1 reference deployment is preserved under `v1` in the same file:

```text
Factory              0xAf1a697229f4626CEfB75C5fe7151498c5935E05
Stock                0x0F1Ce13781C556c8E1bA6DbA2295e7F5c34496c4
Pool factory         0x9b80B3F1F196FB4b46dD203f07d327771fe7f899
Raise implementation 0x260038CD031c9D91ed2cA991b5BA966F89B32df5
Live NearHr raise    0x235b5B842A944527376eF57206bf11FF2C039efe
Live NearHr token    0x33123D13A4Ee156c3a3346F40727Ca733eaA0B8B
```

Legacy links kept for older rooms:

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

The testnet assets have no value. The contracts have not had an external audit. The compliance adapter is a stub. The yield hook is off by default. Mainnet needs counsel, a legal wrapper, transfer restrictions, and a real issuer.

Research by Obadaini Philip.
