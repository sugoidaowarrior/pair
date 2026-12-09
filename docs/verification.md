# Verification

## Automated

Run against the local production build:

```bash
npm run test:app
npm run test:contracts
```

Current result: 7 app tests pass, 16 contract tests pass, and the production build passes.

The app suite covers:

1. Public routes: home, builds, the NearHr project page, proof research, sign in, and legal.
2. NearHr only: the builds page, project page, dashboard, investor desk, room, and token studio contain NearHr and do not contain Helio.
3. Protected routes: dashboard, investor desk, room, token studio, wallet, and the raise page redirect without a session and open with one.
4. The chosen display name: the sign in page has the name field; the Google start route stores it in the OAuth state cookie and cleans dashes.
5. The live agents: project, handle, proof checks, signal checks, raise target, Ethos profile, and the server sent event stream.
6. The investor dossier: every gate has a source, threshold, reason, detail, weight, and action; the Ethos source is a live link.
7. The X binding API: anonymous and investor requests are rejected; a founder receives a challenge code.
8. The deployed launchpad: factory mapping, token name, token symbol, fixed supply, project token, hard cap, committed total, state, founder, and deadline are read from Base Sepolia.

The contract suite covers the launchpad lifecycle:

1. Factory wiring and stock custody.
2. Raise, claim, refund, and milestone lifecycle.
3. Pool swap and liquidity.
4. Founder, investor, quorum, and deadline guards.
5. Vote retry after rejection.
6. Creation with a past deadline.

## Manual browser checks

1. A two person video room with synthetic media: camera tiles, shared screen stage, camera rail, and controls all rendered without collision.
2. The dashboard hero art at 800 px and 1440 px: the image now occupies the right band and the action dock does not intersect it.
3. The X action buttons compute to terracotta, never white.

## Gaps

1. No onchain token creation or commit was sent. The test wallet has no spendable gas and the live project must not be replaced.
2. The production Google OAuth callback is not registered on the Google client. Local sign in works; production room entry needs that external registration.

## Scope comparison

The project page, proof report, signal report, cap table, raise page, room, dashboard, agents, and testnet notice match the first loop in `docs/testnet_scope.md`. The old three project traction target is intentionally retired because NearHr is now the only live project.
