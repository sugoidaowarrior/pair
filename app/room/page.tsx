import Link from "next/link";
import { RoomClient } from "@/components/room-client";
import { requireSession } from "@/lib/auth";

export const metadata = {
  title: "Helio room / PAIR"
};

export default async function RoomPage() {
  const user = await requireSession("/room");

  return (
    <main className="wrap">
      <div className="crumb">
        <a href="/" className="link-btn">
          Explore
        </a>
        <span>/</span>
        <Link href="/builds/helio" className="link-btn">
          Helio
        </Link>
        <span>/</span>
        <span>Demo room</span>
      </div>
      <RoomClient
        user={user}
        roomSlug="PAIRHelioInvestor274A85d3"
        roomName="Helio investor room"
      />
    </main>
  );
}
