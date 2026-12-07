import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireRole } from "@/lib/auth";

export const metadata = {
  title: "Dashboard / PAIR"
};

export default async function DashboardPage() {
  const user = await requireRole("/dashboard", ["founder", "both"]);

  return (
    <DashboardShell
      user={{
        sub: user.sub,
        name: user.name,
        picture: user.picture,
        role: user.role,
        xHandle: user.xHandle ?? null
      }}
      initialView="founder"
    />
  );
}
