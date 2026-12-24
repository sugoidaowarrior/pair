import {
  createPublicClient,
  formatEther,
  formatUnits,
  http,
  isAddress,
  type Address,
  type PublicClient
} from "viem";
import { baseSepolia } from "viem/chains";
import { poolAbi, raiseAbi, raiseAbiV1 as legacyRaiseAbi, raiseStateLabel, tokenAbi } from "@/lib/contracts";
import { assertPairChain } from "@/lib/chain-guard";
import { readEthos } from "./ethos";
import { readTrends } from "./trends";
import { normalizeHandle, readX } from "./x";
import type {
  AgentCheck,
  AgentEthos,
  AgentRaise,
  AgentSignalScores,
  AgentSite,
  AgentSnapshot,
  AgentTone,
  AgentTrends,
  AgentX
} from "./types";

const ZERO = "0x0000000000000000000000000000000000000000";
const DEFAULT_RAISE = "0x683Af637178fd7Dc15d00E39eCb682D59322a202";
const DEFAULT_SITE = "https://pair-gilt.vercel.app";

const RAISE_ADDRESS = (process.env.AGENT_RAISE?.trim() || DEFAULT_RAISE) as Address;
const SITE_BASE = (process.env.AGENT_SITE?.trim() || DEFAULT_SITE).replace(/\/+$/, "");
const BUILD_URL = `${SITE_BASE}/builds/nearhr`;
const EVIDENCE_URL = `${SITE_BASE}/research/PAIR_Research_Monograph.pdf`;
const DEFAULT_HANDLE = normalizeHandle(process.env.AGENT_X_HANDLE || "SugoiDaowarrior");
const PROJECT_NAME = process.env.AGENT_PROJECT_NAME?.trim() || "NearHr";
const PROJECT_KEYWORDS = (process.env.AGENT_PROJECT_KEYWORDS?.trim() || "nearhr,payroll,usdc,hr,remote team")
  .split(",")
  .map((keyword) => keyword.trim())
  .filter(Boolean);

const BUILD_CACHE_MS = 60_000;
const FAILED_SITE_CACHE_MS = 20_000;
const SNAPSHOT_CACHE_MS = 4_500;

let client: PublicClient | null = null;
let snapshotCache: { key: string; at: number; value: AgentSnapshot } | null = null;
let inflight: { key: string; promise: Promise<AgentSnapshot> } | null = null;

const siteCache = new Map<string, { at: number; value: AgentSite }>();

function publicClient(): PublicClient {
  if (!client) {
    client = createPublicClient({
      chain: baseSepolia,
      transport: http(process.env.AGENT_RPC?.trim() || process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC?.trim() || undefined)
    }) as PublicClient;
  }
  return client;
}

function shortAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function errorText(reason: unknown) {
  return reason instanceof Error ? reason.message : "The agent could not read the live source.";
}

function claimTone(pass: boolean | null, blocked = false): AgentTone {
  if (blocked) return "flag";
  if (pass === null) return "pending";
  return pass ? "pass" : "flag";
}

async function probeSite(url: string, timeout: number): Promise<AgentSite> {
  const started = Date.now();
  try {
    const response = await fetch(url, {
      method: "GET",
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(timeout)
    });
    const value: AgentSite = {
      url,
      ok: response.ok,
      status: response.status,
      latency: Date.now() - started
    };
    try {
      await response.body?.cancel();
    } catch {
      // The status is enough for the agent.
    }
    return value;
  } catch {
    return { url, ok: false, status: null, latency: null };
  }
}

async function checkSite(url: string): Promise<AgentSite> {
  const cached = siteCache.get(url);
  if (cached) {
    const ttl = cached.value.ok ? BUILD_CACHE_MS : FAILED_SITE_CACHE_MS;
    if (Date.now() - cached.at < ttl) return cached.value;
  }
  let value = await probeSite(url, 5_000);
  if (!value.ok) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    value = await probeSite(url, 5_000);
  }
  siteCache.set(url, { at: Date.now(), value });
  return value;
}

async function readRaise(): Promise<AgentRaise> {
  if (!isAddress(RAISE_ADDRESS)) throw new Error("The live raise address is not configured.");
  const read = publicClient();
  await assertPairChain(read);
  let usdc: Address | null = null;
  try {
    usdc = await read.readContract({ address: RAISE_ADDRESS, abi: raiseAbi, functionName: "usdc" });
  } catch {
    usdc = null;
  }
  let stockToken: Address | null = null;
  if (usdc) {
    try {
      stockToken = await read.readContract({ address: RAISE_ADDRESS, abi: raiseAbi, functionName: "stockToken" });
    } catch {
      stockToken = null;
    }
  }
  const [
    founder,
    totalRaised,
    hardCap,
    deadline,
    state,
    pool,
    projectToken,
    voteOpen
  ] = await Promise.all([
    read.readContract({ address: RAISE_ADDRESS, abi: raiseAbi, functionName: "founder" }),
    read.readContract({ address: RAISE_ADDRESS, abi: raiseAbi, functionName: "totalRaised" }),
    read.readContract({ address: RAISE_ADDRESS, abi: raiseAbi, functionName: "hardCap" }),
    read.readContract({ address: RAISE_ADDRESS, abi: raiseAbi, functionName: "deadline" }),
    read.readContract({ address: RAISE_ADDRESS, abi: raiseAbi, functionName: "state" }),
    read.readContract({ address: RAISE_ADDRESS, abi: raiseAbi, functionName: "pool" }),
    read.readContract({ address: RAISE_ADDRESS, abi: raiseAbi, functionName: "projectToken" }),
    read.readContract({ address: RAISE_ADDRESS, abi: raiseAbi, functionName: "voteOpen" })
  ]);
  const pairAsset: string = usdc
    ? (stockToken ?? usdc)
    : await read.readContract({
        address: RAISE_ADDRESS,
        abi: legacyRaiseAbi,
        functionName: "stockToken"
      });

  const progress = hardCap > BigInt(0) ? Number((totalRaised * BigInt(10000)) / hardCap) / 100 : 0;
  const daysLeft = Math.max(0, Math.ceil((Number(deadline) * 1000 - Date.now()) / 86_400_000));
  let price: number | null = null;

  if (pool && pool.toLowerCase() !== ZERO) {
    try {
      const [token0, token1, reserves] = await Promise.all([
        read.readContract({ address: pool as Address, abi: poolAbi, functionName: "token0" }),
        read.readContract({ address: pool as Address, abi: poolAbi, functionName: "token1" }),
        read.readContract({ address: pool as Address, abi: poolAbi, functionName: "getReserves" })
      ]);
      if (reserves[0] > BigInt(0) && reserves[1] > BigInt(0)) {
        const [decimals0, decimals1] = await Promise.all([
          read.readContract({ address: token0, abi: tokenAbi, functionName: "decimals" }),
          read.readContract({ address: token1, abi: tokenAbi, functionName: "decimals" })
        ]);
        const reserve0 = Number(formatUnits(reserves[0], decimals0));
        const reserve1 = Number(formatUnits(reserves[1], decimals1));
        if (reserve0 > 0 && reserve1 > 0) {
          price =
            token0.toLowerCase() === projectToken.toLowerCase()
              ? reserve1 / reserve0
              : reserve0 / reserve1;
        }
      }
    } catch {
      price = null;
    }
  }

  return {
    address: RAISE_ADDRESS,
    founder,
    state: Number(state),
    stateLabel: raiseStateLabel(Number(state)),
    committed: usdc ? formatUnits(totalRaised, 6) : formatEther(totalRaised),
    target: usdc ? formatUnits(hardCap, 6) : formatEther(hardCap),
    progress: Math.min(100, Math.max(0, progress)),
    daysLeft,
    deadline: Number(deadline),
    pool: pool && pool.toLowerCase() !== ZERO ? pool : null,
    price,
    voteOpen: Boolean(voteOpen),
    projectToken,
    stockToken: pairAsset,
    currency: usdc ? "USDC" : "ETH"
  };
}

async function readWalletFlags(founder: string | null) {
  if (!founder || founder.toLowerCase() === ZERO) return ["The raise has no founder address"];
  const flags: string[] = [];
  try {
    const code = await publicClient().getCode({ address: founder as Address });
    if (code && code !== "0x") flags.push("The founder wallet is a contract");
  } catch {
    // A code lookup failure is not a fraud signal.
  }
  return flags;
}

function thesisFor(scores: AgentSignalScores, confidence: number) {
  if (confidence < 45) return "The reading is thin. Source coverage is low, so this is a hint, not a trend.";
  if (scores.whiteSpace >= 65 && scores.crowding < 55) {
    return "Attention is ahead of the build field. That gap is the white space.";
  }
  if (scores.crowding >= 65) {
    return "The field is crowded. The build needs a sharper wedge before the raise opens.";
  }
  if (scores.attention >= 70) {
    return "Attention is high. The next proof is evidence, not reach.";
  }
  return "Early signal. The room has more work to do before this reads as a trend.";
}

function buildScoreProof(
  x: AgentX | null,
  ethos: AgentEthos | null,
  site: AgentSite,
  evidence: AgentSite,
  raise: AgentRaise | null,
  walletFlags: string[],
  handle: string | null
): { proofScore: number; proofStatus: AgentSnapshot["proof"]["status"]; proofChecks: AgentCheck[]; blocked: boolean; priority: number } {
  const owner = Boolean(raise?.founder && raise.founder.toLowerCase() !== ZERO);
  const ageDays = x?.ageDays ?? ethos?.ageDays ?? null;
  const followers = x?.followers ?? null;
  const projectPosts = x?.projectPosts ?? null;
  const negative = ethos?.negative ?? null;
  const projectTimeline = x?.timelineCount ?? null;
  const projectSampleFull = projectTimeline !== null && projectTimeline >= 10;

  const ageBlocked = ageDays !== null && ageDays < 90;
  const audienceBlocked = followers !== null && followers < 300;
  const projectBlocked = projectPosts !== null && projectSampleFull && projectPosts < 10;
  const fraudBlocked = negative !== null && negative > 10;
  const buildBlocked = !site.ok;
  const evidenceBlocked = !evidence.ok;
  const blocked = ageBlocked || audienceBlocked || projectBlocked || fraudBlocked || buildBlocked || evidenceBlocked;
  const gatesKnown =
    Boolean(x) &&
    ageDays !== null &&
    followers !== null &&
    projectPosts !== null &&
    projectSampleFull &&
    negative !== null;

  const agePass = ageDays === null ? null : ageDays >= 90;
  const audiencePass = followers === null ? null : followers >= 300;
  const projectPass = projectPosts === null || !projectSampleFull ? null : projectPosts >= 10;
  const fraudPass = negative === null ? null : negative <= 10;
  const ethosScore = ethos?.score ?? null;
  const ethosBooster = ethosScore !== null ? Math.round((ethosScore / 2800) * 10) : 0;
  const priority = ethosScore !== null ? Math.round(ethosScore / 28) : 0;
  const identity = Boolean(x?.name && x?.avatar);
  const identityPass = x ? identity : null;

  let proofScore = 0;
  if (site.ok) proofScore += 20;
  if (evidence.ok) proofScore += 10;
  if (owner) proofScore += 5;
  if (x) proofScore += 10;
  if (agePass) proofScore += 10;
  if (audiencePass) proofScore += 10;
  if (projectPass) proofScore += 10;
  if (fraudPass) proofScore += 10;
  if (identityPass) proofScore += 5;
  proofScore += ethosBooster;
  proofScore = clamp(proofScore, 0, 100);

  let proofStatus: AgentSnapshot["proof"]["status"];
  if (blocked) proofStatus = "Blocked";
  else if (!x) proofStatus = "Reviewing";
  else if (!gatesKnown) proofStatus = proofScore >= 60 ? "Conditional" : "Reviewing";
  else if (proofScore >= 85) proofStatus = "Verified";
  else if (proofScore >= 60) proofStatus = "Conditional";
  else proofStatus = "Reviewing";

  const proofChecks: AgentCheck[] = [
    {
      id: "x-account",
      label: "Founder X",
      result: handle ? (x ? `@${handle}` : "Unavailable") : "Not bound",
      tone: handle ? (x ? "pass" : "pending") : "pending",
      hardGate: true
    },
    {
      id: "x-age",
      label: "Account age",
      result: ageDays !== null ? `${ageDays} days` : "Unknown",
      tone: claimTone(agePass, ageBlocked),
      hardGate: true,
      blocked: ageBlocked
    },
    {
      id: "x-audience",
      label: "Audience",
      result: followers !== null ? `${followers.toLocaleString("en-US")} followers` : "Unknown",
      tone: claimTone(audiencePass, audienceBlocked),
      hardGate: true,
      blocked: audienceBlocked
    },
    {
      id: "x-project",
      label: "Project posts",
      result:
        projectPosts !== null
          ? projectSampleFull
            ? `${projectPosts} of ${x?.timelineCount ?? 0} recent`
            : `${projectPosts} of ${x?.timelineCount ?? 0} recent / deeper scan needed`
          : "Unknown",
      tone: claimTone(projectPass, projectBlocked),
      hardGate: true,
      blocked: projectBlocked
    },
    {
      id: "x-fraud",
      label: "Fraud flags",
      result: negative !== null ? `${negative} negative reviews` : "No Ethos record",
      tone: claimTone(fraudPass, fraudBlocked),
      hardGate: true,
      blocked: fraudBlocked
    },
    {
      id: "ethos",
      label: "Ethos",
      result: ethosScore !== null ? `${ethosScore} / ${ethos?.level ?? "unrated"} / +${priority}` : "No score",
      tone: ethosScore !== null ? "pass" : "pending"
    },
    {
      id: "identity",
      label: "Identity",
      result: x ? (identity ? "Name and avatar" : "Profile incomplete") : "No X profile",
      tone: claimTone(identityPass),
      hardGate: false
    },
    {
      id: "build",
      label: "Live build",
      result: site.ok ? `HTTP ${site.status ?? 200} / ${site.latency ?? 0}ms` : "Unreachable",
      tone: claimTone(site.ok, buildBlocked),
      hardGate: true,
      blocked: buildBlocked
    },
    {
      id: "evidence",
      label: "Evidence page",
      result: evidence.ok ? "Reachable" : "Not found",
      tone: claimTone(evidence.ok, evidenceBlocked),
      hardGate: true,
      blocked: evidenceBlocked
    },
    {
      id: "wallet",
      label: "Founder wallet",
      result: owner ? shortAddress(raise!.founder) : "Missing",
      tone: owner ? (walletFlags.length ? "flag" : "pass") : "pending"
    }
  ];

  return {
    proofScore,
    proofStatus,
    proofChecks,
    blocked,
    priority
  };
}

function buildSignal(
  x: AgentX | null,
  ethos: AgentEthos | null,
  trends: AgentTrends,
  raise: AgentRaise | null,
  site: AgentSite,
  evidence: AgentSite,
  observedAt: number
): AgentSnapshot["signal"] {
  const followers = x?.followers ?? null;
  const projectPosts = x?.projectPosts ?? null;
  const hnStories = trends.hnStories;
  const githubRepos = trends.githubRepos;
  const committed = raise ? Number(raise.committed) : 0;
  const progress = raise?.progress ?? 0;

  const followerScore = followers !== null ? clamp((Math.log10(followers + 1) / 6) * 45, 0, 45) : 0;
  const postScore = projectPosts !== null ? clamp(projectPosts * 1.5, 0, 15) : 0;
  const hnScore = hnStories !== null ? clamp((Math.log10(hnStories + 1) / 4) * 20, 0, 20) : 0;
  const attention = Math.round(clamp(followerScore + postScore + hnScore + progress * 0.2, 0, 100));

  let evidenceScore = 0;
  if (site.ok) evidenceScore += 30;
  if (evidence.ok) evidenceScore += 15;
  if (committed > 0) evidenceScore += 20;
  if (projectPosts !== null && projectPosts >= 10) evidenceScore += 10;
  if (raise?.price !== null && raise?.price !== undefined) evidenceScore += 10;
  evidenceScore += progress * 0.15;
  const evidenceTotal = Math.round(clamp(evidenceScore, 0, 100));

  const githubScore = githubRepos !== null ? clamp((Math.log10(githubRepos + 1) / 4) * 75, 0, 75) : 0;
  const hnCrowding = hnStories !== null ? clamp((Math.log10(hnStories + 1) / 4) * 25, 0, 25) : 0;
  const crowding = githubRepos === null && hnStories === null ? 0 : Math.round(clamp(githubScore + hnCrowding, 0, 100));

  const chatter = hnStories !== null ? clamp((Math.log10(hnStories + 1) / 4) * 100, 0, 100) : 50;
  const buildField = githubRepos !== null ? clamp((Math.log10(githubRepos + 1) / 4) * 100, 0, 100) : 50;
  const whiteSpace =
    githubRepos === null && hnStories === null
      ? 50
      : Math.round(clamp(50 + (chatter - buildField) * 0.5, 0, 100));

  const scores: AgentSignalScores = {
    attention,
    evidence: evidenceTotal,
    crowding,
    whiteSpace
  };

  const sources: string[] = [];
  if (raise) sources.push("Base Sepolia");
  if (site.ok) sources.push("Live build");
  if (evidence.ok) sources.push("Evidence");
  if (x) sources.push("X profile");
  if (ethos) sources.push("Ethos API");
  if (githubRepos !== null) sources.push("GitHub");
  if (hnStories !== null) sources.push("Hacker News");
  const confidence = Math.round((sources.length / 7) * 100);

  const pulse = Math.round(clamp((attention + evidenceTotal + whiteSpace + (100 - crowding)) / 4, 0, 100));
  const status = pulse >= 70 ? "Hot" : pulse >= 45 ? "Warming" : "Quiet";

  return {
    pulse,
    status,
    checks: [
      {
        id: "attention",
        label: "Attention",
        result: `${attention} / 100`,
        tone: attention >= 60 ? "pass" : attention >= 35 ? "pending" : "flag"
      },
      {
        id: "evidence",
        label: "Evidence",
        result: `${evidenceTotal} / 100`,
        tone: evidenceTotal >= 60 ? "pass" : evidenceTotal >= 35 ? "pending" : "flag"
      },
      {
        id: "crowding",
        label: "Crowding",
        result: `${crowding} / 100`,
        tone: crowding >= 65 ? "flag" : crowding >= 40 ? "pending" : "pass"
      },
      {
        id: "white-space",
        label: "White space",
        result: `${whiteSpace} / 100`,
        tone: whiteSpace >= 60 ? "pass" : whiteSpace >= 35 ? "pending" : "flag"
      }
    ],
    scores,
    confidence,
    sources,
    thesis: thesisFor(scores, confidence),
    observedAt
  };
}

async function computeSnapshot(handle: string | null): Promise<AgentSnapshot> {
  const observedAt = Date.now();
  const [site, evidence, raiseResult, xResult, ethosResult, trendsResult] = await Promise.all([
    checkSite(BUILD_URL),
    checkSite(EVIDENCE_URL),
    readRaise()
      .then((raise) => ({ raise, error: null as string | null }))
      .catch((reason) => ({ raise: null, error: errorText(reason) })),
    handle ? readX(handle, PROJECT_KEYWORDS).catch(() => null) : Promise.resolve(null),
    handle ? readEthos(handle).catch(() => null) : Promise.resolve(null),
    readTrends(PROJECT_KEYWORDS).catch(() => ({ githubRepos: null, hnStories: null }))
  ]);

  const raise = raiseResult.raise;
  const x = xResult;
  const ethos = ethosResult;
  const trends = trendsResult;
  let walletFlags: string[] = [];
  if (raise) {
    try {
      walletFlags = await readWalletFlags(raise.founder);
    } catch {
      walletFlags = [];
    }
  }

  const proof = buildScoreProof(x, ethos, site, evidence, raise, walletFlags, handle);
  const signal = buildSignal(x, ethos, trends, raise, site, evidence, observedAt);

  return {
    online: Boolean(raise || x || ethos || site.ok),
    observedAt,
    handle,
    project: PROJECT_NAME,
    proof: {
      score: proof.proofScore,
      status: proof.proofStatus,
      blocked: proof.blocked,
      priority: proof.priority,
      checks: proof.proofChecks,
      x,
      ethos,
      observedAt
    },
    signal,
    raise,
    site,
    trends,
    error: raiseResult.error
  };
}

function cacheKey(handle: string | null) {
  return `${handle ?? ""}|${PROJECT_NAME}|${PROJECT_KEYWORDS.join(",")}`;
}

export async function runAgents(
  options: { fresh?: boolean; handle?: string | null } = {}
): Promise<AgentSnapshot> {
  const requested = options.handle?.trim();
  const handle = requested ? normalizeHandle(requested) : DEFAULT_HANDLE;
  const key = cacheKey(handle || null);
  const now = Date.now();

  if (!options.fresh && snapshotCache?.key === key && now - snapshotCache.at < SNAPSHOT_CACHE_MS) {
    return snapshotCache.value;
  }
  if (inflight?.key === key) return inflight.promise;

  const promise = computeSnapshot(handle || null)
    .then((value) => {
      snapshotCache = { key, at: Date.now(), value };
      return value;
    })
    .catch((reason) => {
      const observedAt = Date.now();
      const emptyTrends: AgentTrends = { githubRepos: null, hnStories: null };
      const emptySignal: AgentSnapshot["signal"] = {
        pulse: 0,
        status: "Offline",
        checks: [{ id: "engine", label: "Agent engine", result: "Retrying", tone: "pending" }],
        scores: { attention: 0, evidence: 0, crowding: 0, whiteSpace: 0 },
        confidence: 0,
        sources: [],
        thesis: "The reading is offline. The next beat will retry.",
        observedAt
      };
      const value: AgentSnapshot = {
        online: false,
        observedAt,
        handle: handle || null,
        project: PROJECT_NAME,
        proof: {
          score: 0,
          status: "Offline",
          blocked: false,
          priority: 0,
          checks: [{ id: "engine", label: "Agent engine", result: "Retrying", tone: "pending" }],
          x: null,
          ethos: null,
          observedAt
        },
        signal: emptySignal,
        raise: null,
        site: { url: BUILD_URL, ok: false, status: null, latency: null },
        trends: emptyTrends,
        error: errorText(reason)
      };
      snapshotCache = { key, at: Date.now(), value };
      return value;
    })
    .finally(() => {
      if (inflight?.key === key) inflight = null;
    });

  inflight = { key, promise };
  return promise;
}

export function agentSource() {
  return {
    raise: RAISE_ADDRESS,
    build: BUILD_URL,
    evidence: EVIDENCE_URL,
    site: SITE_BASE,
    handle: DEFAULT_HANDLE || null,
    project: PROJECT_NAME,
    keywords: PROJECT_KEYWORDS
  };
}
