# Verification

Run against the local production build on Base Sepolia read paths. The PAIR v2 suite was deployed after the test pass.

## Automated

```bash
npx tsc --noEmit
npm run build
npx next start -p 3002
npm run test:app
npm run test:contracts
```

Current result: `tsc --noEmit` exits 0, the production build succeeds, 9 app tests pass, and 33 contract tests pass (29 raise and factory tests, 4 policy tests).

## App suite coverage (9 tests)

1. Public routes and NearHr positioning: home, builds, the NearHr project page, proof research, documentation, sign in, and legal. The documentation assertion checks `The whole loop`, `V1 vs V2`, the MetaDAO correction, `ERC 3643`, `Base Sepolia`, `The room is wired to the money`, and `Research by Obadaini Philip`. The NearHr page renders the live PAIR v2 USDC raise.
2. Protected routes: dashboard, investor desk, room, token studio, wallet, and the raise page redirect without a session and open with one.
3. The live agents: project, handle, proof checks, signal checks, raise target, Ethos profile, and the server sent event stream.
4. The X binding API: anonymous and investor requests are rejected; a founder receives a challenge code.
5. The OAuth start route carries the chosen display name in the state cookie.
6. The investor dossier: every gate has a source, threshold, reason, detail, weight, and action; the Ethos source is a live link.
7. The agent refresh is not a public endpoint.
8. A room post written by one signed in user is readable by a second signed in user once both have a room access cookie. The room page shows the position gate without an access cookie and the full room with one.
9. The deployed PAIR v2 NearHr reads on Base Sepolia: factory mapping, token name, symbol, fixed supply, project token, hard cap of 800 test USDC, committed total bounded by the hard cap, state, founder, and a nonzero deadline. It also checks the test stock address on the factory and the raise, the 50,000 token stock pool allocation, the raise balance of 50,000 mock stock, and that both the factory and the raise point to Circle native test USDC at 0x036CbD53842c5426634e7929541eC2318f3dCF7e.

The CSP header and frame denial are asserted in the public routes test.

## Contract suite coverage (33 tests)

The 29 raise and factory tests cover:

1. Factory wiring and the zero upfront close.
2. The ABI has no founder withdraw function.
3. The full raise lifecycle across four milestone tranches with founder cash starting at zero.
4. The vendor reimbursement cap constant is 0 bps and no `withdrawFounder` function exists. The founder wallet holds 0 USDC at close.
5. The evidence gate reverts a milestone proposal when any of the four fields is empty: demo recording URI, commit hash, live URL, invoice manifest URI.
6. Voting weight is min(accepted contribution, 30 day TWAB) and excludes the founder, treasury, USDC pool, test stock pool, and both LP lockers.
7. A sold out voter loses weight over the window and a flash buy cannot spike weight.
8. The 30 percent quorum requirement in the test deployment and consecutive rejection behavior.
9. The yield vault toggle, share accounting, and yield routing back into the treasury and the ragequit pool, with the hook off by default.
10. The dead man's switch trigger on two consecutive rejections.
11. The dead man's switch trigger on a 30 day past due milestone deadline, and the revert on a premature trigger.
12. The spend freeze after liquidation.
13. The pro rata ragequit denominator using live eligible supply, no double claim, and dust safety.
14. The invariant that after a full exit total eligible supply is 1 and treasury assets are 1 USDC base unit.
15. Oversubscription pro rata refund liability and exact excess USDC refunds.
16. Soft cap failure refunds, fixed 1,000,000 supply, no mint path, founder 12 month cliff and 36 month linear vesting, LP 12 month cliff and 12 month linear lock, and the compliance adapter stub.
17. The stock pool receives 50,000 project tokens and 50,000 mock stock at finalize, swaps project token to stock, and its LP is locked in a second locker. Both pools and both lockers are excluded from voting.

The 4 policy tests cover an allowed pool, a blocked pool receiver, a blocked pool executor, and a blocked swap receiver.

## Not covered by automation

1. The NearHr raise has not been finalized, so its own stock pool is not open yet. The dual pool flow is proven live by the verification raise below. The NearHr screen was clicked through manually on the local production build at 800, 1440, and 390 widths: the USDC commit panel, milestone gates, pool section, test stock contract, and evidence gate rendered without horizontal overflow. Production was verified over HTTP.
2. The full Google OAuth callback in production is still unproven.
3. `npm audit` reports high severity findings through `@vercel/blob`. They are not triaged.
4. The Base Sepolia public RPC is flaky. Reads use a retry count and a 15 second timeout.
5. The ERC 4626 yield path is tested against `MockERC4626Vault`, not an audited mainnet vault.

## Live stock pool verification

A throwaway 2 USDC verification raise on the previous test USDC suite hit its hard cap and finalized on Base Sepolia. It is not NearHr and it is not surfaced on Builds. The current NearHr raise uses Circle native test USDC and remains in its raise phase; the dual pool code path is unchanged.

1. Raise: `0xeEc045b3c5b15D0Ef24300C3E41Ec9b8f1FdB60f`. Project token: `0xB05Eb0f783cB37350D90F3851146D0f3a83414AB`.
2. Create transaction: `0xb57f2376cf8e54a7ea2c2a47728bd9833beecdd73149144b34476c7be23bd25f`. Commit transactions: `0x45d7f35b92b096913fbe2fc60a8185ee6ed6bf16c698a9864b9c4da69103750c` and `0x833f7505426ed36d9623767bd48a49bdced4bb567b39536fb2bf223dcb592956`. Finalize transaction: `0x27a9669cad5c9e2ebb077274b48a6a99dd8b18a8601450f2bb539e877ac35b83`.
3. USDC pool: `0xc3037F466d3d04e1499C7C36B1B227E5d1f18E4c`. Reserves read back as 0.4 test USDC and 100,000 project tokens. Its LP locker is `0x536E7F055236064CCbb0f0877CfC00478ecEbC50`, holding the full LP supply.
4. Stock pool: `0x4c8A179720a36BC541c8833C4A38Fa27FC50eaB6`. Reserves read back as 50,000 project tokens and 50,000 mock NVDAc. Its LP locker is `0x9559ef461C2a22EEc819a83BDa45D3C0a311B0bb`, holding 50,000 stock pool LP tokens.
5. The stock locker token is the stock pool, its beneficiary is the treasury `0x509f19CD0Ca81Fa748AD6489a6E0Bb4720b11a91`, its cliff ends at `1829700877`, its vest ends at `1861236877`, and `releasable()` is 0.
6. The raise read back as state `Success`, `totalRaised` 2 USDC, `treasuryAssets` 1.6 USDC, and `stockLiquidity` 50,000 tokens. On that previous factory, `raiseCount()` was 2. The current factory has `raiseCount()` 1 and its NearHr raise remains state `Active`.

## Circle native test USDC switch check

The new factory and NearHr raise were opened on the local production build after the Circle USDC switch. The raise page rendered the link `Get test USDC at the Circle faucet (choose Base Sepolia)` with `href` `https://faucet.circle.com/`, the USDC balance label, and no horizontal overflow at 800 px. Production `/docs` returned 200 with the new factory, Circle USDC, test stock, NearHr raise, and Circle faucet link. The unauthenticated new raise route returned 307 to sign in.

## Prior manual browser checks

These checks were run on the v1 screens before the V2 upgrade and remain relevant to the shared shell:

1. A two person video room with synthetic media: camera tiles, shared screen stage, camera rail, and controls all rendered without collision.
2. The dashboard hero art at 800 px and 1440 px: the image occupies the right band and the action dock does not intersect it.
3. The X action buttons compute to terracotta, never white.
4. The documentation page at 1440 and 800: the hero, contents rail, tables, contracts, and track fit render without horizontal overflow.
5. The account avatar is clipped to a circle inside the account pill and the name remains readable at 800.

## Onchain state

The current PAIR v2 factory and NearHr raise were deployed on Base Sepolia on Dec 25, 2026 against Circle native test USDC. The compliance adapter, policy registry, pool factory, and raise implementation are reused from the prior suite.

1. Factory: `0x7CeF7204a8190cf0265Cc32072196B98bAB4C7Db`.
2. USDC: `0x036CbD53842c5426634e7929541eC2318f3dCF7e` (Circle native test USDC on Base Sepolia, funded by the Circle faucet).
3. Test stock: `0xFb32E5fB733cf5E77C2e8c17de6Ccf08FA45A29b`.
4. Pool factory: `0xBAcf124A70722B57b3a2bee69a6E2F4dBc69F660`.
5. Policy registry: `0x0F6F5b81359d7B833FCA4d56d31edfb53535EB1C`.
6. Raise implementation: `0xe212b00D741534067E26431c041270b0Ab12d6Ff`.
7. Compliance adapter: `0x609a079C1912A0B6F8E05Bc8C06500a25005DDA2`.
8. Live NearHr raise: `0x12c0EFAA0978831253c29aF9c9f1057307160352`.
9. Live NearHr token: `0x09A19a3A48A2A1b79CB38a61b6925Cc6CBaf2BDf`.

The NearHr raise is still in its raise phase. Both the USDC pool and the test stock pool are created when it finalizes.

The v1 reference deployment is recorded under `v1` in `contracts/deployments/base-sepolia.json`. The deploy transactions and the NearHr raise creation transaction are recorded in the same file.

Research by Obadaini Philip.
