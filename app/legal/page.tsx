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
          Raises, tokens, balances, rooms, and votes run on Base Sepolia testnet. They have no monetary value and give you no ownership,
          revenue, or governance rights. Do not send real funds. The platform does not take custody of real assets.
        </p>
        <p>
          No KYC on testnet. The mainnet product will require eligibility checks and counsel. A PAIR v2 raise settles in
          test USDC and seeds two constant product pools at finalize: one with test USDC and one with a mock test stock
          (NVDAc). The stock side is a testnet mock behind a compliance adapter stub. It is not a real security, gives no
          rights in any company, and makes no compliance claim. A production ERC 3643 compatible adapter, transfer
          restrictions, and a regulated issuer are required before any stock paired mainnet raise.
        </p>

        <h2 id="ip-fallback">IP fallback</h2>
        <p>
          Every raise stores a bytes32 <code>ipFallbackHash</code> at creation. It commits to the upfront IP and brand
          retention and forfeiture template. Version 1 of the template hashes to
          <code>0x65b3a1ef4375481990e9ecff571c0e5ecea38e7b68bf1681a9c108e4394f0995</code>. The template is a testnet
          placeholder and it is not legal advice.
        </p>
        <p>
          <a href="/ip-fallback-template.txt">Read the IP and brand fallback template</a>
        </p>

        <h2 id="terms">Terms</h2>
        <ul>
          <li>Use the site for research and demonstration only.</li>
          <li>Do not send real funds or real assets to any address shown here.</li>
          <li>The demo figures are sample data. They are not promises of future performance.</li>
          <li>The founder and investor tools run on testnet. No legal agreement is formed.</li>
          <li>The research monograph describes a proposed design, not a live financial product.</li>
        </ul>

        <h2 id="privacy">Privacy</h2>
        <p>
          When you sign in with Google, we receive your name, profile image, and email. We use this to create a session
          cookie, save your role, and show your identity in the room. We do not sell this data.
        </p>
        <p>
          The session cookie is signed and expires after 12 hours. Signing out clears it. Google handles authentication. We
          do not receive your password. We do not use analytics.
        </p>

        <div className="notice">
          This page is not legal advice. The mainnet product needs a legal wrapper, eligibility checks, and counsel before
          anything of value changes hands.
        </div>

        <p className="fine">
          Read the <a href="/research/PAIR_Research_Monograph.pdf">research monograph</a>. Research by Obadaini Philip.
        </p>
        <p>
          <a className="link-btn" href="/">
            Back to explore <span aria-hidden="true">→</span>
          </a>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
