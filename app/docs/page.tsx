import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { explorerAddress } from "@/lib/contracts";
import { LIVE_PROJECT } from "@/lib/live-project";
import { FAUCET_LABEL, FAUCET_URL } from "@/lib/faucet";

export const metadata = {
  title: "Documentation / PAIR",
  description:
    "The PAIR operating manual: the stock paired raise, the token terms, the proof agents, the contracts, the track fit, and the test evidence."
};

const factory = "0xAf1a697229f4626CEfB75C5fe7151498c5935E05";
const stock = "0x0F1Ce13781C556c8E1bA6DbA2295e7F5c34496c4";
const poolFactory = "0x9b80B3F1F196FB4b46dD203f07d327771fe7f899";

const contracts = [
  { label: "Factory", value: factory, note: "Creates a project token and a raise." },
  { label: "Test stock", value: stock, note: "NVDAc test stock on Base Sepolia." },
  { label: "Pool factory", value: poolFactory, note: "Opens the pair pool at finalize." },
  { label: "NearHr raise", value: LIVE_PROJECT.raise, note: "The live project on this site." },
  { label: "NearHr token", value: LIVE_PROJECT.token, note: "The NHR project token." }
];

const toc = [
  ["what", "What PAIR is"],
  ["loop", "The loop"],
  ["terms", "Token terms"],
  ["agents", "The agents"],
  ["contracts", "Contracts"],
  ["fit", "Base track fit"],
  ["run", "Run and test"],
  ["limits", "Limits"]
] as const;

export default function DocsPage() {
  return (
    <>
      <main className="wrap docs-page">
        <header className="docs-hero">
          <div className="eyebrow">Documentation / Base Sepolia</div>
          <h1>The whole loop.</h1>
          <p className="docs-lead">
            PAIR is a stock paired launchpad for products that already work. Founders raise against a live product,
            every project token is paired with a tokenized stock, and every investor gets a room with the founder.
          </p>
          <div className="docs-hero-links">
            <Link className="btn btn-primary" href={LIVE_PROJECT.buildHref}>
              Open NearHr
            </Link>
            <Link className="btn btn-ghost" href="/agents/research">
              Read the proof desk
            </Link>
            <a className="docs-text-link" href="/research/PAIR_Research_Monograph.pdf">
              Read the monograph <span aria-hidden="true">↗</span>
            </a>
            <a className="docs-text-link" href="https://github.com/sugoidaowarrior/pair" target="_blank" rel="noreferrer">
              Source on GitHub <span aria-hidden="true">↗</span>
            </a>
          </div>
          <div className="docs-meta">
            <span>Base Sepolia</span>
            <span>No KYC on testnet</span>
            <span>Milestone locked founder supply</span>
            <span>Research by Obadaini Philip</span>
          </div>
        </header>

        <div className="docs-layout">
          <aside className="docs-toc" aria-label="Documentation sections">
            <div className="label">On this page</div>
            {toc.map(([id, label]) => (
              <a href={`#${id}`} key={id}>
                {label}
              </a>
            ))}
            <a className="docs-toc-live" href={LIVE_PROJECT.raiseHref}>
              Live raise <span aria-hidden="true">→</span>
            </a>
          </aside>

          <article className="docs-body">
            <section className="docs-section" id="what">
              <div className="docs-kicker">01 / The product</div>
              <h2>Build first. Then raise.</h2>
              <p className="docs-intro">
                Most launches raise against a story. PAIR raises against a working product. The founder opens with a
                live build, a public X account, and evidence the room can inspect. The raise is the next step, not the
                first one.
              </p>
              <div className="docs-columns">
                <div>
                  <h3>What the founder gets</h3>
                  <p>
                    A fixed supply project token, a raise with a soft cap and a hard cap, a milestone path, and a room
                    with the people backing the build.
                  </p>
                </div>
                <div>
                  <h3>What the investor gets</h3>
                  <p>
                    A readable founder dossier, a live position, a seat in the room, and a vote before the next founder
                    tranche unlocks.
                  </p>
                </div>
              </div>
              <div className="docs-callout">
                <b>The stock is the pair.</b>
                <p>
                  The project token is paired with a tokenized stock, so the market has a reference asset from day one.
                  On testnet the stock is NVDAc. It is a test asset and gives no rights in NVIDIA.
                </p>
              </div>
            </section>

            <section className="docs-section" id="loop">
              <div className="docs-kicker">02 / The loop</div>
              <h2>One path, five moves.</h2>
              <div className="docs-steps">
                {[
                  ["I", "Build", "Ship the product. Put the live URL, the evidence, and the founder X on the table."],
                  ["II", "Pair", "Create the project token and pair it with the test stock. Supply is fixed at 1,000,000."],
                  ["III", "Raise", "Commit testnet ETH between the soft cap and the hard cap. If the soft cap misses, the raise can refund."],
                  ["IV", "Prove", "The proof agent reads the founder and the build. The signal agent reads the room around it. The dossier shows every gate."],
                  ["V", "Unlock", "The close releases 10 percent of the raise to founder cash. M1 and M2 release 10 percent each. The other 70 percent stays in the project treasury and needs a milestone budget vote."]
                ].map(([number, title, copy]) => (
                  <div className="docs-step" key={number}>
                    <span className="docs-step-number">{number}</span>
                    <div>
                      <h3>{title}</h3>
                      <p>{copy}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="docs-note">
                Need testnet ETH? Use the{" "}
                <a href={FAUCET_URL} target="_blank" rel="noreferrer">
                  {FAUCET_LABEL}
                </a>
                . Fund the browser wallet before you commit or launch.
              </p>
              <p className="docs-note">
                The raise is denominated in testnet ETH. USDC is the NearHr payroll payout rail, not the raise currency.
              </p>
              <p className="docs-note">
                The live NearHr project on this site is the reference loop. The test raise from the app is a real
                Base Sepolia transaction and never appears on `/builds`.
              </p>
            </section>

            <section className="docs-section" id="terms">
              <div className="docs-kicker">03 / The terms</div>
              <h2>Fixed supply. Slow founder unlock.</h2>
              <div className="docs-table-wrap">
                <table className="docs-table">
                  <thead>
                    <tr>
                      <th>Bucket</th>
                      <th>Share</th>
                      <th>Release</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td>Founder</td><td>30%</td><td>12 month cliff, then 36 month linear release. No founder tokens at close.</td></tr>
                    <tr><td>Investors</td><td>50%</td><td>Claimed after the raise succeeds</td></tr>
                    <tr><td>Liquidity</td><td>15%</td><td>Paired with the test stock when the raise finalizes</td></tr>
                    <tr><td>Treasury</td><td>5%</td><td>Protocol reserve</td></tr>
                  </tbody>
                </table>
              </div>
              <p className="docs-note">
                Founder cash is capped at 30 percent of the raise: 10 percent at close and 10 percent after each of the
                first two milestone votes. The remaining 70 percent is project treasury. Each milestone vote also
                approves a budget recipient and amount, and the founder wallet cannot receive that budget.
              </p>
              <div className="docs-columns">
                <div>
                  <h3>Founder guardrail</h3>
                  <p>
                    The founder cannot withdraw the next tranche alone. Investors vote, quorum applies, and a rejected
                    vote can be retried without freezing the raise.
                  </p>
                </div>
                <div>
                  <h3>Investor guardrail</h3>
                  <p>
                    A failed raise can refund. A successful raise can be claimed. The contract enforces the cap, the
                    deadline, the quorum, and the one vote per wallet rule.
                  </p>
                </div>
              </div>
            </section>

            <section className="docs-section" id="agents">
              <div className="docs-kicker">04 / The agents</div>
              <h2>Two readings, never a rubber stamp.</h2>
              <div className="docs-agent-grid">
                <div className="docs-agent">
                  <div className="label">Proof agent</div>
                  <h3>The founder, line by line.</h3>
                  <p>
                    Ten checks: X ownership, account age, audience, recent project posts, fraud flags, Ethos, identity,
                    the live build, the evidence page, and the founder wallet.
                  </p>
                  <p>
                    Verified needs 85 or more. Conditional needs 60 or more and a complete source set. Every hard gate is
                    shown with its source, threshold, reason, and weight.
                  </p>
                </div>
                <div className="docs-agent">
                  <div className="label">Signal agent</div>
                  <h3>The room around the build.</h3>
                  <p>
                    Four readings: attention, evidence, crowding, and white space. It reads X, Ethos, GitHub, Hacker
                    News, the live build, the evidence page, and the raise.
                  </p>
                  <p>
                    The output is a thesis with a confidence and a source count. It is a hint for the room, not an
                    investment verdict.
                  </p>
                </div>
              </div>
              <div className="docs-callout">
                <b>Agents recommend. A human panel decides.</b>
                <p>
                  The dossier is public in the project Proof tab and at `/agents/research`. The report JSON is at
                  `/api/agents/report`. A missing source is shown as pending, never as a pass or a block.
                </p>
              </div>
            </section>

            <section className="docs-section" id="contracts">
              <div className="docs-kicker">05 / The contracts</div>
              <h2>The deployed pair.</h2>
              <p className="docs-intro">
                Base Sepolia chain id 84532. The addresses below are the live deployment used by the app and the agents.
              </p>
              <div className="docs-contract-list">
                {contracts.map((item) => (
                  <a
                    className="docs-contract"
                    href={explorerAddress(item.value)}
                    key={item.label}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span>{item.label}</span>
                    <b>{item.value}</b>
                    <em>{item.note}</em>
                  </a>
                ))}
              </div>
              <p className="docs-note">
                The contracts have 31 Foundry tests. They are not audited. The testnet assets have no real value.
              </p>
            </section>

            <section className="docs-section" id="fit">
              <div className="docs-kicker">06 / Base Stocks Maxxing Season</div>
              <h2>Where PAIR fits.</h2>
              <div className="docs-fit-grid">
                <div className="docs-fit">
                  <span className="label">Primary track</span>
                  <h3>Programmable Stock Markets</h3>
                  <p>
                    PAIR is market infrastructure for stock linked raises: a factory, a raise primitive, a milestone
                    vote, and a stock paired pool. The primitive is the product.
                  </p>
                </div>
                <div className="docs-fit">
                  <span className="label">Secondary track</span>
                  <h3>Agentic Stock Finance</h3>
                  <p>
                    The proof and signal agents research the founder and the build before capital moves. They read the
                    raise, the stock pair, and the public record, then publish the source trail.
                  </p>
                </div>
              </div>
              <p className="docs-note">
                The official rules say testnet submissions are not judged less favorably. The judging emphasis is
                traction, product, and building in public. The product and the loop are live. External usage is the work
                that decides the entry.
              </p>
              <p className="docs-note">
                Season deadline: December 12, 2026 at 11:59 PM UTC. Submission needs a public X post with a video demo
                tagged @buildonbase and the official form.
              </p>
            </section>

            <section className="docs-section" id="run">
              <div className="docs-kicker">07 / Run it</div>
              <h2>From clone to test.</h2>
              <div className="docs-code">
                <code>npm install</code>
                <code>cp .env.example .env.local</code>
                <code>npm run dev</code>
              </div>
              <p>
                Fill `AUTH_SECRET`, `APP_URL`, the Google client values, and `NEXT_PUBLIC_PAIR_FACTORY` in `.env.local`.
                Without Google credentials, `npm run dev:session` prints a local session token for the protected routes.
              </p>
              <div className="docs-code">
                <code>npm run build</code>
                <code>npm run test:app</code>
                <code>npm run test:contracts</code>
              </div>
              <p className="docs-note">
                The app suite needs the production build running. The contract suite uses Foundry. The current record is
                9 app tests and 31 contract tests. The onchain smoke test, transaction hashes, gas used, and the live
                readback are in the verification record on GitHub.
              </p>
            </section>

            <section className="docs-section" id="limits">
              <div className="docs-kicker">08 / Limits</div>
              <h2>What this is not.</h2>
              <div className="docs-limits">
                <p>No KYC is a testnet choice. It is not a mainnet compliance plan.</p>
                <p>No real funds. The test stock and the project tokens have no value.</p>
                <p>No external audit. The contracts pass all 31 tests and have an internal review in <a href="https://github.com/sugoidaowarrior/pair/blob/main/docs/contract-audit.md">the contract review</a>. They are not ready for mainnet money.</p>
                <p>No securities offer. The project token is likely a security in most markets. A mainnet launch needs counsel, a legal wrapper, and a transfer policy.</p>
                <p>No exchange claim. A stock and token pool is a secondary market in two assets. Mainnet needs a legal review.</p>
              </div>
            </section>

            <footer className="docs-end">
              <div className="eyebrow">PAIR / Documentation</div>
              <p>
                The live loop is on Base Sepolia. Start with NearHr, then read the proof desk, then open the raise.
              </p>
              <div className="docs-hero-links">
                <Link className="btn btn-primary" href={LIVE_PROJECT.buildHref}>
                  Open NearHr
                </Link>
                <Link className="btn btn-ghost" href="/agents/research">
                  Proof desk
                </Link>
                <a className="docs-text-link" href={LIVE_PROJECT.raiseHref}>
                  Live raise <span aria-hidden="true">→</span>
                </a>
              </div>
            </footer>
          </article>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
