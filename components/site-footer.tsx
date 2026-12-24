import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <div className="foot-brand">PAIR</div>
            <p className="foot-note">
              Fund the build. Price it in equity. A USDC paired launchpad for products that already work.
            </p>
          </div>
          <div className="foot-col">
            <div className="label">Product</div>
            <a href="/">Explore</a>
            <Link href="/builds">Builds</Link>
            <Link href="/room">Rooms</Link>
            <Link href="/agents">Agents</Link>
            <Link href="/docs">Documentation</Link>
            <Link href="/builds/nearhr">NearHr</Link>
            <Link href="/signin">Sign in</Link>
          </div>
          <div className="foot-col">
            <div className="label">Research</div>
            <a href="/research/PAIR_Research_Monograph.pdf">The monograph</a>
            <Link href="/agents/research">Proof research</Link>
            <a href="/#how">How it works</a>
            <a href="https://sepolia.basescan.org" target="_blank" rel="noreferrer">
              Base Sepolia
            </a>
          </div>
          <div className="foot-col">
            <div className="label">Legal</div>
            <Link href="/legal#testnet">Testnet notice</Link>
            <Link href="/legal#terms">Terms</Link>
            <Link href="/legal#privacy">Privacy</Link>
          </div>
        </div>
        <div className="foot-bottom">
          <span>
            Testnet demo. Not an offer to sell securities. Raises settle in test USDC and seed a test stock pool at finalize. The test stock is a mock.
          </span>
          <span>Base Sepolia / 2026 / Research by Obadaini Philip</span>
        </div>
      </div>
    </footer>
  );
}
