import Link from "next/link";
import { notFound } from "next/navigation";
import { isAddress, type Address } from "viem";
import { TokenView } from "@/components/token-view";

export const metadata = {
  title: "Token / PAIR"
};

export default async function TokenPage({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  if (!isAddress(address)) notFound();

  return (
    <main className="wrap token-view">
      <div className="crumb">
        <Link href="/builds" className="link-btn">
          Builds
        </Link>
        <span>/</span>
        <span>Token</span>
      </div>
      <TokenView address={address as Address} />
    </main>
  );
}
