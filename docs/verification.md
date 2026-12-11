# Verification

## Automated

Run against the local production build:

```bash
npm run test:app
npm run test:contracts
```

Current result: 9 app tests pass, 26 contract tests pass, and the production build passes.

The app suite covers:

1. Public routes: home, builds, the NearHr project page, proof research, documentation, sign in, and legal.
2. NearHr only: the builds page, project page, dashboard, investor desk, room, and token studio contain NearHr and do not contain Helio.
3. Protected routes: dashboard, investor desk, room, token studio, wallet, and the raise page redirect without a session and open with one.
4. The chosen display name: the sign in page has the name field; the Google start route stores it in the OAuth state cookie and cleans dashes.
5. The live agents: project, handle, proof checks, signal checks, raise target, Ethos profile, and the server sent event stream.
6. The investor dossier: every gate has a source, threshold, reason, detail, weight, and action; the Ethos source is a live link.
7. The X binding API: anonymous and investor requests are rejected; a founder receives a challenge code.
8. The CSP header, frame denial, and the agent refresh gate.
9. A room post written by one signed in user is readable by a second signed in user once both have a room access cookie.
10. The room page shows the position gate without an access cookie and the full room with one.
11. The deployed launchpad: factory mapping, token name, token symbol, fixed supply, project token, hard cap, committed total, state, founder, and deadline are read from Base Sepolia.

The contract suite covers the launchpad lifecycle:

1. Factory wiring and stock custody.
2. Raise, claim, refund, and milestone lifecycle.
3. Pool swap and liquidity.
4. Founder, investor, quorum, and deadline guards.
5. Vote retry after rejection.
6. Creation with a past deadline.
7. A zero value commit is rejected.
8. A second claim is rejected.
9. A swap below the quoted output is rejected.
10. A founder cannot withdraw before success.
11. A second vote cannot open while one is already open.
12. The LP is held by `LpLocker`, cannot be released before the 365 day cliff, and releases linearly over the next 365 days.
13. An authorized B20 pool can add liquidity.
14. A B20 policy denial blocks the pool receiver.
15. A B20 policy denial blocks the pool executor.
16. A B20 policy denial blocks an unauthorized swap receiver.

## Manual browser checks

1. A two person video room with synthetic media: camera tiles, shared screen stage, camera rail, and controls all rendered without collision.
2. The dashboard hero art at 800 px and 1440 px: the image now occupies the right band and the action dock does not intersect it.
3. The X action buttons compute to terracotta, never white.
4. The documentation page at 1440 and 800: the hero, contents rail, tables, contracts, and track fit render without horizontal overflow.
5. The account avatar is clipped to a circle inside the account pill and the name remains readable at 800.

## Onchain smoke test

The browser wallet `0x6B65883Abb27f3f621449Cc0Cd302A864C443a00` created a live test raise through the app form on Base Sepolia.

1. Build: PAIR Gas Check / PGC.
2. Raise: `0x8B0aD0D35e5a722e4b5a5305c22711Ec3b96f490`.
3. Project token: `0x30C61CC0f82f94a8e9847469c926cb2f9292D406`.
4. Create transaction: `0x0d3bb3234f50c9d72cd216fe01748639b9d5eec2fb379f910cac3b3ad72c045c`, status true, gas used 916,032.
5. Commit: 0.00001 ETH through the live raise page. Transaction `0x1a821d33259a465cedd4b745c6becde3297ec3c66e4358a985c2a0e8c5cd6e4b`, status true, gas used 98,969.
6. Readback: totalRaised 0.00002 ETH, browser contribution 0.00001 ETH, deployer contribution 0.00001 ETH, state Active, founder is the browser wallet, project token map is correct, fixed supply is 1,000,000.
7. The live NearHr raise was not touched. The test raise is not listed on `/builds`; NearHr remains the only surfaced project.
8. Wallet balance after the two transactions: 0.00016283 ETH. The test draft was cleared from the browser.

## Gaps

1. The production OAuth start now reaches the Google account chooser with the production client. A full sign in was not completed because no credential was entered. The earlier `redirect_uri_mismatch` error is no longer reproduced at the consent entry.
2. A full raise finalize, claim, and milestone vote was not run against the live test raise because its deadline is in the future. Those paths are covered by the 26 contract tests.

## Scope comparison

The project page, proof report, signal report, cap table, raise page, room, dashboard, agents, and testnet notice match the first loop in `docs/testnet_scope.md`. The old three project traction target is intentionally retired because NearHr is now the only live project.
