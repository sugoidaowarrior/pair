import type { AgentTrends } from "./types";

const TREND_CACHE_MS = 15 * 60_000;
const TREND_FAIL_CACHE_MS = 2 * 60_000;

type CacheEntry = { at: number; value: AgentTrends };
const cache = new Map<string, CacheEntry>();

async function countGithub(query: string): Promise<number | null> {
  try {
    const response = await fetch(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&per_page=1`,
      {
        cache: "no-store",
        headers: {
          accept: "application/vnd.github+json",
          "user-agent": "pair-agents"
        },
      signal: AbortSignal.timeout(5_000)
      }
    );
    if (!response.ok) return null;
    const data = (await response.json()) as { total_count?: number };
    return typeof data.total_count === "number" ? data.total_count : null;
  } catch {
    return null;
  }
}

async function countHackerNews(query: string): Promise<number | null> {
  try {
    const response = await fetch(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=1`,
      {
        cache: "no-store",
        headers: { accept: "application/json" },
      signal: AbortSignal.timeout(5_000)
      }
    );
    if (!response.ok) return null;
    const data = (await response.json()) as { nbHits?: number };
    return typeof data.nbHits === "number" ? data.nbHits : null;
  } catch {
    return null;
  }
}

export async function readTrends(keywords: string[]): Promise<AgentTrends> {
  const query = keywords.join(" ").trim();
  if (!query) return { githubRepos: null, hnStories: null };

  const key = query.toLowerCase();
  const cached = cache.get(key);
  if (cached) {
    const ttl = cached.value.githubRepos !== null || cached.value.hnStories !== null
      ? TREND_CACHE_MS
      : TREND_FAIL_CACHE_MS;
    if (Date.now() - cached.at < ttl) return cached.value;
  }

  const [githubRepos, hnStories] = await Promise.all([
    countGithub(query),
    countHackerNews(query)
  ]);
  const value = { githubRepos, hnStories };
  cache.set(key, { at: Date.now(), value });
  return value;
}
