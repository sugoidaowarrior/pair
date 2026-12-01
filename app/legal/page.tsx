import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";

export const metadata = {
  title: "Testnet terms and privacy / PAIR"
};

export default function LegalPage() {
  return (
    <>
      <main className="wrap legal">
        <div className="eyebrow">The fine print</div>
        <h1>Testnet terms and privacy.</h1>
        <p>
          PAIR is a testnet product on Base Sepolia. Nothing on this site is an offer to sell securities, a solicitation,
          or financial advice.
        </p>

        <h2 id="testnet">Testnet</h2>
        <p>
          Raises, tokens, balances, rooms, and votes are simulated. They have no monetary value and give you no ownership,
          revenue, or governance rights. Do not send real funds. The platform does not take custody of real assets.
        </p>
        <p>
          No KYC on testnet. The mainnet product will require eligibility checks and counsel. The token is not a claim on
          the stock. The pair is a market in two assets, and the platform may be deemed an exchange.
        </p>

        <h2 id="terms">Terms</h2>
        <ul>
          <li>Use the site for research and demonstration only.</li>
          <li>Do not send real funds or real assets to any address shown here.</li>
          <li>The demo figures are sample data. They are not promises of future performance.</li>
          <li>The founder and investor tools are simulations. No legal agreement is formed.</li>
          <li>The research monograph describes a proposed design, not a live financial product.</li>
        </ul>

        <h2 id="privacy">Privacy</h2>
        <p>
          When you sign in with Google or X, we receive your name, profile image, and either your email (Google) or your
          username (X). We use this to create a session cookie and show your identity in the room. We do not sell this
          data.
        </p>
        <p>
          The session cookie is signed and expires after 7 days. Signing out clears it. Google and X handle
          authentication. We do not receive your password. We do not use analytics.
        </p>

        <div className="notice">
          This page is not legal advice. The mainnet product needs a legal wrapper, eligibility checks, and counsel before
          anything of value changes hands.
        </div>

        <p className="fine">
          Read the <a href="/research/PAIR_Research_Monograph.pdf">research monograph</a>. Research by Obadaini Philip.
        </p>
        <p>
          <Link className="link-btn" href="/">
            Back to explore <span aria-hidden="true">→</span>
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
