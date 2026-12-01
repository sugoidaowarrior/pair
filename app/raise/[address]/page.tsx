import Link from "next/link";
import type { Address } from "viem";
import { RaiseDetail } from "@/components/raise-detail";
import { requireSession } from "@/lib/auth";

export const metadata = {
  title: "Live raise / PAIR"
};

export default async function LiveRaisePage({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  const user = await requireSession(`/raise/${address}`);

  return (
    <main className="wrap">
      <div className="crumb">
        <Link href="/builds" className="link-btn">
          Builds
        </Link>
        <span>/</span>
        <span>Live raise</span>
      </div>
      <RaiseDetail address={address as Address} user={user} />
    </main>
  );
}
