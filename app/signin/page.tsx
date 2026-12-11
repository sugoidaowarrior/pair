import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { RolePicker } from "@/components/role-picker";
import { getSession, landingForRole, safeNext, safeRole } from "@/lib/auth";

export const metadata = {
  title: "Sign in / PAIR"
};

const errors: Record<string, string> = {
  config: "Google is not configured yet. Add the Google client ID and secret to the environment.",
  state: "The sign in attempt expired. Try again.",
  access: "Google returned an error. Try again.",
  provider: "The sign in did not complete. Try again."
};

export default async function SignInPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string; next?: string; role?: string }>;
}) {
  const params = await searchParams;
  const nextParam = params.next ? safeNext(params.next, "/dashboard") : null;
  const session = await getSession();
  if (session) redirect(nextParam ?? landingForRole(session.role));

  const defaultRole =
    params.role && safeRole(params.role) === params.role
      ? safeRole(params.role)
      : nextParam?.startsWith("/dashboard") || nextParam?.startsWith("/raise")
        ? "founder"
        : nextParam?.startsWith("/investor")
          ? "investor"
          : "both";
  const error = params.error ? errors[params.error] ?? "Sign in did not complete. Try again." : null;

  return (
    <main className="wrap">
      <div className="crumb">
        <a href="/" className="link-btn">
          Explore
        </a>
        <span>/</span>
        <span>Sign in</span>
      </div>

      <div className="auth">
        <div className="auth-art">
          <Image
            src="/art/foundations.jpg"
            alt="Fallen classical columns and an Ionic capital in a terracotta halftone landscape"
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
            <h2>Choose your side.</h2>
            <p>One account. Three ways to use PAIR. No KYC on testnet.</p>
            {error && (
              <div className="callout" role="alert">
                {error}
              </div>
            )}
            <RolePicker initialRole={defaultRole} nextPath={nextParam} />
            <div className="notice">
              <b>Testnet demo.</b> All raises, tokens, and balances run on Base Sepolia. They have no monetary value. They give
              no ownership, revenue, or governance rights. Do not send real funds.
            </div>
            <p className="fine">
              By continuing you accept the <Link href="/legal#terms">testnet terms</Link> and{" "}
              <Link href="/legal#privacy">privacy policy</Link>. This is a demo.
            </p>
            <a href="/" className="link-btn" style={{ marginTop: "14px" }}>
              Back to explore
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
