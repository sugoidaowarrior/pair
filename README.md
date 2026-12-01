# PAIR

Fund the build. Price it in equity.

PAIR is a stock paired fundraising platform on Base. Founders raise against a working product. Every project token is paired with a tokenized stock, capital releases in milestone tranches, and every investor gets a room with the founder.

## Status

Testnet first. Base Sepolia. No KYC on testnet. The mainnet path is documented but not live.

The web interface, Google sign in, the three sign in roles, the protected investor room, the founder dashboard, the founder intake, and the Foundry contract layer are in this repo. The testnet deployment is waiting on Base Sepolia gas. The demo data is labelled and no real funds move.

## What is in this repo

1. `app/` is the Next.js app: landing, builds, the Helio demo, sign in, the role selection, the investor room, the founder dashboard, the founder intake, and the legal page.
2. `components/` and `lib/` hold the interface, the signed session, the role model, and the Google OAuth route.
3. `design/` holds the light UI prototype and the screens.
4. `research/` and `PAIR_Research_Monograph.pdf` hold the research monograph.
5. `spikes/nvdac/` proves the NVDAc secondary transfer policy.
6. `docs/testnet_scope.md` is the testnet scope.
7. `contracts/` is the Foundry project: the factory, the project token, the raise, the pool, the test stock, and 16 tests.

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

The landing is at `http://localhost:3000`. The builds page, the Helio demo, and the legal page are public. The investor room and the founder dashboard need a session.

## Google sign in

The sign in button reads the two provider values from the environment. Without them the sign in page shows a clear config notice. To complete the live flow:

### Google

1. Open the Google Cloud Console and create an OAuth client of type Web application.
2. Add `http://localhost:3000/api/auth/google/callback` and `https://yourproject.vercel.app/api/auth/google/callback` as authorized redirect URIs.
3. Copy the client ID and client secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

The callback URL must match the URL in `APP_URL` exactly. The app derives the OAuth callback from `APP_URL`.

## Roles

The sign in page asks for one of three roles: founder, investor, or both. The role is stored in the signed session.

1. A founder lands on the dashboard, can submit a build to the intake, and sees the founder tools.
2. An investor lands on the builds page, sees the investor side, and has no founder dashboard link.
3. Both sees the founder dashboard with a link to the investor view.

## Sessions

The app signs a `pair_session` cookie with `AUTH_SECRET`. The cookie is HTTP only, lasts 7 days, and is `secure` on Vercel. Signing out clears it. The room, dashboard, and founder intake read the session on the server. There is no user database and no KYC on testnet.

For a local test without provider credentials, run:

```bash
npm run dev:session
```

That prints a development session token. The protected routes can be tested with that token. The token is not for production.

## Wallet

Every signed in account gets a testnet wallet on Base Sepolia. The wallet is created in the browser on first use. The private key is stored in `localStorage` for that account and is never sent to the server. The platform does not custody it.

The wallet page shows the address, its QR code, the testnet ETH balance, a send form, and a receive address. It can send testnet ETH to any Base Sepolia address. Use a Base Sepolia faucet to fund it.

Clearing site data removes the key. Export the private key before you clear the browser or switch devices. The same account on another browser gets a new wallet. The wallet has no real value.

## Deploy to Vercel

1. Push this private repo to GitHub.
2. Import it in Vercel and give the Vercel GitHub app access to the private repo.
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

1. The landing, the builds empty state, the Helio demo, and the legal page.
2. Google OAuth with state and PKCE, a signed session with the founder, investor, and both roles, and protected routes.
3. The investor room with a working composer and local demo posts.
4. The founder dashboard with a demo raise, tranche timeline, cap table, and questions.
5. The commit modal with a simulated testnet commitment.
6. The browser wallet with receive, send, QR, balance, and private key export.
7. The founder intake form, which creates a live testnet raise when the factory is configured. Without a factory it saves a demo draft.
8. The live raise page with commitments, finalization, token claims, milestone votes, founder withdrawals, and the pool links.

The testnet contracts are tested with 16 Foundry tests. The deployment needs Base Sepolia ETH. The testnet token and stock have no value. No real funds move.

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
