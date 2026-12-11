import Link from "next/link";
import { notFound } from "next/navigation";
import { RoomClient } from "@/components/room-client";
import { RoomAccessGate } from "@/components/room-access-gate";
import { requireSession } from "@/lib/auth";
import { readRoomProject } from "@/lib/room-project";
import { getRoomAccess } from "@/lib/room-access";

export const metadata = {
  title: "Room / PAIR"
};

export default async function RoomPage({
  searchParams
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const cleanToken = token?.trim();
  const nextPath = cleanToken ? `/room?token=${encodeURIComponent(cleanToken)}` : "/room";
  const user = await requireSession(nextPath);
  const project = await readRoomProject(cleanToken);

  if (!project) notFound();
  const access = await getRoomAccess(user, project.token);
  const gate = !access;

  return (
    <main className="wrap">
      <div className="crumb">
        <Link href="/builds" className="link-btn">
          Builds
        </Link>
        <span>/</span>
        <Link href={`/token/${project.token}`} className="link-btn">
          {project.name}
        </Link>
        <span>/</span>
        <span>Room</span>
      </div>
      {gate ? <RoomAccessGate user={user} project={project} /> : <RoomClient user={user} project={project} />}
    </main>
  );
}
