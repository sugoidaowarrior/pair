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

Current result: `tsc --noEmit` exits 0, the production build succeeds, 9 app tests pass, and 32 contract tests pass (28 raise and factory tests, 4 policy tests).

## App suite coverage (9 tests)

1. Public routes and NearHr positioning: home, builds, the NearHr project page, proof research, documentation, sign in, and legal. The documentation assertion checks `The whole loop`, `V1 vs V2`, the MetaDAO correction, `ERC 3643`, `Base Sepolia`, `The room is wired to the money`, and `Research by Obadaini Philip`. The NearHr page renders the live PAIR v2 USDC raise.
2. Protected routes: dashboard, investor desk, room, token studio, wallet, and the raise page redirect without a session and open with one.
3. The live agents: project, handle, proof checks, signal checks, raise target, Ethos profile, and the server sent event stream.
4. The X binding API: anonymous and investor requests are rejected; a founder receives a challenge code.
5. The OAuth start route carries the chosen display name in the state cookie.
6. The investor dossier: every gate has a source, threshold, reason, detail, weight, and action; the Ethos source is a live link.
7. The agent refresh is not a public endpoint.
8. A room post written by one signed in user is readable by a second signed in user once both have a room access cookie. The room page shows the position gate without an access cookie and the full room with one.
9. The deployed PAIR v2 NearHr reads on Base Sepolia: factory mapping, token name, symbol, fixed supply, project token, hard cap of 800 test USDC, committed total bounded by the hard cap, state, founder, and a nonzero deadline.

The CSP header and frame denial are asserted in the public routes test.

## Contract suite coverage (32 tests)

The 28 raise and factory tests cover:

1. Factory wiring and the zero upfront close.
2. The ABI has no founder withdraw function.
3. The full raise lifecycle across four milestone tranches with founder cash starting at zero.
4. The vendor reimbursement cap constant is 0 bps and no `withdrawFounder` function exists. The founder wallet holds 0 USDC at close.
5. The evidence gate reverts a milestone proposal when any of the four fields is empty: demo recording URI, commit hash, live URL, invoice manifest URI.
6. Voting weight is min(accepted contribution, 30 day TWAB) and excludes the founder, treasury, pool, and LP locker.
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

The 4 policy tests cover an allowed pool, a blocked pool receiver, a blocked pool executor, and a blocked swap receiver.

## Not covered by automation

1. The live V2 NearHr raise is deployed, but the V2 raise screen has not been clicked through in a browser. It is verified by typecheck, production build, and app tests.
2. The full Google OAuth callback in production is still unproven.
3. `npm audit` reports high severity findings through `@vercel/blob`. They are not triaged.
4. The Base Sepolia public RPC is flaky. Reads use a retry count and a 15 second timeout.
5. The ERC 4626 yield path is tested against `MockERC4626Vault`, not an audited mainnet vault.

## Prior manual browser checks

These checks were run on the v1 screens before the V2 upgrade and remain relevant to the shared shell:

1. A two person video room with synthetic media: camera tiles, shared screen stage, camera rail, and controls all rendered without collision.
2. The dashboard hero art at 800 px and 1440 px: the image occupies the right band and the action dock does not intersect it.
3. The X action buttons compute to terracotta, never white.
4. The documentation page at 1440 and 800: the hero, contents rail, tables, contracts, and track fit render without horizontal overflow.
5. The account avatar is clipped to a circle inside the account pill and the name remains readable at 800.

## Onchain state

The PAIR v2 suite was deployed on Base Sepolia on Dec 24, 2026 after the test pass.

1. Factory: `0x291B89e9D6D5B3A5eb6295F945aEE4637bB42989`.
2. USDC: `0xA759E74A4c38BCB3c407CC836bDE08cC03c2d302`.
3. Pool factory: `0x7b169f953Ec3137EB69Ae6BC9120AAb42ffEB4E5`.
4. Raise implementation: `0x5953fCE7e62F17a1495ea1F18431438D25F69e98`.
5. Compliance adapter: `0x40b06A738D46988e1079474f473727e541BFE3E9`.
6. Live NearHr raise: `0x8c3aE436e7f37C3472E98Cd6b1633157473AE87C`.
7. Live NearHr token: `0xd8389263d84Ab6dbf6E0d69f1467462C7b2C4EB5`.

The v1 reference deployment is recorded under `v1` in `contracts/deployments/base-sepolia.json`. The deploy transactions and the NearHr raise creation transaction are recorded in the same file.

Research by Obadaini Philip.
