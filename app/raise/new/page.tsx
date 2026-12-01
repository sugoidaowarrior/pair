import Link from "next/link";
import { RaiseForm } from "@/components/raise-form";
import { requireRole } from "@/lib/auth";

export const metadata = {
  title: "Submit a build / PAIR"
};

export default async function NewRaisePage() {
  const user = await requireRole("/raise/new", ["founder", "both"]);

  return (
    <main className="wrap">
      <div className="crumb">
        <Link href="/dashboard" className="link-btn">
          Founder
        </Link>
        <span>/</span>
        <span>New raise</span>
      </div>
      <div className="raise-head">
        <div className="eyebrow">Founder intake</div>
        <h1>Submit the build.</h1>
        <p className="lead">
          The build is the pitch. Show what works, what the evidence says, and what the raise will fund.
        </p>
      </div>
      <RaiseForm user={user} />
    </main>
  );
}
