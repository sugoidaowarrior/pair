import type { AgentCheck, AgentSnapshot, AgentTone } from "./types";

export type DossierCheck = AgentCheck & {
  source: string;
  sourceUrl: string | null;
  threshold: string;
  why: string;
  detail: string;
  weight: string;
  action: string;
};

export type Dossier = {
  project: string;
  handle: string | null;
  observedAt: number;
  status: string;
  score: number;
  blocked: boolean;
  verdict: string;
  verdictDetail: string;
  clearCount: number;
  checks: DossierCheck[];
  openGates: DossierCheck[];
  strengths: string[];
  nextActions: string[];
  sourceLedger: Array<{ label: string; value: string; url: string | null; tone: AgentTone }>;
  investorRead: string;
  signal: AgentSnapshot["signal"];
  raise: AgentSnapshot["raise"];
};

const META: Record<
  string,
  {
    source: string;
    threshold: string;
    why: string;
    weight: string;
    action: string;
  }
> = {
  "x-account": {
    source: "X profile",
    threshold: "A founder handle is bound",
    why: "The agent needs a public identity before it can read the rest of the story.",
    weight: "10 points",
    action: "Bind the founder X handle."
  },
  "x-age": {
    source: "X profile",
    threshold: "The account is at least 90 days old",
    why: "A new account is easy to make and hard to trust.",
    weight: "10 points",
    action: "The account must age past 90 days."
  },
  "x-audience": {
    source: "X profile",
    threshold: "At least 300 followers",
    why: "A real audience is a weak but useful signal that the founder has shown up in public.",
    weight: "10 points",
    action: "Grow the founder audience above 300 followers."
  },
  "x-project": {
    source: "X profile",
    threshold: "At least 10 recent project posts",
    why: "The account should show recent work on the product, not only general commentary.",
    weight: "10 points",
    action: "Publish recent posts that mention NearHr, payroll, or the live build."
  },
  "x-fraud": {
    source: "Ethos",
    threshold: "No more than 10 negative reviews",
    why: "Repeated negative accusations are a reason to slow down, not a verdict on their own.",
    weight: "10 points",
    action: "Resolve the negative Ethos reviews or explain them in the room."
  },
  ethos: {
    source: "Ethos",
    threshold: "A credibility booster, never a gate",
    why: "Ethos adds public reputation context. It cannot excuse a failed hard gate.",
    weight: "Up to 10 points",
    action: "No action. The score is a booster."
  },
  identity: {
    source: "X profile",
    threshold: "Name and avatar present",
    why: "A complete profile makes the founder easier to verify and harder to impersonate.",
    weight: "5 points",
    action: "Add a name and avatar to the founder X profile."
  },
  build: {
    source: "Live build",
    threshold: "The build returns HTTP 200",
    why: "A working URL is the first evidence that the product exists.",
    weight: "20 points",
    action: "Restore the live NearHr build."
  },
  evidence: {
    source: "Evidence",
    threshold: "The evidence page resolves",
    why: "The room should have a public trail that investors can inspect.",
    weight: "10 points",
    action: "Restore the evidence page."
  },
  wallet: {
    source: "Base Sepolia",
    threshold: "A real founder address",
    why: "The raise needs a founder wallet that can be checked onchain.",
    weight: "5 points",
    action: "Set the founder wallet on the raise."
  }
};

function safeMeta(id: string) {
  return (
    META[id] ?? {
      source: "Live reading",
      threshold: "See the source",
      why: "This check comes from the live reading.",
      weight: "Live",
      action: "Read the source."
    }
  );
}

function founderXUrl(handle: string | null) {
  return handle ? `https://x.com/${encodeURIComponent(handle)}` : null;
}

function shortAddress(address: string | null) {
  return address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "Not set";
}

function dateLabel(value: string | null) {
  if (!value) return "date unknown";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "date unknown";
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function detailFor(check: AgentCheck, snapshot: AgentSnapshot): string {
  const x = snapshot.proof.x;
  const ethos = snapshot.proof.ethos;
  const raise = snapshot.raise;
  const site = snapshot.site;

  if (check.id === "x-account") {
    return x ? `@${x.handle} is the public account the agent read.` : "There is no founder handle for the proof agent to read.";
  }
  if (check.id === "x-age") {
    return x?.joinedAt ? `The account joined ${dateLabel(x.joinedAt)} and is ${x.ageDays ?? 0} days old.` : "The account age could not be read.";
  }
  if (check.id === "x-audience") {
    return x?.followers !== null && x?.followers !== undefined
      ? `${x.followers.toLocaleString("en-US")} public followers.`
      : "The audience count could not be read.";
  }
  if (check.id === "x-project") {
    return x?.projectPosts !== null && x?.projectPosts !== undefined
      ? `${x.projectPosts} of ${x.timelineCount ?? 0} recent posts in the sample mention the project.`
      : "The project post sample could not be read.";
  }
  if (check.id === "x-fraud") {
    return ethos?.negative !== null && ethos?.negative !== undefined
      ? `${ethos.negative} negative reviews are attached to the Ethos record.`
      : "Ethos has no fraud record for this handle.";
  }
  if (check.id === "ethos") {
    return ethos?.score !== null && ethos?.score !== undefined
      ? `Ethos reads ${ethos.score} / ${ethos.level ?? "unrated"}${ethos.humanVerified ? " and the profile is human verified." : "."}`
      : "There is no Ethos score yet.";
  }
  if (check.id === "identity") {
    return x ? `${x.name ? "A public name is present." : "No public name."} ${x.avatar ? "An avatar is present." : "No avatar."}` : "The X profile could not be read.";
  }
  if (check.id === "build") {
    return site.ok ? `The NearHr build answered HTTP ${site.status ?? 200} in ${site.latency ?? 0}ms.` : "The NearHr build did not answer.";
  }
  if (check.id === "evidence") {
    return check.tone === "pass" ? "The evidence page resolved for the agent." : "The evidence page did not resolve.";
  }
  if (check.id === "wallet") {
    return raise ? `The raise points to ${shortAddress(raise.founder)} on Base Sepolia.` : "The raise could not be read.";
  }
  return check.result;
}

function urlFor(check: AgentCheck, snapshot: AgentSnapshot): string | null {
  const x = snapshot.proof.x;
  const ethos = snapshot.proof.ethos;
  if (check.id === "x-account" || check.id === "x-age" || check.id === "x-audience" || check.id === "x-project") {
    return x?.url ?? founderXUrl(snapshot.handle);
  }
  if (check.id === "x-fraud" || check.id === "ethos") {
    return ethos?.profileUrl ?? (snapshot.handle ? `https://app.ethos.network/profile/x/${snapshot.handle}` : null);
  }
  if (check.id === "build") return snapshot.site.url;
  if (check.id === "evidence") return `${snapshot.site.url.replace(/\/builds\/nearhr\/?$/, "")}/research/PAIR_Research_Monograph.pdf`;
  if (check.id === "wallet" && snapshot.raise) return `https://sepolia.basescan.org/address/${snapshot.raise.founder}`;
  return null;
}

function actionFor(check: DossierCheck) {
  if (check.blocked) return check.action;
  if (check.tone === "pending") return check.action;
  return "No action.";
}

export function buildInvestorDossier(snapshot: AgentSnapshot): Dossier {
  const proof = snapshot.proof;
  const signal = snapshot.signal;
  const checks: DossierCheck[] = proof.checks.map((check) => {
    const meta = safeMeta(check.id);
    return {
      ...check,
      ...meta,
      detail: detailFor(check, snapshot),
      sourceUrl: urlFor(check, snapshot)
    } as DossierCheck;
  });
  const openGates = checks.filter((check) => check.blocked || (check.hardGate && check.tone === "flag"));
  const strengths = checks.filter((check) => check.tone === "pass").map((check) => check.label);
  const pending = checks.filter((check) => check.tone === "pending").map((check) => check.label);
  const nextActions = [...new Set(checks.filter((check) => check.blocked || check.tone === "pending").map(actionFor))];
  const clearCount = checks.filter((check) => check.tone === "pass").length;
  const gateNames = openGates.map((check) => check.label).join(", ");
  const status = proof.status;
  const verdict =
    status === "Blocked"
      ? "Open hard gate"
      : status === "Verified"
        ? "Verified founder"
        : status === "Conditional"
          ? "Conditional founder"
          : "Reading the founder";
  const verdictDetail = proof.blocked
    ? `The raise is live. The proof agent keeps the founder at ${status} because ${gateNames || "a hard gate"} is open. This is an advisory reading, not a contract stop.`
    : status === "Verified"
      ? "The hard gates are clear and the proof score is high enough for the verified band. This is still a reading, not an audit."
      : status === "Conditional"
        ? "The hard gates are clear, but the reading is still conditional because the source coverage or the score is not complete."
        : "The agent is still reading the founder. A missing source is shown as pending, never guessed.";
  const investorRead =
    proof.blocked
      ? `The founder has ${clearCount} of ${checks.length} checks clear. The one open hard gate is ${gateNames}. The raise can stay live, but investors should treat the proof as watch, not verified.`
      : proof.status === "Verified"
        ? `The founder has ${clearCount} of ${checks.length} checks clear. The live build, the raise, the X profile, and the Ethos record all answered.`
        : `The founder has ${clearCount} of ${checks.length} checks clear. ${pending.length ? `The agent is still waiting on ${pending.join(", ")}.` : "The source set is complete."}`;

  return {
    project: snapshot.project,
    handle: snapshot.handle,
    observedAt: snapshot.observedAt,
    status,
    score: proof.score,
    blocked: proof.blocked,
    verdict,
    verdictDetail,
    clearCount,
    checks,
    openGates,
    strengths,
    nextActions: nextActions.length ? nextActions : ["No action. Keep the sources live."],
    sourceLedger: [
      {
        label: "X profile",
        value: snapshot.handle ? `@${snapshot.handle}` : "Not bound",
        url: founderXUrl(snapshot.handle),
        tone: snapshot.proof.x ? "pass" : "pending"
      },
      {
        label: "Ethos",
        value: snapshot.proof.ethos?.score !== null && snapshot.proof.ethos?.score !== undefined ? `${snapshot.proof.ethos.score} / ${snapshot.proof.ethos.level ?? "unrated"}` : "No score",
        url: snapshot.proof.ethos?.profileUrl ?? (snapshot.handle ? `https://app.ethos.network/profile/x/${snapshot.handle}` : null),
        tone: snapshot.proof.ethos ? "pass" : "pending"
      },
      {
        label: "Base Sepolia",
        value: snapshot.raise ? `${snapshot.raise.committed} of ${snapshot.raise.target} ${snapshot.raise.currency}` : "Not read",
        url: snapshot.raise ? `https://sepolia.basescan.org/address/${snapshot.raise.address}` : null,
        tone: snapshot.raise ? "pass" : "pending"
      },
      {
        label: "Live build",
        value: snapshot.site.ok ? `HTTP ${snapshot.site.status ?? 200}` : "Unreachable",
        url: snapshot.site.url,
        tone: snapshot.site.ok ? "pass" : "flag"
      },
      {
        label: "Evidence",
        value: checks.find((check) => check.id === "evidence")?.result ?? "Reading",
        url: `${snapshot.site.url.replace(/\/builds\/nearhr\/?$/, "")}/research/PAIR_Research_Monograph.pdf`,
        tone: checks.find((check) => check.id === "evidence")?.tone ?? "pending"
      },
      {
        label: "GitHub",
        value: snapshot.trends.githubRepos !== null ? `${snapshot.trends.githubRepos} repos` : "No reading",
        url: "https://github.com/search?q=nearhr&type=repositories",
        tone: snapshot.trends.githubRepos ? "pass" : "pending"
      },
      {
        label: "Hacker News",
        value: snapshot.trends.hnStories !== null ? `${snapshot.trends.hnStories} stories` : "No reading",
        url: "https://hn.algolia.com/?q=nearhr",
        tone: snapshot.trends.hnStories ? "pass" : "pending"
      }
    ],
    investorRead,
    signal,
    raise: snapshot.raise
  };
}

export function dossierSignalLine(dossier: Dossier) {
  return `${dossier.signal.status} signal / ${dossier.signal.confidence}% confidence / ${dossier.signal.sources.length} sources`;
}
