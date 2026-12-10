# Feature audit

This compares the initial research monograph and `docs/testnet_scope.md` with the current app at `https://pair-gilt.vercel.app` and the code in this repository. The PDF remains the design source. The app is the working testnet implementation.

## The loop that is live

1. The home page links to `/docs` and to the live NearHr build.
2. The builds page has one live build, NearHr.
3. The NearHr project page has Overview, Signal, Proof, Milestones, and Room tabs.
4. The raise page reads the live Base Sepolia raise, the soft cap, the hard cap, the deadline, the milestone gates, and the founder side.
5. The founder dashboard, investor desk, token studio, wallet, agents desk, and legal page load.
6. The room feed is shared through Vercel Blob. Two signed in production users posted and read each other's messages, and both joined the video room at the same time.
7. The room composer, evidence link field, post button, project tabs, and agent pages were exercised on production without an error boundary.

## PDF versus current implementation

| Area | Initial PDF | Current app | Status |
|---|---|---|---|
| Screens | Seven screens: Explore, Builds, Project, Room, Dashboard, Sign in, Design | Those screens plus docs, agents, investor desk, token studio, and wallet | Present, expanded |
| Room | Founder update, investor question, founder answer, system notice, pinned milestone | Shared feed, evidence link, video room, roster, chat, screen share controls | Shared feed and video verified |
| Room access | Investors only, server side position check | Any signed in Google account can open the room | Missing position gate |
| Contract deployment | Not deployed or audited | Deployed on Base Sepolia, 21 tests pass, internal review added | Testnet only |
| Token supply | 22,831,050 | 1,000,000 | Differs |
| Allocation | 30 percent founder, 15 percent investors, 25 percent treasury, 20 percent platform reserve, 10 percent community | 30 percent founder, 50 percent investors, 15 percent liquidity, 5 percent treasury | Differs |
| Founder lock | Three milestone unlocks | Three milestone unlocks of 100,000 tokens each | Present |
| Tranches | 30, 30, 20, 20 percent of the raise | 30 percent at close, then 30, 20, 20 percent by vote | Present |
| Vote guards | 10 percent wallet cap, 20 percent quorum, founder and treasury excluded | No wallet cap, configurable quorum, founder and treasury not excluded | Missing |
| Raise asset | Test USDC | Testnet ETH | Differs |
| Pair seed | 20 percent of the raise, LP locked 12 months | Arbitrary stock liquidity, LP sent to treasury with no lock | Missing |
| Platform fee | 3 to 5 percent | None | Missing |
| Stock policy | B20 `isAuthorized` preflight | No policy check; mock stock is a plain ERC20 | Missing for mainnet |
| Refund | Before close or after a failed minimum | Only after a failed finalize | Partial |
| Human panel | Human review flag | Agents and dossier, no human review flag | Missing |
| Traction | Three projects, 100 wallets | One live build, one active raise, zero external commitments | Early |
| Interface widths | 1440, 960, 860, 560 with no overflow | Same four widths pass; room composer stays inside the room shell | Verified |

## What this pass fixed

1. Added a shared room feed with a Vercel Blob store and a local in memory fallback.
2. Added an evidence link field to the composer and a visible evidence link on each post.
3. Added a two user room test to the app suite. The suite is now 9 tests.
4. Corrected the home page from the old empty floor to the live NearHr state and sent both build calls to `/builds/nearhr`.
5. Added the Docs link to the home navigation and footer.
6. Added the contract review in `docs/contract-audit.md`.

## What is still honestly missing

1. The contract token model is not the PDF model. The current cap table, the platform reserve, the community allocation, and the platform fee are not implemented.
2. The LP is not locked. The treasury can remove liquidity after finalize.
3. The B20 policy preflight is not implemented. The mainnet stock can block the pool.
4. The room does not check an onchain position before entry. Any signed in account can read and post.
5. The founder and treasury can vote if they contribute. There is no per wallet cap and no 20 percent quorum floor.
6. The raise is in testnet ETH, not test USDC.
7. The traction target of three projects and 100 wallets is not met. NearHr is the only surfaced build.

## Production verification

The following were exercised on `https://pair-gilt.vercel.app` on 10 December 2026:

1. Home page: Docs link and live build link present, no horizontal overflow.
2. Builds, NearHr project, docs, agents, room, raise, dashboard, investor desk, and token page: HTTP 200 and rendered without an application error.
3. Room: Production Alice and Production Bob both opened the room, saw the same shared posts, posted a message, and joined the video room. The host and guest both saw two participants in the room.
4. Widths: 1440, 960, 860, and 560 pixels passed with no horizontal overflow. The room composer bottom was inside the room shell bottom at every width.
5. API: `POST /api/rooms/<token>/posts` returned 201 and `GET` from a second session returned the same post. Unauthenticated access is rejected by the session guard.

The production OAuth start now reaches the Google account chooser with the production client. A full sign in was not completed because no credential was entered. The old redirect URI mismatch is no longer reproduced at the consent entry. The room feed, the two user chat, and the two person video room were verified with signed test sessions.
