# PAIR: Stocks Maxxing final submission

> Historical record. This packet documents the v1 submission to Base Stocks Maxxing on Dec 12, 2026. It is kept for the record and is superseded by the PAIR v2 architecture. The v2 upgrade changed settlement to USDC, removed founder cash at close, added four proof gated tranches, capped 30 day TWAB voting, the dead man's switch, and the pro rata ragequit path, and moved stock pairing to the tier V2 roadmap. See the README and docs/the-800-eth-lie-v2.md. The test counts in this packet are the v1 counts. The current record is 32 contract tests and 9 app tests.

## Submit here

Final submission form: https://docs.google.com/forms/d/e/1FAIpQLSfPGlNSUA9Lefkx5VyaX9rYDS1v3Ghw5h2_ZWOuYkyNr6f94g/viewform

Official quest page: https://www.base.org/stocksmaxxing

Official rules: https://www.base.org/stocksmaxxing/rules

Deadline: December 12, 2026 at 11:59 PM UTC. The form footer says 11:59 PM EST, and the official page and rules say UTC. Submit before the UTC cutoff because it comes first. Do not wait for the EST version.

The form requires Google sign in. Use the email you want prize notices sent to.

## Do these in order

1. Record a public Loom demo. Use the script below. Keep it under four minutes. Make sure the Loom link works in a private browser window.
2. Publish a public X post with the Loom video. Tag @buildonbase. Put the live link and the GitHub link in the post. Copy the post URL.
3. Publish three short build in public posts. Tag @buildonbase. Copy all three URLs. If you already have three, use those.
4. Open the final form, sign in, and paste the answers below. Replace every PASTE value.
5. Submit before 11:59 PM UTC. Keep the Google Forms receipt email.

## Official form answers

Email: PASTE YOUR EMAIL

Your full Legal Name: Obadaini Philip

Your Telegram handle: PASTE YOUR TELEGRAM

Your Twitter handle: @SugoiDaowarrior

Project name: PAIR

One liner on your project: PAIR is a stock paired launchpad on Base where founders raise against a working product, founder cash is capped at 30 percent of the raise, and every backer gets a room with the founder. NearHr is the first live build on PAIR.

Project socials: X at https://x.com/SugoiDaowarrior and GitHub at https://github.com/sugoidaowarrior/pair

Your Project's Builder Code: bc_5k93u6r9

Entry type: Build New

Primary Base track: Programmable Stock Markets

Final Partner you are submitting with: None

Deployment status: Base Sepolia Testnet (not judged less favorably)

Tokenized Stocks Integrated: Other: NVDAc Test Stock on Base Sepolia, not the live B20 NVDAc token

App / Protocol Contract Address(es) on Base:

Factory: 0xAf1a697229f4626CEfB75C5fe7151498c5935E05

Live raise: 0x235b5B842A944527376eF57206bf11FF2C039efe

Project token: 0x33123D13A4Ee156c3a3346F40727Ca733eaA0B8B

Raise implementation: 0x260038CD031c9D91ed2cA991b5BA966F89B32df5

Pool factory: 0x9b80B3F1F196FB4b46dD203f07d327771fe7f899

Stock token used for the pair: 0x0F1Ce13781C556c8E1bA6DbA2295e7F5c34496c4

Project Token Contract Address + Stock Paired Pool / LP Address(es) on Base:

Project token: 0x33123D13A4Ee156c3a3346F40727Ca733eaA0B8B

Pool and LP: N/A while the raise is active. The pool and the LP locker are created when the raise is finalized.

Token Launch Date: 12/12/2026

Project Details:

(i) Who is the user, what problem do you solve?

PAIR serves founders who already have a working product and investors who are tired of funding decks. A founder publishes the live build, opens a raise, and lets backers commit ETH. Investors get a position in the project token and a direct room with the founder. The founder cannot take the whole raise as personal cash. Founder cash is capped at 30 percent of the raise. The other 70 percent stays in a project treasury that pays only investor approved milestone budgets.

(ii) What is unique about your build?

The raise is tied to evidence, not a pitch. The founder cash cap is enforced onchain. The project treasury is separate from the founder wallet and every spend needs a milestone vote that names a vendor or project wallet. The founder wallet cannot receive that budget. Founder tokens have a 12 month cliff and a 36 month linear release. The project token is paired with a test stock at finalize and the LP is locked. Every backer enters the same token scoped room as the founder. The room has peer video, screen share, and a feed behind a position gate. There is no platform KYC.

(iii) What have you shipped and when?

PAIR shipped during the Stocks Maxxing season on Base Sepolia. The app has Google sign in with three roles, per user browser wallets, a founder desk, an investor desk, a token studio, the live NearHr raise, token scoped rooms with peer video and screen share, a Blob backed room feed, two always on agents, and a public docs page. The contract suite has 31 passing Foundry tests. The app suite has 9 passing tests. The production build and TypeScript check pass.

(iv) How does your project integrate tokenized stocks and utilize them?

The project token is paired with NVDAc test stock when a successful raise is finalized. The factory mints the test stock to the raise. The pool factory creates the pair. The LP is locked in the LP locker. The app reads the stock pair and the pool reserves. This is Base Sepolia test stock only. It gives no rights in any public company. No live trading is enabled for US users.

List core metrics during the campaign period dates and your analytics source link:

Total volume during campaign: 0 ETH. The raise is active and the stock paired pool opens only after a successful finalize.

Unique holders: 0 external wallets. The project token is held by the raise contract and the founder allocation is still locked.

Total transactions: 1 raise creation transaction. 0 commitment transactions. The test suite ran 31 contract tests and 9 app tests.

DAUs / WAUs: 0 external users. The build was tested with local and testnet sessions.

Average transactions per user: 0.

Other: 1 live build, 1 active raise, 2 agents, public docs, 7 app test routes, and a complete Base Sepolia contract suite.

Analytics source: onchain reads from the live raise and the public Basescan pages linked in this packet. No third party analytics claim is being made.

Live product URL: https://pair-gilt.vercel.app

Github Repo / technical docs link: https://github.com/sugoidaowarrior/pair

Public X submission post URL tagging @buildonbase: PASTE THE X POST URL AFTER YOU PUBLISH IT

Share your top 3 Build in Public progress Tweets: PASTE LINK 1, PASTE LINK 2, PASTE LINK 3

If you win, what support do you need the most in order to continue scaling your project?

A security review before any mainnet deployment, legal help with the tokenized stock and fundraising structure, introductions to the first ten founders with live products, and Base guidance on the stock policy and issuer requirements.

May we collect, store and use your contact details: Yes

You have read the Official Rules and Conditions: Yes

You agree to the following conditions: Yes, I have read and accept the above conditions

## Builder Code note

I registered a Base Builder Code for the deployer wallet. It is bc_5k93u6r9. The form asks for the project Builder Code. If you have time, create the PAIR project at https://dashboard.base.org and use the code under Settings then Project Settings then Builder Code. If the dashboard code is not ready before the deadline, use bc_5k93u6r9. Do not invent a different code.

## Founder wallet note

The live NearHr raise was created by 0x509f19CD0Ca81Fa748AD6489a6E0Bb4720b11a91. That is the founder wallet and it is where the 30 percent founder cash goes. The factory treasury is also that deployer address for this testnet suite, so the contract correctly blocks that address from milestone voting and from receiving a project budget. The live raise page now shows both the founder wallet and the connected wallet so the difference is visible.

The contract pays the founder the 30 percent cash tranche. It does not pay a separate founder salary from the project treasury. That rule is deliberate and it is enforced by the contract.

If you want the browser wallet to be the founder in the demo, do not change the live contract. The founder is fixed when a raise is created. Create a new raise from the connected browser wallet at /raise/new. The new raise will use the connected wallet as founder and the factory deployer as treasury.

## Eligibility risks to resolve

The app now shows a US trading restriction at sign up and requires an acknowledgement before Google sign in. That is a warning and a signup gate, not an IP geoblock. The rules say projects that enable trading for US users are out of scope. Testnet may reduce the risk, but the app does not enforce a country block. The clean fix is a US block on the raise and swap routes before you submit. If you do not add one, do not claim that US users are excluded.

The live raise has 0 ETH and no pool. The stock pair is proven in the contract tests and in review, not in a live finalized pool. The form should say N/A for the pool.

The NVDAc in this app is a MockStock named NVDAc Test Stock. It is not the live B20 NVDAc token. The packet selects Other and states that clearly. Do not select NVDAc as if it were the live token.

## X submission post draft

PAIR is live on Base Sepolia. Founders raise against a working product. Founder cash is capped at 30 percent of the raise, 70 percent stays in a project treasury, and every backer gets a room with the founder. 31 contract tests. @buildonbase #StocksMaxxing

https://pair-gilt.vercel.app

Attach the Loom video. Keep the post public. Copy the post URL into the form.

## Three build in public post drafts

Post 1:

We capped founder cash at 30 percent of the raise. 10 percent at close, 10 after milestone 1, and 10 after milestone 2. The other 70 percent stays in a project treasury and every spend needs an investor approved milestone budget. @buildonbase #StocksMaxxing

Post 2:

The PAIR raise page now sends builders to the Base Sepolia faucet, takes ETH only, and shows the real wallet error before a signature. No more hunting for a faucet or guessing why a transaction failed. @buildonbase #StocksMaxxing

Post 3:

Every PAIR backer enters the same room as the founder. Peer video, screen share, and a feed behind a position gate. The room proves a position, never an identity. @buildonbase #StocksMaxxing

Publish them, then paste the three public URLs into the form. Do not paste drafts that were never published.

## Loom demo script

0:00 Open on the PAIR home page. Say: I am Obadaini, the founder of PAIR. PAIR is a stock paired launchpad on Base where founders raise against a working product.

0:20 Open the builds page and then the NearHr build. Show the live product, the raise, the token, and the room entry point.

0:45 Open the live raise. Point to the minimum raise, the target raise, the deadline, the ETH only note, and the Coinbase faucet link. Say: the raise takes ETH, and the faucet link is here so a builder can fund a Base Sepolia wallet without hunting.

1:10 Show the commitment form. Enter a small amount only if the wallet has test ETH. Do not send a transaction that you do not want onchain. If you cannot send, show the validation message and say the form checks the balance before the wallet opens.

1:35 Open the founder section. Show the founder wallet, the connected wallet, the 30 percent cash cap, the project treasury, and the milestone budget vote. Explain that the founder cannot take the treasury as personal cash.

2:05 Open the room from the token page. Show the position gate, the peer video room, screen share, and the room feed.

2:35 Open the agents page and the docs page. Show the two agents, the test counts, the contract addresses, and the public repository.

3:05 Close on the live URL. Say: PAIR is live on Base Sepolia, the contracts are tested, and the next step is a security review before mainnet. Thank you.

Keep the video public or unlisted but accessible. The X post must include the video or a link to it.

## Pre submit checklist

[ ] X post is public and tags @buildonbase
[ ] X post contains the Loom video and the live link
[ ] Three build in public posts are public
[ ] Google Form is signed in with the right email
[ ] Builder Code is bc_5k93u6r9 or the Base Dashboard project code
[ ] Track is Programmable Stock Markets
[ ] Deployment status is Base Sepolia Testnet
[ ] Contract addresses and token address are pasted exactly
[ ] Pool field says N/A while the raise is active
[ ] Metrics are honest, with no invented users or volume
[ ] Submission is sent before 11:59 PM UTC on December 12, 2026
[ ] Receipt email is saved

## Useful links

Live app: https://pair-gilt.vercel.app

Live build: https://pair-gilt.vercel.app/builds/nearhr

Live raise: https://pair-gilt.vercel.app/raise/0x235b5B842A944527376eF57206bf11FF2C039efe

Live token: https://pair-gilt.vercel.app/token/0x33123D13A4Ee156c3a3346F40727Ca733eaA0B8B

Public docs: https://pair-gilt.vercel.app/docs

GitHub: https://github.com/sugoidaowarrior/pair

Base faucet: https://portal.cdp.coinbase.com/entity_93dcb10e-7fa1-54a7-b9fa-b47b398d6d9e/onchain-tools/faucet?project=d3975f20-664c-4479-b2d7-8401da1e308c&network=base-sepolia

Base Dashboard: https://dashboard.base.org
