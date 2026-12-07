import Link from "next/link";
import { AgentsConsole } from "@/components/agents-console";

export const metadata = {
  title: "Agents / PAIR",
  description: "Two live agents run the founder X gates, the Ethos score, and the trend read."
};

export default function AgentsPage() {
  return (
    <main className="wrap agents-page">
      <div className="crumb">
        <Link href="/builds" className="link-btn">
          Builds
        </Link>
        <span>/</span>
        <span>Agents</span>
      </div>
      <AgentsConsole />
    </main>
  );
}
