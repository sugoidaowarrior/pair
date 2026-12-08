import { redirect } from "next/navigation";

export default function LegacyBuildRedirect() {
  redirect("/builds/nearhr");
}
