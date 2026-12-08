import Link from "next/link";
import { AgentResearch } from "@/components/agent-research";
import { SiteFooter } from "@/components/site-footer";

export const metadata = {
  title: "Proof research / PAIR"
};

export default async function ResearchPage({
  searchParams
}: {
  searchParams: Promise<{ x?: string }>;
}) {
  const { x } = await searchParams;

  return (
    <>
      <main className="wrap research-wrap">
        <div className="crumb">
          <Link href="/builds" className="link-btn">
            Builds
          </Link>
          <span>/</span>
          <Link href="/agents" className="link-btn">
            Agents
          </Link>
          <span>/</span>
          <span>Proof research</span>
        </div>
        <AgentResearch initialHandle={x ?? ""} />
      </main>
      <SiteFooter />
    </>
  );
}
