# Feature audit

This compares the initial research monograph and `docs/testnet_scope.md` with the current app and the Base Sepolia deployment. The PDF remains the design source. The app is the working testnet implementation.

## The loop that is live

1. The home page links to `/docs` and to the live NearHr build.
2. The builds page has one live build, NearHr.
3. The NearHr project page has Overview, Signal, Proof, Milestones, and Room tabs.
4. The raise page reads the live Base Sepolia raise, the soft cap, the hard cap, the deadline, the milestone gates, and the founder side.
5. The founder dashboard, investor desk, token studio, wallet, agents desk, and legal page load.
6. The room feed is shared through Vercel Blob. The private room is now gated by a wallet signature and an onchain position.
7. The room composer, evidence link field, post button, project tabs, and agent pages were exercised without an error boundary.

## PDF versus current implementation

| Area | Initial PDF | Current app | Status |
|---|---|---|---|
| Screens | Seven screens: Explore, Builds, Project, Room, Dashboard, Sign in, Design | Those screens plus docs, agents, investor desk, token studio, and wallet | Present, expanded |
| Room | Founder update, investor question, founder answer, system notice, pinned milestone | Shared feed, evidence link, video room, roster, chat, screen share controls | Shared feed and video verified |
| Room access | Investors only, server side position check | Wallet signature plus contribution or token balance; founder address allowed | Implemented |
| Contract deployment | Not deployed or audited | Old factory is live; new source passes 26 tests; migration is pending | Testnet and source |
| Token supply | 22,831,050 | 1,000,000 | Differs |
| Allocation | 30 percent founder, 15 percent investors, 25 percent treasury, 20 percent platform reserve, 10 percent community | 30 percent founder, 50 percent investors, 15 percent liquidity, 5 percent treasury | Differs |
| Founder lock | Three milestone unlocks | Three milestone unlocks of 100,000 tokens each | Present |
| Tranches | 30, 30, 20, 20 percent of the raise | 30 percent at close, then 30, 20, 20 percent by vote | Present |
| Vote guards | 10 percent wallet cap, 20 percent quorum, founder and treasury excluded | No wallet cap, configurable quorum, founder and treasury not excluded | Missing |
| Raise asset | Test USDC | Testnet ETH | Differs |
| Pair seed | 20 percent of the raise, LP locked 12 months | Arbitrary stock liquidity, LP held by `LpLocker` with a 365 day cliff plus a 365 day linear release in the new source | Implemented in source, not deployed |
| Platform fee | 3 to 5 percent | None | Missing |
| Stock policy | B20 `isAuthorized` preflight | Registry checks for sender, receiver, and executor in the new source; testnet registry is zero | Implemented in source, mainnet config pending |
| Refund | Before close or after a failed minimum | Only after a failed finalize | Partial |
| Human panel | Human review flag | Agents and dossier, no human review flag | Missing |
| Traction | Three projects, 100 wallets | One live build, one active raise, zero external commitments | Early |
| Interface widths | 1440, 960, 860, 560 with no overflow | Same four widths pass; room composer stays inside the room shell | Verified |

## What this pass fixed

1. Added a shared room feed with a Vercel Blob store and a local in memory fallback.
2. Added an evidence link field to the composer and a visible evidence link on each post.
3. Added a two user room test to the app suite. The suite is now 9 tests.
4. Added the private room gate: a wallet signs a room message, the server verifies the signature, and the server reads the raise contribution, the founder address, or the project token balance on Base Sepolia.
5. Added `LpLocker` with a 365 day cliff followed by a 365 day linear release and changed `ProjectRaise.finalize` to lock the LP.
6. Added `IB20.sol`, policy preflight in `PairPool`, registry wiring in `PoolFactory`, and four B20 tests. The contract suite is now 26 tests.
7. Corrected the home page from the old empty floor to the live NearHr state and sent both build calls to `/builds/nearhr`.
8. Added the Docs link to the home navigation and footer.

## What is still honestly missing

1. The new factory and the new implementation are not deployed. The live NearHr and PGC raises still use the old factory, so the live pool is not LP locked and does not have the B20 registry.
2. The contract token model is not the PDF model. The current cap table, the platform reserve, the community allocation, and the platform fee are not implemented.
3. The founder and treasury can vote if they contribute. There is no 10 percent wallet cap and no 20 percent quorum floor.
4. The raise is in testnet ETH, not test USDC.
5. The human review flag is not implemented.
6. The traction target of three projects and 100 wallets is not met. NearHr is the only surfaced project.

## Verification

1. App suite: 9 tests pass. The gate page, a signed access cookie, shared room posts, and a second user read are covered.
2. Contract suite: 26 tests pass. The LP lock, allowed policy path, blocked pool receiver, blocked pool executor, and blocked swap receiver are covered.
3. Room gate: a generated wallet with a real PGC contribution signed the room message, the server verified it, and the local room page opened without the gate. A random wallet with no position was rejected with 403.
4. Room feed: before the gate was added, two users with access cookies posted and read each other's messages. The gate now wraps the same feed.
5. Video room: two users joined the same room and both saw two participants.
6. Production gate: a test session with no access cookie rendered the position gate for PGC. A signed access cookie rendered the full room.
7. API: a room post without an access cookie returned 403. A read with an access cookie returned 200.
8. Widths: 1440, 960, 860, and 560 pixels passed with no horizontal overflow.
9. Google OAuth start reaches the production account chooser. A full sign in was not completed because no credential was entered.
