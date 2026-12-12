# PAIR

Fund the build. Price it in equity.

PAIR is a stock paired fundraising platform on Base. Founders raise against a working product. Every project token is paired with a tokenized stock, capital releases in milestone tranches, and every investor gets a room with the founder.

Docs: https://pair-gilt.vercel.app/docs

## Status

Testnet first. Base Sepolia. No KYC on testnet. The mainnet path is documented but not live.

The web interface, Google sign in, the three sign in roles, the protected investor room, the founder dashboard, the founder intake, and the Foundry contract layer are in this repo. The live NearHr raise is active on Base Sepolia, the factory has a real test raise with a test commit, and the documentation page is at `/docs`. Testnet assets only. No real funds move.

## Screens

All screens are from the live Base Sepolia deployment. Test assets only. Live site: https://pair-gilt.vercel.app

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


## What is in this repo

1. `app/` is the Next.js app: landing, builds, the NearHr project, sign in, the role selection, the investor room, the founder dashboard, the founder intake, the documentation page, and the legal page.
2. `components/` and `lib/` hold the interface, the signed session, the role model, and the Google OAuth route.
3. `design/` holds the light UI prototype and the screens.
4. `research/` and `PAIR_Research_Monograph.pdf` hold the research monograph.
5. `spikes/nvdac/` proves the NVDAc secondary transfer policy.
6. `docs/testnet_scope.md` is the testnet scope.
7. `contracts/` is the Foundry project: the factory, the project token, the raise, the pool, the test stock, the LP locker, the B20 policy adapter, and 31 tests.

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

The landing is at `http://localhost:3000`. The builds page, the NearHr project, and the legal page are public. The investor room and the founder dashboard need a session.

## Google sign in

The sign in button reads the two provider values from the environment. Without them the sign in page shows a clear config notice. To complete the live flow:

### Google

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

The browser wallet remains a testnet development wallet. Its key is in the browser, and the service does not custody it. A production wallet needs an injected wallet or a smart account with a passkey. The token and stock have no value.

## Wallet

Every signed in account gets a testnet wallet on Base Sepolia. The wallet is created in the browser on first use. The private key is stored in `localStorage` for that account and is never sent to the server. The platform does not custody it.

The wallet page shows the address, its QR code, the testnet ETH balance, a send form, and a receive address. It can send testnet ETH to any Base Sepolia address. Use a Base Sepolia faucet to fund it.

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

1. The landing, the builds page, the NearHr project, and the legal page.
2. Google OAuth with state and PKCE, a signed session with the founder, investor, and both roles, and protected routes.
3. The investor room with a working shared composer, a live peer video call, and a room feed stored in Vercel Blob.
4. The founder dashboard with a demo raise, tranche timeline, cap table, and questions.
5. The commit flow against a live Base Sepolia raise.
6. The browser wallet with receive, send, QR, balance, and private key export.
7. The founder intake form, which creates a live testnet raise when the factory is configured. Without a factory it saves a demo draft.
8. The live raise page with commitments, finalization, token claims, milestone votes, founder withdrawals, and the pool links.
9. The investor room with a native peer video call, a live transcript, and a live agent card.
10. The token studio at `/token/new` and the token page at `/token/[address]`.
11. The proof and signal agents, the live agent console, and the scheduled heartbeat.
12. The founder X ownership check with a posted code and a signed binding cookie.
13. The public documentation page at `/docs`.

The testnet contracts are tested with 31 Foundry tests. The deployment needs Base Sepolia ETH. The testnet token and stock have no value. No real funds move.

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

## Guardrails

1. The testnet tokens have no value and no financial rights.
2. The demo notice says the raise is simulated and is not an offer to sell securities.
3. The mainnet product must not enable trading for US users.
4. The project token is a financial governance token and is very likely a security in most markets. Mainnet needs a legal wrapper, KYC at the edge, and counsel.
5. A token and stock pool is a secondary market in two securities. The platform may be deemed an exchange.

Research by Obadaini Philip.
