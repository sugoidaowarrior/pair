DECLARATION = (
    "This monograph is independent research by Obadaini Philip. It is not a submission for a university degree, "
    "and no degree is conferred. The views are the author's. The platform is a prototype on Base Sepolia. "
    "No funds were raised, no securities were offered, and no legal or financial advice is given. The demo project "
    "Helio and its data are simulated. The figures are from the author's prototype. All sources are cited."
)

ABSTRACT = (
    "Early stage fundraising is a market for promises. Founders present decks, investors infer quality, and the "
    "evidence that would reduce uncertainty is often produced after the money has moved. Token sales made the "
    "promise programmable but did not solve the information problem. They added agency costs, liquidity risks, and "
    "legal uncertainty. This monograph asks how a stock paired launchpad can make the working product, rather than "
    "the deck, the unit of fundraising. It develops PAIR, a design artifact for Base that combines a proof of build "
    "gate, a fixed supply financial governance token with a founder allocation capped at 30 percent, milestone "
    "tranches released by investor vote, a stock pair against a tokenized equity, an investor room for every wallet, "
    "and two review agents. The study uses design science research, doctrinal legal analysis, a technical spike on "
    "the NVDAc token on Base mainnet, and a heuristic evaluation of a seven screen interface prototype at four "
    "viewport widths. The spike shows that a direct secondary transfer of NVDAc passes the B20 policy checks, which "
    "supports a stock pair without a platform KYC gate on testnet, but it does not establish that a pool contract or "
    "a public raise would pass. The legal analysis identifies a compliance trilemma: a token with financial rights, a "
    "real tokenized stock pair, and a fully open no KYC mainnet cannot all be sustained in the major securities "
    "regimes. The testnet can be fully open because no funds move. A mainnet launch needs a legal wrapper, "
    "eligibility at the capital edge, and a disclosure regime. The interface prototype demonstrates a warm paper, "
    "serif, cobalt design system, a candid empty state of 0 live builds and 1 demo build, and a labeled demo raise. "
    "The evaluation finds no horizontal overflow at 1440, 960, 860, and 560 pixels, no clipped room composer, and no "
    "hyphen or dash in the rendered copy. The contribution is an integrated design, a token and governance model, a "
    "compliance map, and a tested interface system. The conclusion is that proof of build is a credible signal only "
    "when it is costly, verifiable, and tied to capital release. The stock pair is a market reference, not a claim on "
    "the stock. The no KYC constraint is a testnet design choice, not a mainnet legal strategy."
)

KEYWORDS = "Proof of build; stock pair; tokenized equity; milestone finance; agentic vetting; design science; Base; no KYC; securities law; interface design."

BLOCKS_A = [
    ("h1", "1", "Introduction", "1 Introduction"),
    ("lead", "The problem is not the absence of ideas. It is the absence of evidence at the moment capital is committed."),
    ("h2", "1.1", "The market for promises"),
    ("p", "Early stage finance is a market for lemons. Akerlof (1970) shows that when sellers know more about quality than buyers, the market can unravel toward low quality. Venture investors respond with screening, staged capital, and monitoring (Gompers, 1995; Kaplan and Stromberg, 2003). Staged finance is a governance technology: it gives the investor the option to stop, and it gives the founder a reason to produce evidence before the next round. The deck based raise weakens that discipline. The founder presents a narrative, the investor prices the narrative, and the evidence arrives later, if at all."),
    ("p", "Crowdfunding widened access but did not remove the information problem. Mollick (2014) and Belleflamme, Lambert, and Schwienbacher (2014) show that community signals and early commitments can predict outcomes, but the signals are noisy and easy to manufacture. Initial coin offerings made the process faster and more global, and the empirical record is mixed. Howell, Niessner, and Yermack (2020) find that disclosure and voluntary signals correlate with success, while Benedetti and Kostovetsky (2021) document large post offering underperformance. The lesson is not that tokens fail. The lesson is that a token sale without a costly proof of build is a claim on a narrative."),
    ("p", "This monograph takes the working product as the unit of fundraising. The design question is how to make the build, the evidence, and the room the place where capital is committed, rather than a deck that is discarded after the close. The platform is called PAIR. It is a stock paired launchpad for products that already work. Founders raise against evidence, not a deck. Every investor, however small, enters a room with the founder. The token supply is fixed, the founder allocation is capped at 30 percent, and founder tokens unlock only when investors vote that a milestone has been met."),
    ("h2", "1.2", "The Base moment"),
    ("p", "Base is a Coinbase layer 2 network with low fees, broad USDC liquidity, and a tokenized stock market. The Base Stocks Maxxing Season, which runs from 5 November to 12 December 2026, offers more than $100,000 in prizes across three tracks: Meme and Community Economies, Agentic Stock Finance, and Programmable Stock Markets. Judging is 50 percent traction, 25 percent product, and 25 percent build in public. A separate $6,000 prize goes to the best project built in public (Base, 2026a; Base, 2026b; Base, 2026h). The rules page sets the end date at 12 December, while several public posts and secondary reports say 5 December. This study treats 5 December as the safe internal deadline and notes the conflict."),
    ("p", "Tokenized stocks on Base use the B20 standard. B20 is an ERC 20 compatible native token standard with policy scopes that can allow or block transfers, mints, and seizures. The policy registry exposes isAuthorized, and the standard approve function is not policy gated (Base, 2026c; Base, 2026d; Base, 2026e). The design implication is important. A stock pair can be technically possible while the compliance boundary moves from the platform login to the token contract. The platform can be open at the front door and still face a policy wall at the asset."),
    ("p", "The competitive field is already moving. Maat, a project in the Agentic Stock Finance track, is live on Base mainnet. Its vault holds tokenized stocks, an agent on Claude proposes trades, and the vault checks each proposal against nine rules before it executes. The public story is precise: Claude proposes, the vault decides. Maat was created in November 2026, has public contracts, and has a public decision log (Maat, 2026). MetaDAO has a market for permissionless raises and a legal wrapper. Echo has a clean private group model for experienced investors. Colosseum is a hackathon and accelerator, not a fundraising platform, but its editorial interface is a design reference. PAIR is later to market than Maat. Its claim is not speed. Its claim is the integration of proof of build, a stock pair, performance gated founder tokens, a room for every investor, and agentic screening in one loop."),
    ("h2", "1.3", "Research questions"),
    ("bullets", [
        "RQ1. How can a stock paired launchpad reduce information asymmetry and agency costs in early stage token fundraising?",
        "RQ2. What token and governance design aligns founder incentives with investor evidence while keeping the founder allocation at or below 30 percent?",
        "RQ3. What legal and regulatory constraints arise when a no KYC, stock paired, financial governance token moves from testnet to mainnet?",
        "RQ4. How can an editorial, evidence first interface present an empty marketplace honestly and distinguish a demo build from a live raise?",
        "RQ5. What does the Base Stocks Maxxing Season reward, and how does PAIR compare with MetaDAO, Echo, Colosseum, and Maat?"
    ]),
    ("h2", "1.4", "Contributions"),
    ("p", "The study makes five contributions. First, it specifies a proof of build model that ties the release of capital to evidence and a vote. Second, it proposes a token model with a 30 percent founder cap, a fixed supply, a platform custody reserve for unsold supply, and performance gated founder unlocks. Third, it maps the compliance trilemma that appears when financial rights, a real stock pair, and a no KYC mainnet are combined. Fourth, it delivers a tested interface system in a warm paper, serif, cobalt style, with an honest empty state and a labeled demo build. Fifth, it evaluates the artifact through a technical spike, a seven screen heuristic review, a four width responsive test, a copy scan, and a comparative analysis. The contribution is the integration and the candor, not a claim that the market is solved."),
    ("h2", "1.5", "Scope and definitions"),
    ("p", "The platform is a prototype. The smart contracts are specified for Base Sepolia and have not been deployed or audited. The market spike is a read and a simulated call, not a live transaction. The interface is a static prototype with working navigation, tabs, filters, a commit modal, and simulated data. Helio is a demo project. The raise is simulated. No funds move. The legal analysis is a research map, not a legal opinion. The research period ends on 29 November 2026. The primary sources are the Base documentation, the public sites of the competitors, the Maat repository, the author's spike, and the author's prototype."),
    ("h2", "1.6", "Structure"),
    ("p", "Chapter 2 reviews the theory of information asymmetry, agency, staged finance, tokenomics, platform governance, design science, and securities law. Chapter 3 sets the Base and competitor context. Chapter 4 presents the PAIR model. Chapter 5 formalizes the token, tranche, vote, and pair mechanics. Chapter 6 describes the architecture and the testnet scope. Chapter 7 presents the interface and design system. Chapter 8 reports the evaluation. Chapter 9 analyzes the legal and regulatory position. Chapter 10 examines the economics. Chapter 11 discusses the contributions, limitations, and future work. The references and appendices close the document."),

    ("h1", "2", "Literature and Theory", "2 Literature and Theory"),
    ("lead", "The design sits at the intersection of five literatures: information economics, venture finance, tokenomics, platform governance, and design science. The legal literature is the sixth and the constraint."),
    ("h2", "2.1", "Information asymmetry and signaling"),
    ("p", "Akerlof (1970) shows why quality uncertainty can drive good products out of a market. Spence (1973) shows that a costly signal can separate types when the cost of the signal is lower for the high quality type. The proof of build is a Spence signal. A working product, a public console, a contract, and a revenue line are costly to produce and hard to fake at scale. The signal is stronger when it is verifiable by a third party and when it is tied to a financial consequence. The room and the milestone vote make the signal consequential. The agents lower the cost of verification, but they do not replace it."),
    ("p", "Stiglitz and Weiss (1981) show that credit rationing can persist when lenders cannot observe borrower risk. The venture version is staged finance. The investor does not need to price the whole project at once. The investor prices the next tranche after the evidence. The tranche is a real option, and the milestone is the exercise condition. The design in this monograph applies the same logic to a token raise: the capital is committed at close but released in four tranches, and the later tranches require a vote on evidence."),
    ("h2", "2.2", "Agency costs and staged finance"),
    ("p", "Jensen and Meckling (1976) define agency costs as the sum of monitoring, bonding, and residual loss. Grossman and Hart (1986) and Hart and Moore (1990) explain why incomplete contracts allocate control rights to the party whose ex post decision matters most. Venture contracts use convertible securities, board seats, and staging to allocate those rights (Kaplan and Stromberg, 2003; Hellmann, 1998). Bernstein, Giroud, and Townsend (2016) provide evidence that venture monitoring matters for outcomes. The PAIR design translates these ideas into token mechanics: the founder allocation is capped, the unvested founder tokens are forfeited on failure, the investor vote controls the release of tranches, and the treasury is nonvoting."),
    ("p", "The founder cap is a commitment device. A founder who can mint or claim more supply has an option to dilute. A hard cap removes that option. The performance unlock is a bonding device. The founder's own tokens are at risk if the evidence is weak. The tranche is a monitoring device. The investor sees the evidence before the next release. The room is an information device. The small investor can ask the same question as the large investor, and the answer is public to the room. The combination is greater than the sum of the parts because each mechanism reinforces the credibility of the others."),
    ("h2", "2.3", "Crowdfunding, ICOs, and tokenomics"),
    ("p", "Crowdfunding research shows that community engagement, early commitments, and founder signals predict success (Mollick, 2014; Agrawal, Catalini, and Goldfarb, 2015). The evidence also shows that crowdfunding can attract unsophisticated capital and that the platform's screening is thin. ICO research shows a similar pattern at a larger scale. Howell, Niessner, and Yermack (2020) find that voluntary disclosure and credible signals are associated with better outcomes. Benedetti and Kostovetsky (2021) find that many tokens underperform after listing. The design lesson is that disclosure and evidence need to be continuous, not a one time white paper."),
    ("p", "Tokenomics research explains how token design affects adoption and value. Catalini and Gans (2020) describe how tokens can reduce the cost of coordinating a network. Cong, Li, and Wang (2021) model the dynamic feedback between user adoption and token value. Schar (2021) surveys the risks of decentralized finance, including composability, oracle risk, and governance capture. The PAIR token is a financial governance token with a fixed supply. It is not a claim on the platform's revenue. It gives holders a vote on milestone releases and on the use of the platform custody reserve. The value comes from the governance rights, the room, and the pair, not from a promise of profit. The design must be careful: a token marketed with a profit expectation is more likely to be a security."),
    ("h2", "2.4", "DAO governance and futarchy"),
    ("p", "The DAO literature describes the promise and the pathology of onchain governance. Wright and De Filippi (2015) frame blockchain governance as a new form of lex cryptographia. Feichtinger et al. (2023) find high concentration of voting rights and hidden monetary costs in onchain governance across 21 DAOs. Futarchy, proposed by Hanson (2000), uses prediction markets to aggregate beliefs about which policy will produce the best outcome. MetaDAO is the most visible experiment in futarchy based fundraising. The PAIR design does not use a prediction market. It uses a token weighted vote with a 10 percent cap per wallet, a 20 percent quorum of invested tokens, and a founder and treasury exclusion. The vote is simple and contestable. The room provides the context. The agents provide a report. The vote is the decision."),
    ("p", "The design is exposed to the standard governance failures: voter apathy, collusion, vote buying, and the tyranny of the majority. The 10 percent cap reduces the power of a single large wallet. The quorum prevents a small group from deciding for the room. The founder cannot vote on the founder's own milestones. The treasury cannot vote. The community allocation vests over 24 months, which reduces the risk of a hostile bloc. The remaining risk is real. A well funded investor can split across wallets, and a popular founder can persuade the room. The design treats governance as a process, not a guarantee."),
    ("h2", "2.5", "Platform governance and design science"),
    ("p", "Platforms are governed markets. Rochet and Tirole (2003) show how two sided pricing and participation interact. Tiwana, Konsynski, and Bush (2010) argue that platform architecture and governance coevolve. The PAIR platform has three sides: founders, investors, and the stock liquidity providers. The room is the governance interface. The platform rules are the constitution. The agents are the screening bureaucracy. The stock pair is the market infrastructure. The design must balance openness and control. Too little control and the market fills with low quality. Too much control and the platform becomes a gatekeeper with its own agency costs."),
    ("p", "Design science research is the method for building and evaluating an artifact that does not yet exist. Hevner et al. (2004) define the design cycle, the relevance cycle, and the rigor cycle. Peffers et al. (2007) provide a six step process: problem identification, objectives, design and development, demonstration, evaluation, and communication. Gregor and Hevner (2013) distinguish the artifact, the design theory, and the empirical contribution. This monograph follows the process. The artifact is the PAIR model, the interface, the testnet scope, and the agent specification. The evaluation is a technical demonstration and a heuristic review, not a controlled user study. The contribution is the design knowledge, not a proven market outcome."),
    ("h2", "2.6", "The legal turn"),
    ("p", "The legal literature on tokens begins with the investment contract test. SEC v. W. J. Howey Co. (1946) defines an investment contract as a contract, transaction, or scheme in which a person invests money in a common enterprise and expects profits from the efforts of others. The SEC's 2019 Framework applies the test to digital assets (SEC, 2019). The Ripple, Telegram, and Kik cases show that the analysis is fact specific and that the token itself is not automatically a security, but the sale can be (SEC, 2023). The EU Markets in Crypto Assets Regulation creates a separate regime for crypto assets and for asset referenced tokens (EU, 2023). The UK, Nigeria, Singapore, Hong Kong, Australia, and Canada each have their own perimeter. The design cannot treat a disclaimer as a legal shield. The economic realities, the marketing, and the rights of the token determine the analysis."),
    ("h2", "2.7", "The gap"),
    ("p", "The literature explains each component. It does not explain how to integrate them. MetaDAO has futarchy and a market. Echo has private groups and a clean interface. Colosseum has an accelerator and an editorial brand. Maat has an agent and a live vault. None combines a working product gate, a stock pair, a founder cap, milestone tranches, a room for every investor, and an agentic review in one system. The research gap is the integration and the evaluation of that integration under the Base tokenized stock constraints. The practical gap is a launchpad that can win the traction half of the Base judging without faking a market."),

    ("h1", "3", "Market Context", "3 Market Context"),
    ("lead", "Base is the first market where a stock pair, a small ticket, and a token raise can be prototyped at low cost. It is also the first market where the compliance boundary is visible in the token standard."),
    ("h2", "3.1", "Base and the cost curve"),
    ("p", "Base is an Ethereum layer 2 built on the OP Stack. The low fee environment makes small tickets and frequent room activity economically possible. USDC is native and liquid. The Base ecosystem includes Aerodrome, Aave, Morpho, Chainlink, Uniswap, 1inch, and a long list of integrations. The tokenized stock market is the differentiator. Coinbase describes tokenized stocks as one to one backed instruments that trade around the clock and are self custodied (Base, 2026c; Coinbase, 2026). The stock tokens are issued under the B20 standard and are restricted to eligible non US persons. The platform is not the issuer. The platform is a venue and a room."),
    ("h2", "3.2", "Tokenized stocks and B20"),
    ("p", "B20 is an ERC 20 compatible token standard implemented with native precompiles. It adds roles, policy scopes, memos, pausing, supply caps, permit, and deterministic factory creation. The policy registry stores allowlists, blocklists, and composite policies. The token calls isAuthorized on the relevant scope. The scopes cover the sender, the receiver, the executor, the mint receiver, and seizure. The approve function is not policy gated (Base, 2026d; Base, 2026e). The design consequence is subtle. A wallet can approve a transfer that the policy will later block. A protocol that integrates a B20 stock must check authorization before it relies on an allowance. The PAIR pair pool must call isAuthorized for the stock and the token before it accepts a deposit or a swap. The testnet mock stock uses a simple allow all policy. The mainnet stock uses the issuer's policy."),
    ("h2", "3.3", "The Base Stocks Maxxing Season"),
    ("p", "The season is a one month builder competition. The tracks are Meme and Community Economies, Agentic Stock Finance, and Programmable Stock Markets. The judging weights are 50 percent traction, 25 percent product, and 25 percent build in public. Traction is real usage verified onchain. The best built in public project receives $6,000. The partner prizes include o1 Exchange, Bankr, Stonks Exchange, BaseStonk, Feel.cash, Hydropump by Hydrex, Clanker, and Sento. The rules require entrants to be 18 or older and not resident in a sanctioned jurisdiction. The rules page sets the end date at 12 December 2026; several public posts and secondary reports say 5 December. The discrepancy is a real operational risk. A team that plans to the later date can miss the earlier cutoff. The safe plan is to submit by 5 December (Base, 2026a; Base, 2026b; Base, 2026h; Build on Base, 2026)."),
    ("table", {
        "caption": "Table 1. The Base Stocks Maxxing Season at a glance.",
        "head": ["Item", "Detail", "Source"],
        "widths": [34, 106, 34],
        "rows": [
            ["Period", "5 November to 12 December 2026, with a conflicting 5 December submission date in public posts", "Base, 2026a; Base, 2026b"],
            ["Tracks", "Meme and Community Economies; Agentic Stock Finance; Programmable Stock Markets", "Base, 2026b"],
            ["Judging", "50 percent traction, 25 percent product, 25 percent build in public", "Base, 2026h"],
            ["Public prize", "$6,000 for the best project built in public", "Base, 2026h"],
            ["Partners", "o1 Exchange, Bankr, Stonks Exchange, BaseStonk, Feel.cash, Hydropump, Clanker, Sento", "Base, 2026a"],
            ["Eligibility", "18 or older; not resident in a sanctioned jurisdiction", "Base, 2026b"]
        ]
    }),
    ("h2", "3.4", "MetaDAO"),
    ("p", "MetaDAO is the closest institutional analogue. It presents itself as a market for permissionless raises and shows companies that raised from large groups of small investors. Its public stories include a $250,000 raise from about 1,000 people and a $1.1 million raise from 322 investors (MetaDAO, 2026). The model uses futarchy and a market for governance. The legal wrapper is a separate question. Public materials and secondary reporting describe a structure that separates the platform from the project and requires the founder to provide identity and legal documents to the wrapper. The platform does not present itself as a standard KYC gate at sign in, but the founder is not anonymous to the legal entity. The lesson for PAIR is that a no KYC front end does not remove the legal identity of the issuer. The design can keep the room pseudonymous and still require the founder to sign a legal pack."),
    ("h2", "3.5", "Echo"),
    ("p", "Echo is a platform for early stage investing by experienced crypto investors. It offers private groups led by venture firms and leading investors, and a public sale product called Sonar. Its own description says that investments are legally managed by Echo, that the deal participants are rolled into a single entity, and that only the investor decides when to sell the tokens (Echo, 2026). The model is curated and relationship driven. The design is a useful reference: warm paper, large serif headlines, a narrow reading column, and a calm hierarchy. Echo is not a stock pair and not a performance gated token model. Its strength is trust in the lead investor. PAIR's strength is evidence in the room. The two models could complement each other."),
    ("h2", "3.6", "Colosseum"),
    ("p", "Colosseum is a hackathon and accelerator. Its public site reports more than 80,000 builders, more than 11,000 products, and a $60 million fund. The interface is an editorial arena: a serif wordmark with a red accent, a central ticket card, a line art backdrop, and a large stat. Colosseum is not a fundraising platform, but it is a design reference for how a serious builder brand can feel. The lesson is that a hackathon can be a legitimacy machine. The PAIR design borrows the serif confidence and the thin rules, but it does not borrow the arena metaphor. The product is a room, not a stadium."),
    ("h2", "3.7", "Maat"),
    ("p", "Maat is the pace setter in the Agentic Stock Finance track. It is live on Base mainnet, unaudited, and built with Solidity 0.8.28, a TypeScript agent on Claude, B20 stocks, Chainlink equity feeds, Aerodrome Slipstream, Aave V4, and a Coinbase CDP server wallet. The vault holds a small treasury and checks every proposed trade against nine rules. Every decision is a public event. The README tells the story of a refusal on Thanksgiving night, when the US market was closed but the tokenized stocks were still trading (Maat, 2026). The lesson is that a live mainnet artifact with a public decision log is a powerful traction signal. PAIR is behind on shipping. Its answer is not to claim a live market. Its answer is to make the testnet honest, the demo labeled, and the integration coherent. The hackathon rewards traction. A testnet with real users and real room activity can still show traction, but it cannot match a mainnet vault. The strategy must be to ship a narrow testnet loop, document it, and build in public."),
    ("table", {
        "caption": "Table 2. Competitive matrix. The symbols are descriptive, not a score.",
        "head": ["Platform", "Product gate", "Stock pair", "Founder cap", "Milestone tranches", "Room for every investor", "Agents", "Live status"],
        "widths": [22, 20, 18, 18, 22, 24, 18, 22],
        "rows": [
            ["PAIR (design)", "Yes", "Yes", "30 percent", "Yes, 30 30 20 20", "Yes", "Proof and Signal", "Testnet prototype"],
            ["MetaDAO", "Partial", "No", "Market set", "No", "Market", "No", "Live"],
            ["Echo", "Curated", "No", "Deal set", "No", "Private group", "No", "Live"],
            ["Colosseum", "Hackathon", "No", "No", "No", "No", "No", "Live"],
            ["Maat", "Working vault", "B20 stocks", "No token", "Vault rules", "No", "Claude proposer", "Base mainnet"]
        ]
    }),

    ("h1", "4", "The PAIR Model", "4 The PAIR Model"),
    ("lead", "PAIR is a stock paired launchpad for products that already work. The raise is the receipt. The room is the product."),
    ("h2", "4.1", "Principles"),
    ("bullets", [
        "Proof before raise. A working product, a demo, or a live console is the entry ticket.",
        "Fixed supply. The token supply is set at launch and cannot be inflated by the founder.",
        "Founder cap. The founder allocation is at most 30 percent and starts at zero at close.",
        "Performance unlock. Founder tokens unlock 10 percent at each of three milestones, on an investor vote.",
        "One room. Every wallet that backs the build enters the same room as the founder.",
        "Stock pair. The token is paired against a tokenized equity, and the stock in the pool belongs to the liquidity providers.",
        "No platform token. The platform earns a cash fee, not a supply allocation.",
        "Testnet first. The demo is open and no funds move. Mainnet is a separate legal and technical step."
    ]),
    ("h2", "4.2", "Actors"),
    ("p", "The founder builds the product, provides evidence, answers the room, and requests each tranche. The investor commits USDC, enters the room, reviews evidence, and votes. The platform operates the raise, the room, the pair, and the fee. The review agents produce the Proof and Signal reports. The board is a small panel that reviews appeals and the platform custody reserve. The liquidity provider seeds the stock and token pool. The stock issuer and the authorized participant operate the B20 stock. The legal wrapper holds the project entity in the mainnet path. The auditor reviews the contracts and the evidence. The community holds the 10 percent allocation and votes after the vest."),
    ("h2", "4.3", "The raise lifecycle"),
    ("table", {
        "caption": "Table 3. The PAIR raise lifecycle.",
        "head": ["Stage", "What happens", "Capital state", "Gate"],
        "widths": [30, 78, 34, 32],
        "rows": [
            ["Apply", "Founder submits the product, the X account, the GitHub, and the evidence", "None", "Proof agent"],
            ["Vet", "Proof and Signal reports; human panel; appeal window", "None", "Clear or appeal"],
            ["Open", "The raise page and the room open; commitments begin", "Committed USDC", "Minimum raise"],
            ["Close", "If the minimum is met, the raise closes and the pair is seeded", "30 percent released", "Minimum met"],
            ["Milestone 1", "Evidence is posted; investors vote; the tranche is released on a pass", "30 percent", "Quorum and majority"],
            ["Milestone 2", "Second evidence pack; vote; release", "20 percent", "Quorum and majority"],
            ["Milestone 3", "Third evidence pack; vote; release", "20 percent", "Quorum and majority"],
            ["Graduate", "The project may apply for a mainnet wrapper and a public market", "100 percent released", "Legal and audit"]
        ]
    }),
    ("h2", "4.4", "The room"),
    ("p", "The room is the product. Every investor gets a seat, regardless of ticket size. The room holds the pinned milestone, the evidence, the founder updates, the investor questions, the vote, and the rules. The founder cannot hide from the room. The investor cannot claim that the information was not available. The room is read by the server, and the position is checked before access. The room is not a public social network. It is a private, evidence first space. The small investor sees the same data room as the large investor. This is the core democratic claim of the design: capital size does not determine information access. The room also reduces the cost of monitoring for the small investor, because the questions and answers are shared."),
    ("h2", "4.5", "Proof of build"),
    ("p", "The proof of build has four layers. The first is the product. A live console, a public repo, a demo, or a product with users. The second is the evidence. Revenue, usage, contracts, or a data room. The third is the founder. An X account, a track record, a public build log, and an Ethos credibility signal. The fourth is the fraud check. The agent looks for fraud accusations, scam calls, sanctioned addresses, and prior defaults. The user's original rules are hard gates: more than 10 fraud accusations, fewer than 10 project posts, fewer than 300 followers, or an X account younger than 3 months blocks the raise. The Ethos score is a booster, not a gate. The agents recommend. A human panel decides. The appeal is open for 7 days. The design does not pretend that a language model can replace due diligence. It uses the model to reduce the cost of the first pass and to make the red flags visible."),
    ("h2", "4.6", "The stock pair"),
    ("p", "The token is paired against a tokenized stock at launch. The pair pool holds the stock and the token. The stock belongs to the liquidity providers. The token does not give the holder a claim on the stock. The pair gives the market a real unit to quote. The chart is quoted in both units. The stock is the reference, not the collateral. The pool is seeded with 20 percent of the raise and the liquidity tokens are locked for 12 months. The lock reduces the risk of a liquidity pull. The pool earns fees. The liquidity provider bears the inventory risk. The design is transparent about the risk: the pair is a market, not a promise."),
    ("h2", "4.7", "The token"),
    ("p", "The token is a financial governance token with a fixed supply. The founder allocation is at most 30 percent. The investor allocation at full subscription is 15 percent. The project treasury is 25 percent. The platform custody reserve is 20 percent. The community allocation is 10 percent. The treasury figure in the interface is the combined 45 percent of the project treasury and the platform custody reserve. The platform does not take a token allocation. It earns a cash fee of 3 to 5 percent on the raise. The platform custody reserve holds the unsold supply. It is nonvoting. It can be released to the founder only if the founder has not reached 30 percent and the board approves. If the founder has reached 30 percent, the reserve can be sold to shareholders or the board only with investor approval. The unearned founder allocation stays unissued. The founder tokens unlock 10 percent per milestone. The community allocation vests over 24 months. The treasury tokens do not vote."),
    ("table", {
        "caption": "Table 4. Token allocation at a fully subscribed raise. The platform custody reserve is 20 percent in the base case and 10 percent in the low reserve case.",
        "head": ["Holder", "Base case", "Low reserve case", "Voting", "Unlock"],
        "widths": [42, 26, 30, 26, 50],
        "rows": [
            ["Founder", "30 percent", "30 percent", "No on milestones", "10 percent per milestone, none at close"],
            ["Investors", "15 percent", "15 percent", "Yes, capped at 10 percent per wallet", "At close"],
            ["Project treasury", "25 percent", "35 percent", "No", "Multisig, 12 month lock"],
            ["Platform custody reserve", "20 percent", "10 percent", "No", "Board release, investor approval"],
            ["Community", "10 percent", "10 percent", "Yes after vest", "24 month vest"],
            ["Platform", "0 percent", "0 percent", "No", "3 to 5 percent cash fee"]
        ]
    }),
    ("h2", "4.8", "The agents"),
    ("p", "Proof and Signal are the two review agents. Proof checks identity, build, and fraud. Signal checks attention, evidence, crowding, and white space. The Proof report has a hard gate and a score. The Signal report has four scores, a confidence, and a source count. The reports are visible to the panel and to the room. The agents do not decide the raise. They make the first pass legible. The design is exposed to model error, prompt injection, stale data, and bias. The human panel and the appeal are the control. The agent log is public to the room. The model version is recorded. The report is dated. The system is designed to be contestable."),
    ("table", {
        "caption": "Table 5. The agent gates and scores.",
        "head": ["Check", "Agent", "Rule", "Outcome"],
        "widths": [34, 24, 82, 34],
        "rows": [
            ["Fraud accusations", "Proof", "More than 10 calls of scam or fraud on the X account or a prior name", "Hard block"],
            ["Project posts", "Proof", "Fewer than 10 posts about the project on the founder's X account", "Hard block"],
            ["Audience", "Proof", "Fewer than 300 followers", "Hard block"],
            ["Account age", "Proof", "X account younger than 3 months", "Hard block"],
            ["Credibility", "Proof", "Ethos credibility score", "Booster"],
            ["Build", "Proof", "GitHub, live product, demo, console, contracts", "Score"],
            ["Identity", "Proof", "X, GitHub, public profile, prior projects", "Score"],
            ["Attention", "Signal", "Trend, search, social, capital flow", "Score"],
            ["Evidence", "Signal", "Revenue, usage, contracts, data room", "Score"],
            ["Crowding", "Signal", "Number of similar builds and recent raises", "Score"],
            ["White space", "Signal", "Gap between the trend and the current builds", "Score"]
        ]
    }),
    ("h2", "4.9", "The fee and the treasury"),
    ("p", "The platform fee is 3 to 5 percent of the raise. The fee is paid in USDC at close. The platform does not take a token allocation. The fee funds the agents, the legal review, the audit, the hosting, and the team. The project treasury is a multisig with the founder, a lead investor, and an independent signer. The treasury is locked for 12 months and does not vote. The platform custody reserve is held by the platform and released only by the board. The design is deliberately conservative. The platform should not be able to print supply, and the founder should not be able to mint a new round without the room."),
    ("h2", "4.10", "Testnet and mainnet"),
    ("p", "The testnet is Base Sepolia. The testnet contracts are MockUSDC with 6 decimals, MockStock with 8 decimals and B20 style policy, ProjectToken with 18 decimals, RaiseEscrow, and PairPool. The mock stock uses a multiplier of 1.0 and an allow all policy. The demo uses the live stock feed for the pair chart. No funds move. The mainnet path is a separate project. It needs a legal opinion, a wrapper, an audit, a stock issuer or authorized participant, and an eligibility layer at the capital edge. The testnet is allowed to be fully open. The mainnet is not. The interface says this in the demo notice, the rail note, and the footer."),

    ("h1", "5", "Mechanism Design", "5 Mechanism Design"),
    ("lead", "The model is simple enough to explain in a room and formal enough to test. The invariants are the constitution."),
    ("h2", "5.1", "Definitions and invariants"),
    ("p", "Let S be the fixed token supply. Let F be the founder allocation, I the investor allocation, T the project treasury, P the platform custody reserve, and C the community allocation. The supply identity is S = F + I + T + P + C. The founder cap is F at most 0.30S. The base case is F = 0.30S, I = 0.15S, T = 0.25S, P = 0.20S, and C = 0.10S. The low reserve case is P = 0.10S and T = 0.35S. The platform allocation is zero. The treasury and the platform reserve are nonvoting. The founder and the treasury are excluded from the milestone vote. The investor votes are capped at 10 percent of the voting supply per wallet."),
    ("equation", "S = F + I + T + P + C", "The fixed supply identity. Every allocation is a fraction of S, and the sum is one."),
    ("h2", "5.2", "The raise and the valuation"),
    ("p", "Let R be the amount raised and let the investor allocation at full subscription be 0.15S. The fully diluted valuation is FDV = R divided by 0.15. The token price is p = FDV divided by S. The pair price in stock units is q = p divided by the stock price. In the demo, R is $250,000, the FDV is $1,666,667, the supply is 22,831,050 tokens, the token price is $0.073, and the pair is 0.00042 NVDAc at a stock price of about $173.81. The numbers are illustrative. The model is scale free. The important point is that the valuation is a function of the raise and the investor allocation, not a number that the founder can change after the close."),
    ("equation", "FDV = R / 0.15", "The fully diluted valuation at a fully subscribed raise."),
    ("p", "If the raise is under subscribed at 64 percent, the sold investor allocation is 0.096S, and the unsold 0.054S remains in the platform custody reserve. The founder does not receive the unsold supply automatically. The reserve can be released only under the rule in Chapter 4. The design is deliberately strict. The founder's incentive is to raise the full amount, not to leave supply on the table for a later grant."),
    ("h2", "5.3", "Tranche release"),
    ("table", {
        "caption": "Table 6. Tranche release schedule. The percentages are of the amount raised, not of the target.",
        "head": ["Tranche", "Share of raise", "Amount on a $160,000 raise", "Condition"],
        "widths": [34, 30, 50, 60],
        "rows": [
            ["Close", "30 percent", "$48,000", "Minimum raise met"],
            ["Milestone 1", "30 percent", "$48,000", "Evidence and vote"],
            ["Milestone 2", "20 percent", "$32,000", "Evidence and vote"],
            ["Milestone 3", "20 percent", "$32,000", "Evidence and vote"]
        ]
    }),
    ("p", "The vote opens when the founder posts the evidence pack. The quorum is 20 percent of the invested token supply. The pass threshold is more than 50 percent of the votes cast. The founder and the treasury cannot vote. Each wallet is capped at 10 percent of the voting supply. The vote is recorded onchain in the mainnet path and in the testnet escrow in the demo. If the vote fails, the tranche stays locked and the founder can revise the evidence and request a second vote after a cooling period. If the founder cannot pass two consecutive votes, the board can start a wind down and return the remaining treasury to the investors."),
    ("h2", "5.4", "Under subscription and founder continuity"),
    ("p", "If the raise closes below the minimum, every commitment is refunded. If the raise closes at or above the minimum, the founder may build with what was raised. There is no second vote on whether to build. The founder can buy unsold supply at the same price with investor approval. The platform custody reserve is the source. If the founder has already reached the 30 percent cap, the reserve cannot be released to the founder. It can be sold to the shareholders or the board with investor approval. If the founder leaves, the unvested founder allocation returns to the project treasury, the intellectual property is assigned to the project entity, and the room moves to a wind down vote. The investors decide whether to continue with a new lead or to return the remaining treasury."),
    ("h2", "5.5", "The pair and the price"),
    ("p", "The pair pool is seeded at close with 20 percent of the raise. The pool holds the stock and the token in a constant product market maker. The liquidity tokens are locked for 12 months. The pool earns a fee on each swap. The price is a market price, not a fundamental value. The stock feed is a reference. The pair does not give the token a claim on the stock. The pool is exposed to impermanent loss, inventory risk, and oracle risk. The design mitigates the oracle risk with a Chainlink feed and a time weighted average price. The design mitigates the inventory risk with a 12 month lock and a transparent seed. The design does not eliminate the risk. The room sees the pool address and the lock."),
    ("equation", "q = p / stock price", "The pair price in stock units. The USD price is p. The stock price is the reference."),
    ("h2", "5.6", "Propositions"),
    ("p", "Proposition 1. If the founder's unvested allocation is forfeited on failure and the tranche release is conditional on evidence, then the founder's payoff is increasing in the quality of the evidence, and the gain from a false claim is reduced. The intuition is a bonding argument. The founder posts a bond in the form of unvested tokens. A false claim can win one tranche, but it raises the probability that the later tranches fail and the bond is lost. The condition is that the bond is large relative to the short term gain and that the vote is informative."),
    ("p", "Proposition 2. If every investor has access to the same room and the vote has a quorum and a per wallet cap, then the cost of verifying the evidence is lower for the small investor and the risk of a single wallet capture is lower. The intuition is an information aggregation argument. The room is a shared monitoring technology. The cap is a contestability device. The condition is that the room is not captured by the founder and that the vote is not a rubber stamp."),
    ("p", "Proposition 3. The stock pair gives the market a real numeraire and reduces the no floor problem, but it does not eliminate speculation. The pair price is a market signal. It is not a fundamental value. The condition is that the stock is liquid and the policy allows the pool to hold it. The spike suggests the secondary transfer can pass. It does not prove the pool can hold the stock under the issuer policy."),
    ("p", "Proposition 4. The 30 percent founder cap is a credible commitment only if the cap is enforced by the contract and the unsold supply is held outside the founder's control. A cap that is a promise in a document is not a cap. The condition is that the token contract has no mint function for the founder and that the platform custody reserve is a separate multisig."),
    ("h2", "5.7", "Failure modes"),
    ("table", {
        "caption": "Table 7. Failure modes and mitigations.",
        "head": ["Failure", "Mechanism", "Mitigation", "Residual risk"],
        "widths": [32, 64, 58, 20],
        "rows": [
            ["Founder fraud", "False evidence, fake users, hidden prior default", "Proof agent, room, staged tranches, appeal", "High"],
            ["Milestone gaming", "Cosmetic metrics that meet the letter of the milestone", "Evidence definitions, investor vote, independent review", "Medium"],
            ["Voter apathy", "Low turnout, quorum failure", "Room notifications, 20 percent quorum, delegate option", "Medium"],
            ["Collusion", "Concentrated wallets, vote buying", "10 percent cap, public vote, dispute window", "Medium"],
            ["Oracle risk", "Stale or manipulated stock feed", "Chainlink feed, time weighted price, circuit breaker", "Medium"],
            ["Policy risk", "Stock issuer blocks the pool or the transfer", "Pre flight isAuthorized checks, legal review, fallback stock", "High"],
            ["Smart contract exploit", "Reentrancy, rounding, access control", "Audit, fuzzing, invariants, bug bounty", "High"],
            ["Regulatory action", "The token or the stock pair is deemed a security", "Legal wrapper, eligibility, disclosure, jurisdiction choice", "High"],
            ["Liquidity withdrawal", "LP unlocks and exits", "12 month lock, transparent terms, incentives", "Medium"],
            ["Agent error", "False positive, defamation, stale data", "Human panel, appeal, logs, model version", "Medium"]
        ]
    }),
]
