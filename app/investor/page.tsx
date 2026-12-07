import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireRole } from "@/lib/auth";

export const metadata = {
  title: "Investor room / PAIR"
};

export default async function InvestorPage() {
  const user = await requireRole("/investor", ["investor", "both"]);

  return (
    <DashboardShell
      user={{
        sub: user.sub,
        name: user.name,
        picture: user.picture,
        role: user.role,
        xHandle: user.xHandle ?? null
      }}
      initialView="investor"
    />
  );
}
