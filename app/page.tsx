import Image from "next/image";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";

export default function HomePage() {
  return (
    <>
      <main>
        <div className="wrap">
          <section className="hero">
            <div className="hero-left">
              <div className="eyebrow">Stock paired / Base Sepolia</div>
              <h1>
                Ship the build.
                <br />
                Then raise.
              </h1>
              <p className="lead">
                PAIR is a stock paired launchpad for products that already work. Founders raise against evidence, not a
                deck. Every investor gets a room with the founder.
              </p>
              <div className="hero-actions">
                <Link className="btn btn-primary" href="/signin?role=founder&next=/dashboard">
                  Start a raise
                </Link>
                <Link className="link-btn" href="/builds/helio">
                  View the demo <span aria-hidden="true">→</span>
                </Link>
              </div>
              <div className="hero-note">No KYC on testnet / Base Sepolia</div>
            </div>

            <figure className="hero-art">
              <div className="hero-art-frame">
                <Image
                  src="/art/foundations.jpg"
                  alt="Fallen classical columns and a carved capital in a warm sepia landscape"
                  fill
                  priority
                  sizes="(max-width: 1100px) 100vw, 46vw"
                  className="hero-art-img"
                />
                <span className="art-label">Foundations / 001</span>
              </div>
              <figcaption className="art-caption">
                <span>The floor is a structure.</span>
                <b>The build is the proof.</b>
              </figcaption>
            </figure>
          </section>

          <div className="stat-strip">
            <div>
              <b>0</b>
              <span>Live builds</span>
            </div>
            <div>
              <b>$0</b>
              <span>Test USDC committed</span>
            </div>
            <div>
              <b>0</b>
              <span>Milestone votes</span>
            </div>
            <Link href="/builds/helio" className="stat-cell">
              <b>1</b>
              <span>Demo build</span>
              <small>View demo →</small>
            </Link>
          </div>

          <section className="floor" id="floor">
            <div className="floor-left">
              <div className="eyebrow">The floor</div>
              <h2>
                No live builds yet.
                <br />
                <em>The floor opens with the first.</em>
              </h2>
              <p className="lead">
                A build is a product that works, a founder who shows the work, and a room for every investor. When the
                first one ships, it gets the floor.
              </p>
              <div className="hero-actions">
                <Link className="btn btn-primary" href="/signin?role=founder&next=/dashboard">
                  Start a raise
                </Link>
                <Link className="link-btn" href="/builds/helio">
                  View the demo <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
            <div className="empty-card">
              <div className="empty-top">
                <span className="label">Build 001</span>
                <span className="label">The first slot</span>
              </div>
              <div className="empty-mark" aria-hidden="true">
                I
              </div>
              <div className="empty-line" />
              <p>The first live build gets the floor, the first room, and the first pair.</p>
              <Link className="btn btn-ghost btn-block" href="/signin?role=founder&next=/dashboard">
                Claim the slot
              </Link>
            </div>
          </section>

          <section className="needs">
            <div className="section-head">
              <div>
                <div className="eyebrow">The standard</div>
                <h2>What a build needs.</h2>
              </div>
              <div className="side">No deck / No KYC / No promise</div>
            </div>
            <div className="need-grid">
              <div className="need">
                <span className="n">01</span>
                <h3>A working product</h3>
                <p>A live build, a demo, or a product with users. The raise is for the next step, not the first line of code.</p>
              </div>
              <div className="need">
                <span className="n">02</span>
                <h3>Evidence</h3>
                <p>Revenue, usage, contracts, or a console. The room sees the work, not a story about the work.</p>
              </div>
              <div className="need">
                <span className="n">03</span>
                <h3>A founder</h3>
                <p>An X account, a track record, and a public build log. Agents check the history before the raise opens.</p>
              </div>
            </div>
          </section>

          <section className="how" id="how">
            <div className="section-head">
              <div>
                <div className="eyebrow">How it works</div>
                <h2>Four steps. One loop.</h2>
              </div>
              <div className="side">Founder / Investor / Room</div>
            </div>
            <div className="how-grid">
              <div className="step">
                <span className="step-n">I</span>
                <h3>Build</h3>
                <p>Ship the product. Publish the evidence. The build is the pitch.</p>
              </div>
              <div className="step">
                <span className="step-n">II</span>
                <h3>Prove</h3>
                <p>Agents check identity, build history, and fraud signals before the raise opens.</p>
              </div>
              <div className="step">
                <span className="step-n">III</span>
                <h3>Raise</h3>
                <p>A fixed supply token, paired with a tokenized stock on Base. Every ticket gets a seat.</p>
              </div>
              <div className="step">
                <span className="step-n">IV</span>
                <h3>Vote</h3>
                <p>Capital unlocks in tranches. The room votes on the evidence, milestone by milestone.</p>
              </div>
            </div>
          </section>
        </div>

        <section className="band">
          <Image
            src="/art/foundations.jpg"
            alt=""
            fill
            sizes="100vw"
            className="band-art-img"
          />
          <div className="wrap band-inner">
            <div>
              <div className="eyebrow light">The standard</div>
              <h2>A raise should look like a receipt, not a pitch.</h2>
            </div>
            <div>
              <p className="band-copy">
                Every dollar is tied to a milestone. Every founder token unlocks on a vote. Every investor, however
                small, sits in the same room as the founder.
              </p>
              <Link className="btn btn-light" href="/builds/helio">
                View the demo
              </Link>
            </div>
          </div>
        </section>

        <div className="wrap">
          <section className="pair-section">
            <div className="pair-left">
              <div className="eyebrow">The pair</div>
              <h2>
                Priced in equity,
                <br />
                not hype.
              </h2>
            </div>
            <div className="pair-right">
              <p className="lead">
                Each build launches a fixed supply token paired against a tokenized stock on Base. The pair gives the
                market a real unit to quote, not a number with no floor.
              </p>
              <div className="pair-table">
                <div>
                  <span>Stock pair</span>
                  <b>NVDAc / Base</b>
                </div>
                <div>
                  <span>Token supply</span>
                  <b>Fixed</b>
                </div>
                <div>
                  <span>Founder unlock</span>
                  <b>Performance gated</b>
                </div>
                <div>
                  <span>Investor room</span>
                  <b>Every wallet</b>
                </div>
              </div>
              <p className="fine">
                The stock in the pool belongs to the liquidity providers. The token is not a claim on the stock.
              </p>
            </div>
          </section>

          <section className="audience">
            <div className="audience-card">
              <div className="eyebrow">For founders</div>
              <h3>Raise for the next step.</h3>
              <ul className="check-list">
                <li>A working product, not a deck</li>
                <li>Max 30% founder supply</li>
                <li>Unlock on milestones</li>
                <li>A room for every investor</li>
              </ul>
              <Link className="link-btn" href="/signin?role=founder&next=/dashboard">
                Start a raise <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="audience-card">
              <div className="eyebrow">For investors</div>
              <h3>Back the build, not the story.</h3>
              <ul className="check-list">
                <li>Working products only</li>
                <li>Evidence in the room</li>
                <li>Testnet first, no KYC</li>
                <li>Every ticket gets a seat</li>
              </ul>
              <Link className="link-btn" href="/signin?role=investor&next=/investor">
                Open the investor desk <span aria-hidden="true">→</span>
              </Link>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
