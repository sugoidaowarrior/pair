import type { AgentEthos } from "./types";

const ETHOS_API = "https://api.ethos.network/api";
const ETHOS_CLIENT = process.env.AGENT_ETHOS_CLIENT?.trim() || "pair@1.0.0";
const ETHOS_CACHE_MS = 10 * 60_000;
const ETHOS_FAIL_CACHE_MS = 60_000;

type CacheEntry = { at: number; value: AgentEthos | null };

type EthosScore = { score?: number; level?: string };
type EthosUser = {
  score?: number;
  humanVerificationStatus?: string | null;
  influenceFactorPercentile?: number;
  stats?: {
    review?: {
      received?: {
        negative?: number;
        neutral?: number;
        positive?: number;
      };
    };
  };
};
type EthosLegacy = {
  data?: {
    score?: number;
    elements?: Record<string, { raw?: number; weighted?: number }>;
  };
};

const cache = new Map<string, CacheEntry>();

function levelFor(score: number | null) {
  if (score === null) return null;
  if (score < 800) return "untrusted";
  if (score < 1200) return "questionable";
  if (score < 1400) return "neutral";
  if (score < 1600) return "known";
  if (score < 1800) return "established";
  if (score < 2200) return "reputable";
  return "renowned";
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, {
      cache: "no-store",
      headers: {
        "X-Ethos-Client": ETHOS_CLIENT,
        accept: "application/json"
      },
      signal: AbortSignal.timeout(5_000)
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function readEthos(handle: string): Promise<AgentEthos | null> {
  if (!handle) return null;
  const cached = cache.get(handle.toLowerCase());
  if (
    cached &&
    Date.now() - cached.at < (cached.value ? ETHOS_CACHE_MS : ETHOS_FAIL_CACHE_MS)
  ) {
    return cached.value;
  }

  const userkey = `service:x.com:username:${handle}`;
  const [scoreResult, userResult, legacyResult] = await Promise.allSettled([
    fetchJson<EthosScore>(`${ETHOS_API}/v2/score/userkey?userkey=${encodeURIComponent(userkey)}`),
    fetchJson<EthosUser>(`${ETHOS_API}/v2/user/by/x/${encodeURIComponent(handle)}`),
    fetchJson<EthosLegacy>(`${ETHOS_API}/v1/score/${encodeURIComponent(userkey)}`)
  ]);

  const score = scoreResult.status === "fulfilled" ? scoreResult.value : null;
  const user = userResult.status === "fulfilled" ? userResult.value : null;
  const legacy = legacyResult.status === "fulfilled" ? legacyResult.value : null;

  if (!score && !user) {
    cache.set(handle.toLowerCase(), { at: Date.now(), value: null });
    return null;
  }

  const elements = legacy?.data?.elements ?? {};
  const rawScore = score?.score ?? user?.score ?? legacy?.data?.score ?? null;
  const level = score?.level ?? levelFor(rawScore);
  const negative = user?.stats?.review?.received?.negative ?? null;
  const ageDays = elements["Twitter Account Age Impact"]?.raw ?? null;
  const slashPenalty = elements.Slashed?.raw ?? null;

  const value: AgentEthos = {
    score: rawScore,
    level,
    negative,
    humanVerified: user?.humanVerificationStatus === "VERIFIED",
    influencePercentile: user?.influenceFactorPercentile ?? null,
    ageDays,
    slashPenalty: slashPenalty !== null ? Math.abs(slashPenalty) : null,
    profileUrl: `https://app.ethos.network/profile/x/${handle}`
  };

  cache.set(handle.toLowerCase(), { at: Date.now(), value });
  return value;
}
