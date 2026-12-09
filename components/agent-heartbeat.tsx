"use client";

import { useEffect } from "react";

export function AgentHeartbeat({ active }: { active: boolean }) {
  useEffect(() => {
    if (!active) return;
    let timer = 0;
    let kickoff = 0;
    let stopped = false;

    const run = () => {
      if (stopped || document.visibilityState !== "visible") return;
      void fetch("/api/agents/tick", { method: "POST", cache: "no-store" }).catch(() => {
        // The next beat retries.
      });
    };

    kickoff = window.setTimeout(run, 12_000);
    timer = window.setInterval(run, 5 * 60_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") run();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopped = true;
      window.clearTimeout(kickoff);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [active]);

  return null;
}
