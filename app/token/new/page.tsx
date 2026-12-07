import Link from "next/link";
import { TokenStudio } from "@/components/token-studio";
import { requireRole } from "@/lib/auth";

export const metadata = {
  title: "Token studio / PAIR"
};

export default async function NewTokenPage() {
  const user = await requireRole("/token/new", ["founder", "both"]);

  return (
    <main className="wrap token-studio">
      <div className="crumb">
        <Link href="/dashboard" className="link-btn">
          Founder
        </Link>
        <span>/</span>
        <span>Token studio</span>
      </div>
      <TokenStudio user={user} />
    </main>
  );
}
