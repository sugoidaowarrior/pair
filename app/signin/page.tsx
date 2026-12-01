import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { GoogleMark, XMark } from "@/components/social-marks";
import { getSession, safeNext } from "@/lib/auth";

export const metadata = {
  title: "Sign in / PAIR"
};

const errors: Record<string, string> = {
  config: "Google and X are not configured yet. Add the client IDs and secrets to the environment.",
  state: "The sign in attempt expired. Try again.",
  access: "The provider returned an error. Try again.",
  provider: "The sign in did not complete. Try again."
};

export default async function SignInPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next, "/room");
  const session = await getSession();
  if (session) redirect(next);

  const error = params.error ? errors[params.error] ?? "Sign in did not complete. Try again." : null;
  const googleHref = `/api/auth/google/start?next=${encodeURIComponent(next)}`;
  const xHref = `/api/auth/x/start?next=${encodeURIComponent(next)}`;

  return (
    <main className="wrap">
      <div className="crumb">
        <Link href="/" className="link-btn">
          Explore
        </Link>
        <span>/</span>
        <span>Sign in</span>
      </div>

      <div className="auth">
        <div className="auth-art">
          <Image
            src="/art/foundations.jpg"
            alt="Fallen classical columns and a carved capital in a warm sepia landscape"
            fill
            priority
            sizes="(max-width: 860px) 100vw, 50vw"
            className="auth-art-img"
          />
          <div className="auth-art-content">
            <Brand />
            <div>
              <div className="eyebrow">The floor is evidence</div>
              <p className="auth-quote">
                Every market is built on a <em>floor.</em>
              </p>
            </div>
            <div className="auth-caption">
              <span>The floor is a structure. The room is the product.</span>
              <span>PAIR / Base Sepolia / 2026</span>
            </div>
          </div>
        </div>

        <div className="auth-right">
          <div className="auth-card">
            <div className="eyebrow">Enter the room</div>
            <h2>Sign in.</h2>
            <p>Use Google or X to enter the demo room. No KYC on testnet.</p>
            {error && (
              <div className="callout" role="alert">
                {error}
              </div>
            )}
            <a className="auth-btn primary" href={googleHref}>
              <span className="mark">
                <GoogleMark />
              </span>
              Continue with Google
            </a>
            <a className="auth-btn" href={xHref}>
              <span className="mark">
                <XMark />
              </span>
              Continue with X
            </a>
            <div className="notice">
              <b>Testnet demo.</b> All raises, tokens, and balances are simulated. They have no monetary value. They give
              no ownership, revenue, or governance rights. Do not send real funds.
            </div>
            <p className="fine">
              By continuing you accept the <Link href="/legal#terms">testnet terms</Link> and{" "}
              <Link href="/legal#privacy">privacy policy</Link>. This is a demo.
            </p>
            <Link href="/" className="link-btn" style={{ marginTop: "14px" }}>
              Back to explore
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
