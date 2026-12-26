# PAIR

Fund the build. Price it in equity.

PAIR is a launchpad for products that already work. V2 raises settle in USDC, pay the founder zero cash at close, unlock four milestone tranches only after founder evidence and a holder vote, and arm a dead man's switch with a pro rata ragequit from block zero. Every investor gets a seat in the token gated room with the founder.

Docs: https://pair-gilt.vercel.app/docs

> MetaDAO locked the money on a calendar and asks traders to bet on whether to stop the spend. PAIR locks the money behind proof, puts the live demo inside the token gated room, caps supply forever, and builds the refund button into block zero.

## Status

Testnet first. Base Sepolia. No KYC on testnet. The mainnet path is documented but not live.

Version names: this upgrade is PAIR v2. A live v2 raise settles in test USDC and, at finalize, seeds a USDC pool and a test stock pool. The stock side is a testnet mock behind a compliance adapter stub.

The PAIR v2 contract architecture is complete and deployed on Base Sepolia: USDC settlement, zero upfront founder cash, four proof gated tranches, capped 30 day TWAB voting, a permissionless dead man's switch, and an atomic pro rata ragequit. The V2 contracts pass 33 Foundry tests and the app passes 9 tests on a production build.

The PAIR v2 suite is deployed on Base Sepolia. The factory is `0x7CeF7204a8190cf0265Cc32072196B98bAB4C7Db`, the settlement asset is `0x036CbD53842c5426634e7929541eC2318f3dCF7e`, the test stock is `0xFb32E5fB733cf5E77C2e8c17de6Ccf08FA45A29b`, and the live NearHr raise is `0x12c0EFAA0978831253c29aF9c9f1057307160352` with token `0x09A19a3A48A2A1b79CB38a61b6925Cc6CBaf2BDf`. The test stock is a mock with no claim on any real security and the compliance adapter is a testnet stub. The hard cap is 800 test USDC. The v1 reference deployment is preserved in `contracts/deployments/base-sepolia.json`.

On the previous test USDC suite, the stock pool flow was verified live by a throwaway 2 USDC raise at `0xeEc045b3c5b15D0Ef24300C3E41Ec9b8f1FdB60f`. Its finalize transaction is `0x27a9669cad5c9e2ebb077274b48a6a99dd8b18a8601450f2bb539e877ac35b83`. Both pools opened: the USDC pool holds 100,000 project tokens and 0.4 test USDC, and the stock pool holds 50,000 project tokens and 50,000 mock NVDAc. The raise is not a surfaced project.

## Screens

All screens are from Base Sepolia. Test assets only. Live site: https://pair-gilt.vercel.app

<table>
  <tr>
    <td width="50%"><img src="docs/images/landing.png" alt="PAIR landing page" /><br /><sub>The landing.</sub></td>
    <td width="50%"><img src="docs/images/builds.png" alt="PAIR builds page" /><br /><sub>Builds and the live NearHr project.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/nearhr-project.png" alt="NearHr project page" /><br /><sub>The NearHr project.</sub></td>
    <td><img src="docs/images/nearhr-proof.png" alt="Investor proof dossier" /><br /><sub>The investor proof dossier.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/founder-dashboard.png" alt="Founder dashboard" /><br /><sub>The founder dashboard.</sub></td>
    <td><img src="docs/images/investor-desk.png" alt="Investor desk" /><br /><sub>The investor desk.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/nearhr-room.png" alt="NearHr investor room" /><br /><sub>The investor room.</sub></td>
    <td><img src="docs/images/nearhr-raise.png" alt="NearHr live raise" /><br /><sub>The live raise.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/token-studio.png" alt="Token studio" /><br /><sub>The token studio.</sub></td>
    <td><img src="docs/images/proof-research.png" alt="Proof research desk" /><br /><sub>The proof research desk.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/documentation.png" alt="PAIR documentation page" /><br /><sub>The documentation page.</sub></td>
    <td></td>
  </tr>
</table>

## V1 vs V2

| Area | V1 reference | V2 architecture |
| --- | --- | --- |
| Settlement | Testnet ETH | USDC with 6 decimals |
| Founder cash | 10 percent at close, then two milestone tranches, 30 percent lifetime cap | 0 percent at close. Vendor reimbursement cap constant is 0 bps. Four proof gated tranches of the 80 percent treasury |
| Milestones | Three gates with a recipient and amount budget vote | Four gates with mandatory demo URI, commit hash, live URL, and invoice manifest |
| Voting | Original contribution weight | min(accepted USDC contribution, 30 day token TWAB converted at the final raise rate) |
| Exit | No automatic exit | Permissionless dead man's switch after two rejections or 30 days past a milestone deadline, then atomic pro rata ragequit |
| Treasury | ETH | USDC with an optional ERC 4626 yield hook, disabled by default on testnet |
| Pair legs | Test stock NVDAc | Two pools: project token/USDC (100,000 tokens) and project token/test stock (50,000 tokens). The stock side is a mock test asset behind a testnet compliance stub |
| Oversubscription | Cap enforcement only | Exact pro rata refund liability, claimable after finalize |
| Supply | 1,000,000 fixed | 1,000,000 fixed. No admin mint, no emissions |

## What is in this repo

1. `app/` is the Next.js app: landing, builds, the NearHr project, sign in, the role selection, the investor room, the founder dashboard, the founder intake, the documentation page, and the legal page.
2. `components/` and `lib/` hold the interface, the signed session, the role model, the raise router, the v2 raise screen, and the Google OAuth route.
3. `design/` holds the light UI prototype and the screens.
4. `research/` and `public/research/PAIR_Research_Monograph.pdf` hold the research monograph.
5. `spikes/nvdac/` probes the NVDAc secondary transfer policy for the stock leg research.
6. `docs/` holds the testnet scope, the contract review, the feature audit, the verification record, the hackathon packet, and the essay.
7. `contracts/` is the Foundry project: the USDC mock, the ERC 4626 mock vault, the compliance adapter stub, the project token, the raise, the factory, the pool, the test stock, the LP locker, the B20 policy adapter, and 33 tests.

## Stack

Next.js 16, React 19, TypeScript, CSS, `jose` for the signed session cookie, `viem` for the testnet wallet and the live contracts, and Foundry with Solidity 0.8.24 for the contracts. Auth is Google OAuth 2.0 with PKCE. The session is a signed JWT cookie that carries the role; there is no user database. The contract layer is in `contracts/`.

## Run the app

```bash
npm install
cp .env.example .env.local
openssl rand -base64 32
```

Put the generated value in `AUTH_SECRET` in `.env.local`. Set `APP_URL` to the URL you run, for example `http://localhost:3000`.

Then:

```bash
npm run dev
```

The landing is at `http://localhost:3000`. The builds page, the NearHr project, the docs page, and the legal page are public. The investor room, the token studio, and the founder dashboard need a session.

To run the tests against a production build:

```bash
npm run build
npx next start -p 3002
npm run test:app
npm run test:contracts
```

The app suite reads `SMOKE_BASE_URL` and defaults to `http://localhost:3002`. The contract suite uses Foundry. The current record is 9 app tests and 33 contract tests (29 raise and factory tests, 4 policy tests).

## V2 contracts

Contract constants:

1. Total supply is fixed at 1,000,000. The founder cohort is 300,000 with a 12 month cliff and a 36 month linear release. Investors receive 500,000. Liquidity receives 150,000: 100,000 for the USDC pool and 50,000 for the test stock pool, each with a 12 month cliff and a 12 month linear lock. The treasury receives 50,000.
2. There is no founder withdraw function. Founder cash starts at 0 percent. `VENDOR_REIMBURSEMENT_CAP_BPS` is 0.
3. `LIQUIDITY_USDC_BPS` is 2,000, so 20 percent of accepted USDC forms the USDC pool leg and 80 percent becomes the milestone treasury. At finalize a second pool pairs 50,000 project tokens with 50,000 test stock.
4. `MILESTONE_COUNT` is 4. Each tranche is `treasuryAssets / remaining tranches`, and a tranche only unlocks after a passed milestone vote.
5. A milestone proposal reverts unless `demoRecordingURI`, `commitHash`, `liveURL`, and `invoiceManifestURI` are all non empty and at most 512 characters. The event carries every field so the room and the voting dashboard can render them.
6. Voting weight is `min(acceptedContribution(account), twabUSDC)`. `twabUSDC` is the account's 30 day token balance integral scaled by the final raise rate. Founder, treasury, raise, USDC pool, test stock pool, and both LP lockers are excluded.
7. Two consecutive rejected milestones, or 30 days past a milestone deadline with no submitted proof, let anyone call the trigger. Liquidation freezes payouts permanently and opens ragequit.
8. Ragequit burns eligible tokens and pays `remainingTreasuryUSDC * eligibleAmount / totalEligibleOutstanding`. The denominator is the live eligible supply. The mock vault hook is opt in and off by default on testnet.
9. Compliance is a stub. `mode()` returns `STOCK_PAIRED_TESTNET` and `jurisdiction()` returns `TESTNET_ONLY`. A production ERC 3643 compatible adapter is still required before any stock paired mainnet raise.

### Redeploy V2 on Base Sepolia

This is the command used for the current deployment. Use it for a fresh redeploy. The deployer needs Base Sepolia ETH for gas. Keep the deployer key in `contracts/.env`, never in git.

```bash
cd contracts
cp .env.example .env
# Edit .env: PRIVATE_KEY and TREASURY.
# Set TREASURY to the protocol treasury, not the founder wallet.
# Optional: USDC, YIELD_VAULT, COMPLIANCE_ADAPTER. Leave YIELD_VAULT empty to keep the hook off.
set -a
. ./.env
set +a
forge script script/Deploy.s.sol:Deploy --rpc-url base_sepolia --broadcast
```

`Deploy.s.sol` reads `PRIVATE_KEY`, `TREASURY`, `USDC`, `YIELD_VAULT`, and `COMPLIANCE_ADAPTER`. `foundry.toml` defines the `base_sepolia` endpoint. Use `--rpc-url "$BASE_SEPOLIA_RPC_URL"` if you need a private RPC. If `USDC` is unset it deploys a local `MockUSDC`. For the live suite we set `USDC` to Circle native test USDC. If `COMPLIANCE_ADAPTER` is unset it deploys `ComplianceAdapterStub`. It deploys `TestnetPolicyRegistry`, `PoolFactory(address(policyRegistry))`, the `ProjectRaise` implementation, and `PairFactory(implementation, poolFactory, treasury, usdc, yieldVault, complianceAdapter)`. It does not deploy `MockERC4626Vault`. Keep `YIELD_VAULT` at zero on testnet. If `TREASURY` is unset the script defaults to the deployer address, so set it explicitly.

The script prints `USDC`, `POOL_FACTORY`, `RAISE_IMPLEMENTATION`, `PAIR_FACTORY`, `COMPLIANCE_ADAPTER`, `YIELD_VAULT`, and `TREASURY`. Record the printed factory address. Then set `NEXT_PUBLIC_PAIR_FACTORY` in `.env.local` and in Vercel to the new factory, redeploy the app, and set any new test raise addresses in `lib/live-project.ts`. Do not enable a vault until an audited mainnet vault is selected. Add a Basescan key and `--verify` if you want source verification.

## Google sign in

The sign in button reads the two provider values from the environment. Without them the sign in page shows a clear config notice. To complete the live flow:

1. Open the Google Cloud Console and create an OAuth client of type Web application.
2. Add `http://localhost:3000/api/auth/google/callback` and `https://yourproject.vercel.app/api/auth/google/callback` as authorized redirect URIs.
3. Copy the client ID and client secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

The callback URL must match the URL in `APP_URL` exactly. The app derives the OAuth callback from `APP_URL`. The production callback is `https://pair-gilt.vercel.app/api/auth/google/callback`.

## Roles

The sign in page asks for one of three roles: founder, investor, or both. The role is stored in the signed session.

1. A founder lands on the dashboard, can submit a build to the intake, and sees the founder tools.
2. An investor lands on the builds page, sees the investor side, and has no founder dashboard link.
3. Both sees the founder dashboard with a link to the investor view.

## Sessions

The app signs a `pair_session` cookie with `AUTH_SECRET`. The cookie is HTTP only, lasts 12 hours, and is `secure` on Vercel. Signing out clears it. `PAIR_SESSION_VERSION` invalidates every existing session when rotated. Sessions issued before the version claim are accepted only while the version stays at `1`. The room, dashboard, and founder intake read the session on the server. There is no user database and no KYC on testnet.

For a local test without provider credentials, set `PAIR_ALLOW_DEV_SESSION=1` and a local only `PAIR_DEV_SESSION_SECRET` in `.env.local`, then run:

```bash
npm run dev:session
```

That prints a development session token signed with the separate development secret. It is rejected when `VERCEL=1`, and the secret is never accepted in a Vercel deployment.

## Security controls

1. Every write path checks the connected RPC chain id and refuses anything except Base Sepolia.
2. The agent refresh endpoint requires a signed in session or the cron secret. The state and report reads have per IP rate limits.
3. The session lasts 12 hours. Rotating `PAIR_SESSION_VERSION` invalidates issued sessions, and the development token signer uses a separate local only secret.
4. The app sends a Content Security Policy, frame denial, a permissions policy for camera and microphone, and nosniff headers.
5. Room calls accept a TURN relay through `NEXT_PUBLIC_TURN_URL`, `NEXT_PUBLIC_TURN_USERNAME`, and `NEXT_PUBLIC_TURN_CREDENTIAL` so calls survive strict NATs.
6. The agent heartbeat runs on a Vercel Cron daily schedule with `CRON_SECRET`; the GitHub workflow is manual and uses `AGENT_TICK_SECRET`.
7. The raise screen routes on `usdc()`: PAIR v2 raises use the USDC interface and any legacy v1 raise renders through the legacy ETH component.

The browser wallet remains a testnet development wallet. Its key is in the browser, and the service does not custody it. A production wallet needs an injected wallet or a smart account with a passkey. The token and stock have no value.

## Wallet

Every signed in account gets a testnet wallet on Base Sepolia. The wallet is created in the browser on first use. The private key is stored in `localStorage` for that account and is never sent to the server. The platform does not custody it.

The wallet page shows the address, its QR code, the testnet ETH balance, a send form, and a receive address. Gas is paid in testnet ETH. V2 raise commitments are paid in Circle native test USDC on Base Sepolia. Use the Circle faucet and choose Base Sepolia for test USDC, and the Coinbase Developer faucet for test ETH.

Clearing site data removes the key. Export the private key before you clear the browser or switch devices. The same account on another browser gets a new wallet. The wallet has no real value.

## Deploy to Vercel

1. Push this repo to GitHub.
2. Import it in Vercel and give the Vercel GitHub app access to this repo.
3. Add `AUTH_SECRET`, `APP_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `NEXT_PUBLIC_PAIR_FACTORY` in the Vercel project settings.
4. Set `APP_URL` to the Vercel URL and `NEXT_PUBLIC_PAIR_FACTORY` to the deployed factory.
5. Deploy. Then add the Vercel callback URL to Google.
6. Redeploy if you change `APP_URL` or the factory.

Or deploy from the CLI:

```bash
npx vercel
npx vercel --prod
```

The build has no database and no native dependencies.

## What works now

1. The landing, the builds page, the NearHr project, the docs page, and the legal page.
2. Google OAuth with state and PKCE, a signed session with the founder, investor, and both roles, and protected routes.
3. The investor room with a working shared composer, a live peer video call, and a room feed stored in Vercel Blob.
4. The founder dashboard with a raise view, tranche timeline, cap table, and questions.
5. The commit flow against a live Base Sepolia raise. The v1 raise uses ETH; the v2 raise screen uses USDC with approvals and an evidence gate.
6. The browser wallet with receive, send, QR, balance, and private key export.
7. The founder intake form, which creates a live testnet raise when the factory is configured. Without a factory it saves a demo draft.
8. The v2 raise page with USDC commitments, pro rata oversubscription refunds, token claims, the four evidence fields, capped TWAB voting, the dead man's switch panel, and the ragequit action.
9. The investor room with a native peer video call, a live transcript, and a live agent card.
10. The token studio at `/token/new` and the token page at `/token/[address]`.
11. The proof and signal agents, the live agent console, and the scheduled heartbeat.
12. The founder X ownership check with a posted code and a signed binding cookie.
13. The public documentation page at `/docs` with the V1 vs V2 table, the dual pool terms, and the mainnet gate.

The V2 contracts are tested with 33 Foundry tests and the app with 9 tests. The deployment needs Base Sepolia ETH for gas and test USDC for commitments. The testnet token, stock, and USDC have no value. No real funds move.

The contract review and the PDF comparison are in `docs/contract-audit.md` and `docs/feature-audit.md`.

The room feed is shared through Vercel Blob. The route is `app/api/rooms/[token]/posts`. Local development and tests use an in memory fallback when `BLOB_READ_WRITE_TOKEN` is absent.

## Founder X verification

1. Sign in with Google as a founder.
2. Open `/token/new` and enter the X handle.
3. Click Verify X. The app returns a short code.
4. Post the exact line on X, paste the post link, and click Verify post.
5. The app reads the public post, checks the author and the code, and stores a signed binding cookie for 30 days.

No X password is used. No X OAuth is required. No paid X API is required. The dashboard, the room, and the project page use the verified handle. Signing out clears the binding. A different Google account cannot reuse it.

## Live agents

Two read only agents observe the deployed raise on Base Sepolia. They never sign, never move funds, and never write to the chain. They are based on the proof of build section in the PAIR monograph.

1. **Proof agent.** Runs the founder X against the four hard gates from the paper: account age below 90 days, audience below 300 followers, fewer than 10 recent project posts, and more than 10 negative fraud flags. It also scores build, identity, and the Ethos credibility booster. It reads the Ethos API at `api.ethos.network`, the public X profile, Base Sepolia, the live build, and the evidence page.
2. **Signal agent.** Scores attention, evidence, crowding, and white space. It reads the X profile, Ethos, GitHub, Hacker News, the build, the evidence, and the live raise. It returns four scores, a confidence, a source count, and one thesis. It is a moon shot hint, not a verdict.

The Ethos API is free with no key, and the agents identify themselves with the Ethos client header. The public X page supplies the account age, followers, and recent posts. If the public page only exposes a short timeline, the project post gate stays Conditional and asks for a deeper scan. The agent never marks a thin sample as Verified. A known hard gate failure sets the proof status to Blocked and the reason stays visible.

Endpoints:

1. `GET /api/agents/state` returns the latest snapshot.
2. `GET /api/agents/state?x=handle` runs the founder check for that handle.
3. `GET /api/agents/stream` streams a snapshot now and then every five seconds. It also accepts `x`.
4. `GET` or `POST /api/agents/tick` runs a fresh scan. It also accepts `x`.
5. `POST /api/x/challenge` issues the founder X code.
6. `POST /api/x/verify` checks the public post and stores the binding.

The [agent console](https://pair-gilt.vercel.app/agents) streams live, the founder desk shows the live proof score, and the room shows both scores. The console has a founder X field, and `/agents?x=handle` opens the same check. The dashboard, room, and project page use the verified handle. The env `AGENT_X_HANDLE` is a fallback for the demo. While any app page is open the browser sends a heartbeat every sixty seconds. A GitHub Actions heartbeat calls the tick endpoint every five minutes when nobody is on the site.

Optional server overrides live in `.env.example`: `AGENT_SITE`, `AGENT_RAISE`, `AGENT_RPC`, `AGENT_X_HANDLE`, `AGENT_PROJECT_NAME`, `AGENT_PROJECT_KEYWORDS`, and `AGENT_ETHOS_CLIENT`.

## Run the spike

```bash
cd spikes/nvdac
npm install
node probe.mjs
node find_holder.mjs
```

The first script reads the NVDAc token and its policy slots. The second script finds a real holder and simulates a transfer to a fresh address.

## Roadmap

1. **Live on testnet.** USDC settlement with a USDC pool and a test stock pool seeded at finalize, zero upfront, four proof gated tranches, capped TWAB voting, dead man's switch, ragequit, and an optional ERC 4626 hook disabled by default. The test stock is a mock behind a testnet compliance stub.
2. **Mainnet gate.** A production ERC 3643 compatible compliance adapter must replace the stub before any stock paired mainnet raise. That needs counsel, transfer restrictions, and a regulated stock leg. No KYC is faked on testnet.

## Guardrails

1. The testnet tokens have no value and no financial rights.
2. The demo notice says the raise is simulated and is not an offer to sell securities.
3. The mainnet product must not enable trading for US users.
4. The project token is a financial governance token and is very likely a security in most markets. Mainnet needs a legal wrapper, KYC at the edge, and counsel.
5. A token and stock pool is a secondary market in two securities. The platform may be deemed an exchange.
6. The V2 contracts are not audited and the yield hook is off by default.

## Brand note

An unrelated RWA launchpad called Pair Protocol uses the PAIR ticker on Robinhood Chain. The human should decide the brand and ticker position before mainnet promotion. This upgrade did not rename the repo, package names, or URLs.

Research by Obadaini Philip.
