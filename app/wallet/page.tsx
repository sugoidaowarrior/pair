import Link from "next/link";
import { WalletPanel } from "@/components/wallet-panel";
import { requireSession } from "@/lib/auth";

export const metadata = {
  title: "Wallet / PAIR"
};

export default async function WalletPage() {
  const user = await requireSession("/wallet");

  return (
    <main className="wrap">
      <div className="crumb">
        <Link href="/" className="link-btn">
          Explore
        </Link>
        <span>/</span>
        <span>Wallet</span>
      </div>
      <WalletPanel user={user} />
    </main>
  );
}
