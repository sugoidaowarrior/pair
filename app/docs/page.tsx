import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { explorerAddress } from "@/lib/contracts";
import { LIVE_PROJECT } from "@/lib/live-project";
import { FAUCET_LABEL, FAUCET_URL, USDC_FAUCET_LABEL, USDC_FAUCET_URL } from "@/lib/faucet";

export const metadata = {
  title: "Documentation / PAIR",
  description:
    "The PAIR v2 operating manual: USDC settlement, dual USDC and test stock pools, zero upfront founder cash, proof gated tranches, capped TWAB voting, and the dead man's switch."
};

const factory = "0x7CeF7204a8190cf0265Cc32072196B98bAB4C7Db";
const usdc = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";
const compliance = "0x609a079C1912A0B6F8E05Bc8C06500a25005DDA2";
const policyRegistry = "0x0F6F5b81359d7B833FCA4d56d31edfb53535EB1C";
const poolFactory = "0xBAcf124A70722B57b3a2bee69a6E2F4dBc69F660";
const raiseImplementation = "0xe212b00D741534067E26431c041270b0Ab12d6Ff";
const stockToken = "0xFb32E5fB733cf5E77C2e8c17de6Ccf08FA45A29b";

const contracts = [
  { label: "Factory", value: factory, note: "PAIR v2 factory, live on Base Sepolia." },
  { label: "USDC", value: usdc, note: "Circle native test USDC on Base Sepolia, 6 decimals. Get it at the Circle faucet." },
  { label: "Compliance adapter", value: compliance, note: "Stub. Returns STOCK_PAIRED_TESTNET." },
  { label: "Policy registry", value: policyRegistry, note: "Testnet B20 policy registry for the stock side." },
  { label: "Pool factory", value: poolFactory, note: "Opens the USDC pool and the test stock pool at finalize." },
  { label: "Raise implementation", value: raiseImplementation, note: "Clone target for each raise." },
  { label: "Test stock", value: stockToken, note: "Mock NVDAc. No claim on any real security." },
  { label: "NearHr raise", value: LIVE_PROJECT.raise, note: "The live PAIR v2 raise on this site." },
  { label: "NearHr token", value: LIVE_PROJECT.token, note: "The NHR project token, fixed 1,000,000 supply." }
];

const toc = [
  ["what", "What PAIR is"],
  ["loop", "The loop"],
  ["compare", "V1 vs V2"],
  ["terms", "Token terms"],
  ["proof", "Evidence and exit"],
  ["contracts", "Contracts"],
  ["roadmap", "Roadmap"],
  ["run", "Run and test"],
  ["limits", "Limits"]
] as const;

export default function DocsPage() {
  return (
    <>
      <main className="wrap docs-page">
        <header className="docs-hero">
          <div className="eyebrow">Documentation / Base Sepolia / V2</div>
          <h1>The whole loop.</h1>
          <p className="docs-lead">
            PAIR is a launchpad for products that already work. V2 raises settle in USDC, seed a USDC pool and a test
            stock pool at finalize, pay the founder zero cash at close, unlock four tranches only after founder evidence
            and a token holder vote, and arm a dead man&apos;s switch with a ragequit button from block zero.
          </p>
          <p className="docs-note">
            Version names: this upgrade is PAIR v2. A live v2 raise settles in test USDC and seeds two pools at finalize:
            one with test USDC and one with a mock test stock. The stock side is a testnet mock behind a compliance
            adapter stub. It is not a compliant security offering.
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
            <span>Zero upfront founder cash</span>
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
                    A fixed supply project token, a USDC raise with a soft cap and a hard cap, four proof gated
                    tranches, and a room with the people backing the build.
                  </p>
                </div>
                <div>
                  <h3>What the investor gets</h3>
                  <p>
                    A readable founder dossier, a live position, a seat in the evidence room, capped TWAB voting on
                    every tranche, and an automatic exit if governance fails.
                  </p>
                </div>
              </div>
              <div className="docs-callout">
                <b>PAIR v2 is live on Base Sepolia.</b>
                <p>
                  The PAIR v2 factory, Circle native test USDC, test stock, and NearHr raise are deployed and read by this site. The contracts
                  pass 33 Foundry tests and the app passes 9 tests on a production build. No mainnet claim is made.
                </p>
              </div>
              <div className="docs-callout">
                <b>Stock pool proof is live.</b>
                <p>
                  A throwaway 2 USDC verification raise on the previous suite hit its hard cap and finalized on Base
                  Sepolia with both pools open. The mechanics are unchanged in this suite; only the settlement asset
                  moved to Circle native test USDC. The USDC pool holds 100,000 project tokens and 0.4 test USDC. The
                  stock pool holds 50,000 project tokens and 50,000 mock NVDAc, and its LP sits in its own locker. Inspect the{" "}
                  <a
                    href="https://sepolia.basescan.org/tx/0x27a9669cad5c9e2ebb077274b48a6a99dd8b18a8601450f2bb539e877ac35b83"
                    target="_blank"
                    rel="noreferrer"
                  >
                    finalize transaction
                  </a>{" "}
                  or the{" "}
                  <a
                    href="https://sepolia.basescan.org/address/0x4c8A179720a36BC541c8833C4A38Fa27FC50eaB6"
                    target="_blank"
                    rel="noreferrer"
                  >
                    stock pool
                  </a>
                  . It is a verification check, not a surfaced live project.
                </p>
              </div>
            </section>

            <section className="docs-section" id="loop">
              <div className="docs-kicker">02 / The loop</div>
              <h2>One path, six moves.</h2>
              <div className="docs-steps">
                {[
                  ["I", "Build", "Ship the product. Put the live URL, the evidence, and the founder X on the table."],
                  ["II", "Raise", "Commit testnet USDC between the soft cap and the hard cap. Excess USDC is refunded pro rata if the raise is oversubscribed."],
                  ["III", "Prove", "The proof agent reads the founder and the build. The signal agent reads the room around it. The dossier shows every gate."],
                  ["IV", "Finalize", "Both pools open: 100,000 project tokens with the 20 percent USDC liquidity leg, and 50,000 project tokens with 50,000 test stock. The other 80 percent becomes the milestone treasury. The founder wallet gets zero at close."],
                  ["V", "Vote", "For each of four tranches the founder submits a live demo recording, a commit hash, a live URL, and an invoice manifest. Holders vote Approve or Reject with capped 30 day TWAB weight."],
                  ["VI", "Exit", "Two consecutive rejected milestones or 30 days past a milestone deadline trigger the dead man's switch. Milestone payouts freeze and eligible holders ragequit for a pro rata share of the treasury."]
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
                Need testnet ETH for gas? Use the{" "}
                <a href={FAUCET_URL} target="_blank" rel="noreferrer">
                  {FAUCET_LABEL}
                </a>
                . Need test USDC? Use the{" "}
                <a href={USDC_FAUCET_URL} target="_blank" rel="noreferrer">
                  {USDC_FAUCET_LABEL}
                </a>{" "}
                and choose Base Sepolia. Raise commitments settle in Circle native test USDC, so testers need no bridge.
              </p>
              <p className="docs-note">
                Live raises seed a project token/USDC pool and a project token/test stock pool at finalize. The stock side
                is a mock test asset behind a testnet compliance stub. It is not a compliant security offering.
              </p>
              <p className="docs-note">
                The NearHr project on this site is the live PAIR v2 raise. A test raise from the app is a real
                Base Sepolia transaction and never appears on `/builds`.
              </p>
            </section>

            <section className="docs-section" id="compare">
              <div className="docs-kicker">03 / V1 vs V2</div>
              <h2>What changed and why.</h2>
              <div className="docs-table-wrap">
                <table className="docs-table">
                  <thead>
                    <tr>
                      <th>Area</th>
                      <th>V1 reference</th>
                      <th>V2 architecture</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td>Settlement</td><td>Testnet ETH</td><td>USDC with 6 decimals</td></tr>
                    <tr><td>Founder cash</td><td>10 percent at close, then two milestone tranches, 30 percent lifetime cap</td><td>0 percent at close. Vendor reimbursement cap constant is 0 bps. Four proof gated tranches of the 80 percent treasury</td></tr>
                    <tr><td>Milestones</td><td>Three gates with a recipient and amount budget vote</td><td>Four gates with mandatory demo URI, commit hash, live URL, and invoice manifest</td></tr>
                    <tr><td>Voting</td><td>Original contribution weight, founder and treasury excluded</td><td>min(accepted USDC contribution, 30 day token TWAB converted at the final raise rate). Founder, treasury, USDC pool, test stock pool, and both LP lockers excluded</td></tr>
                    <tr><td>Exit</td><td>No automatic exit. A failed raise could refund</td><td>Permissionless dead man&apos;s switch after two rejections or 30 days past a milestone deadline, then atomic pro rata ragequit</td></tr>
                    <tr><td>Treasury</td><td>ETH held by the raise</td><td>USDC held by the raise, with an optional ERC 4626 vault hook that is disabled by default on testnet</td></tr>
                    <tr><td>Pair legs</td><td>Test stock NVDAc</td><td>Two pools: project token/USDC (100,000 tokens) and project token/test stock (50,000 tokens)</td></tr>
                    <tr><td>Oversubscription</td><td>Cap enforcement only</td><td>Exact pro rata refund liability. Excess USDC is claimable after finalize</td></tr>
                    <tr><td>Supply</td><td>1,000,000 fixed</td><td>1,000,000 fixed. No admin mint, no emissions</td></tr>
                  </tbody>
                </table>
              </div>
              <div className="docs-callout">
                <b>MetaDAO locks 100 percent of raised USDC in an onchain treasury with a time based monthly budget allowance.</b>
                <p>
                  PAIR does not claim MetaDAO hands the founder the cash at close. The contrast is narrower and
                  sharper. MetaDAO trusts a calendar plus a reactive veto. PAIR trusts proof. MetaDAO locked the money
                  on a calendar and asks traders to bet on whether to stop the spend. PAIR locks the money behind proof,
                  puts the live demo inside the token gated room, caps supply forever, and builds the refund button into
                  block zero.
                </p>
              </div>
            </section>

            <section className="docs-section" id="terms">
              <div className="docs-kicker">04 / The terms</div>
              <h2>Fixed supply. Zero cash at close.</h2>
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
                    <tr><td>Founder</td><td>30% / 300,000</td><td>12 month cliff, then 36 month linear release. No founder tokens at close.</td></tr>
                    <tr><td>Investors</td><td>50% / 500,000</td><td>Claimed after the raise succeeds. Pro rata allocation across all commitments.</td></tr>
                    <tr><td>Liquidity</td><td>15% / 150,000</td><td>Split at finalize: 100,000 tokens with 20 percent of accepted USDC, and 50,000 tokens with 50,000 test stock. Both LP locks are 12 month cliff then 12 month linear.</td></tr>
                    <tr><td>Treasury</td><td>5% / 50,000</td><td>Protocol reserve. Treasury tokens do not vote.</td></tr>
                  </tbody>
                </table>
              </div>
              <p className="docs-note">
                Founder cash starts at 0 percent. An optional vendor invoice reimbursement path has a cap constant of
                0 bps in this deployment, so the founder wallet only ever receives a passed milestone tranche. The
                treasury is 80 percent of accepted USDC and splits into four equal tranches. The final accepted USDC
                total is hard capped at the hard cap. Excess commitments stay claimable as refunds.
              </p>
              <div className="docs-columns">
                <div>
                  <h3>Founder guardrail</h3>
                  <p>
                    The founder cannot open a milestone vote without all four evidence fields. The founder cannot vote,
                    and the founder wallet cannot be the vendor reimbursement recipient. Two rejections trigger a
                    permanent spend freeze.
                  </p>
                </div>
                <div>
                  <h3>Investor guardrail</h3>
                  <p>
                    Voting weight is min(accepted USDC contribution, 30 day TWAB converted at the final raise rate).
                    Selling all tokens takes weight to zero over the window. Flash bought tokens cannot spike weight.
                  </p>
                </div>
              </div>
            </section>

            <section className="docs-section" id="proof">
              <div className="docs-kicker">05 / Evidence and exit</div>
              <h2>The room is wired to the money.</h2>
              <div className="docs-columns">
                <div>
                  <h3>Mandatory evidence gate</h3>
                  <p>
                    A milestone proposal reverts unless the live demo recording URI, commit hash, live URL, and invoice
                    manifest URI are all non empty and at most 512 characters. The event carries all four fields so the
                    room and the voting dashboard can render them.
                  </p>
                </div>
                <div>
                  <h3>Dead man&apos;s switch</h3>
                  <p>
                    Anyone can call the trigger after two consecutive rejected milestones or 30 days past a milestone
                    deadline with no submitted proof. Liquidation freezes all later payouts. It cannot be undone.
                  </p>
                </div>
              </div>
              <div className="docs-callout">
                <b>The ragequit denominator is the live eligible supply.</b>
                <p>
                  It starts at 500,000 tokens at finalize. Claims add to an account&apos;s eligible balance. Transfers
                  move eligibility with the tokens. Tokens sent to the founder, treasury, raise, USDC pool, stock pool,
                  USDC LP locker, or stock LP locker leave the eligible supply. The payout is remaining treasury USDC multiplied by eligible tokens,
                  divided by total eligible outstanding. Dust payouts revert. This is the trade off that lets a token
                  buyer inherit the exit right while excluded supply cannot dilute the pool.
                </p>
              </div>
              <p className="docs-note">
                TWAB checkpoints store a cumulative integral per account. Transfers update the sender and receiver
                checkpoints. Claims from the raise do not double count because the raise is an excluded address. The
                TWAB window is 30 days.
              </p>
              <div className="docs-callout">
                <b>Five questions before any commitment.</b>
                <p>
                  1. What is the founder upfront cash cap? 0 percent. 2. What asset holds the treasury, and who
                  controls it? USDC held by the raise, released only by passed milestone votes. 3. How is voting weight
                  protected from flash loans and sold out voters? Capped 30 day TWAB and the original contribution cap.
                  4. What triggers the automatic exit? Two rejected milestones or 30 days past a milestone deadline. 5. What proof
                  is required before one dollar moves? Demo recording, commit hash, live URL, and invoice manifest.
                </p>
              </div>
            </section>

            <section className="docs-section" id="contracts">
              <div className="docs-kicker">06 / The contracts</div>
              <h2>The PAIR v2 deployment.</h2>
              <p className="docs-intro">
                Base Sepolia chain id 84532. These are the live PAIR v2 contracts read by the NearHr page, the raise
                screen, and the agents. No mainnet claim is made.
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
                The contracts have 33 Foundry tests: 29 raise and factory tests, 4 policy tests. They are not audited.
                The testnet assets have no real value.
              </p>
            </section>

            <section className="docs-section" id="roadmap">
              <div className="docs-kicker">07 / Roadmap</div>
              <h2>V2 ships the cash discipline and the dual pool.</h2>
              <div className="docs-columns">
                <div>
                  <h3>Live on testnet</h3>
                  <p>
                    USDC settlement, zero upfront, four proof gated tranches, capped TWAB voting, dead man&apos;s switch,
                    ragequit, optional ERC 4626 yield hook disabled by default, and two pools seeded at finalize: a
                    project token/USDC pool and a project token/test stock pool. The compliance adapter stub returns
                    STOCK_PAIRED_TESTNET and the stock token is a mock.
                  </p>
                </div>
                <div>
                  <h3>Mainnet gate</h3>
                  <p>
                    A production ERC 3643 compatible compliance adapter must replace the stub before any stock paired
                    mainnet raise. That needs counsel, transfer restrictions, and a regulated stock leg. No KYC is faked
                    on testnet.
                  </p>
                </div>
              </div>
              <p className="docs-note">
                Brand note for the human: an unrelated RWA launchpad called Pair Protocol uses the PAIR ticker on
                Robinhood Chain. Decide the brand and ticker position before mainnet promotion. The repo, package names,
                and URLs were not renamed in this upgrade.
              </p>
            </section>

            <section className="docs-section" id="run">
              <div className="docs-kicker">08 / Run it</div>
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
                The app suite needs the production build running. The contract suite uses Foundry. The current record
                is 9 app tests and 33 contract tests. The exact counts in this document come from the final local run
                before commit.
              </p>
            </section>

            <section className="docs-section" id="limits">
              <div className="docs-kicker">09 / Limits</div>
              <h2>What this is not.</h2>
              <div className="docs-limits">
                <p>No KYC is a testnet choice. It is not a mainnet compliance plan.</p>
                <p>No real funds. The test USDC, the test stock, and the project tokens have no value.</p>
                <p>Not audited. The ERC 4626 yield hook is opt in and disabled by default on testnet.</p>
                <p>The deployed suite is testnet only. Do not send real funds.</p>
                <p>The stock side is a testnet mock, not a compliant security offering.</p>
                <p>Research by Obadaini Philip.</p>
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
