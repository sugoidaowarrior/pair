# PAIR contracts

The Base Sepolia contract layer for PAIR. This branch is the PAIR v2 architecture upgrade. Version names: the upgrade is PAIR v2. Each v2 raise settles in test USDC and, at finalize, seeds a USDC pool and a test stock pool. The stock side is a mock test asset behind a testnet compliance stub. The PAIR v2 suite is deployed on Base Sepolia.

## Model

Each raise deploys a project token with a fixed supply of 1,000,000. The split is founder 30%, investors 50%, liquidity 15%, and treasury 5%. There is no admin mint and no emissions.

Founder tokens stay in the raise. They have a 12 month cliff, then a 36 month linear release. No founder tokens unlock at close.

Founder cash starts at 0 percent. There is no founder withdraw function and `VENDOR_REIMBURSEMENT_CAP_BPS` is 0. The treasury is 80 percent of accepted USDC. It unlocks in four proof gated tranches, each released only after a passed milestone vote. Voting weight is `min(accepted USDC contribution, 30 day token TWAB at the final raise rate)`. The founder, treasury, raise, USDC pool, test stock pool, and both LP lockers are excluded.

A milestone proposal reverts unless the demo recording URI, commit hash, live URL, and invoice manifest URI are all present and at most 512 characters. Two consecutive rejected milestones, or 30 days past a milestone deadline with no proof, let anyone trigger the dead man's switch. Liquidation freezes payouts and opens an atomic pro rata ragequit.

At finalize the raise creates two constant product pools at a 0.30% fee: the project token with USDC, and the project token with the test stock. 100,000 project tokens and 20 percent of accepted USDC seed the USDC pool. 50,000 project tokens and 50,000 test stock seed the stock pool. Each pool's LP is held by its own `LpLocker` for a 12 month cliff followed by a 12 month linear release. `PairPool` checks the B20 policy registry for the sender, receiver, and executor before value moves. On this deployment the registry is `TestnetPolicyRegistry`, a permissive testnet mock, not a compliance system.

## Contracts

1. `Circle native test USDC`: 6 decimals on Base Sepolia, funded by the Circle faucet. Not real money. The Foundry suite still uses a local `MockUSDC` helper.
2. `MockERC4626Vault`: minimal ERC 4626 shaped mock for the optional yield hook. Not audited and not deployed by the default script.
3. `ComplianceAdapterStub`: `mode()` returns `STOCK_PAIRED_TESTNET` and `jurisdiction()` returns `TESTNET_ONLY`. It is a testnet stub, not a compliance system. A production ERC 3643 compatible adapter is still required before any stock paired mainnet raise.
4. `PairFactory`: deploys the project token, creates the shared `MockStock`, clones the raise, wires the pool factory, USDC, test stock, yield vault, and compliance adapter, and keeps the raise registry.
5. `ProjectRaise`: holds the commitments, oversubscription refund liability, milestone votes, tranche payouts, capped TWAB voting, dead man's switch, ragequit, and pool creation.
6. `ProjectToken`: the fixed supply ERC20 with the raise observer hook for TWAB checkpoints.
7. `PairPool`: a constant product pool for a project token and a paired token, with its own LP token. The raise creates one with USDC and one with the test stock.
8. `PoolFactory`: deploys both pools for a raise so the pool bytecode stays outside the raise.
9. `LpLocker`: holds each pool's LP and releases it on the cliff and linear schedule.
10. `MockStock`, `TestnetPolicyRegistry`, `IB20`: the mock test stock, the permissive testnet policy registry used by both pools, and the B20 policy interfaces.

## Tests

```bash
forge build
forge test
```

Current result: 33 tests pass. 29 are in `test/Pair.t.sol` and 4 are in `test/B20Policy.t.sol`.

The 29 raise and factory tests cover: factory wiring and the zero upfront close, no founder withdraw function, the four milestone lifecycle, the evidence gate, founder token cliff and vest, voting weight caps and exclusions, sold out voter weight and flash buy resistance, quorum, the dead man's switch on two rejections and on an overdue deadline, ragequit before liquidation, exact oversubscription refunds, soft cap failure refunds, the yield vault toggle and routing, LP cliff and release, the USDC pool swap, the stock pool swap and lock, slippage, fixed supply and no mint, commit and close guards, finalize and claim guards, founder only vote open, double vote and double open guards, zero commit, and past deadline creation.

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

The script deploys a local `MockUSDC` when `USDC` is empty. For the live Base Sepolia suite we pass `USDC=0x036CbD53842c5426634e7929541eC2318f3dCF7e` so the factory uses Circle native test USDC. The script deploys `ComplianceAdapterStub` when `COMPLIANCE_ADAPTER` is empty, `TestnetPolicyRegistry`, `PoolFactory(address(policyRegistry))`, the `ProjectRaise` implementation, and `PairFactory(implementation, poolFactory, treasury, usdc, yieldVault, complianceAdapter)`. The `PairFactory` constructor creates the shared `MockStock`. It does not deploy `MockERC4626Vault`. Leave `YIELD_VAULT` empty to keep the hook off. The script prints `USDC`, `STOCK_TOKEN`, `POLICY_REGISTRY`, `POOL_FACTORY`, `RAISE_IMPLEMENTATION`, `PAIR_FACTORY`, `COMPLIANCE_ADAPTER`, `YIELD_VAULT`, and `TREASURY`.

5. Copy the printed `PAIR_FACTORY` into the app as `NEXT_PUBLIC_PAIR_FACTORY` in `.env.local` and in Vercel. Redeploy the app.
6. Set any new test raise addresses in `lib/live-project.ts`.
7. Add `--verify` with a Basescan key if you want source verification.

## Deployed on Base Sepolia

The current app reads the PAIR v2 deployment:

```text
Factory              0x7CeF7204a8190cf0265Cc32072196B98bAB4C7Db
USDC                 0x036CbD53842c5426634e7929541eC2318f3dCF7e
Test stock           0xFb32E5fB733cf5E77C2e8c17de6Ccf08FA45A29b
Compliance adapter   0x609a079C1912A0B6F8E05Bc8C06500a25005DDA2
Policy registry      0x0F6F5b81359d7B833FCA4d56d31edfb53535EB1C
Yield vault          0x0000000000000000000000000000000000000000
Pool factory         0xBAcf124A70722B57b3a2bee69a6E2F4dBc69F660
Raise implementation 0xe212b00D741534067E26431c041270b0Ab12d6Ff
Live NearHr raise    0x12c0EFAA0978831253c29aF9c9f1057307160352
Live NearHr token    0x09A19a3A48A2A1b79CB38a61b6925Cc6CBaf2BDf
```

On the previous test USDC suite, a throwaway 2 USDC verification raise at `0xeEc045b3c5b15D0Ef24300C3E41Ec9b8f1FdB60f` finalized on Base Sepolia and opened both pools. Finalize transaction: `0x27a9669cad5c9e2ebb077274b48a6a99dd8b18a8601450f2bb539e877ac35b83`. The USDC pool is `0xc3037F466d3d04e1499C7C36B1B227E5d1f18E4c`; the stock pool is `0x4c8A179720a36BC541c8833C4A38Fa27FC50eaB6` with its LP in `0x9559ef461C2a22EEc819a83BDa45D3C0a311B0bb`. It is not a surfaced project.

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
