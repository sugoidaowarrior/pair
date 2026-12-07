import type { AgentX } from "./types";

const X_CACHE_MS = 10 * 60_000;
const X_FAIL_CACHE_MS = 60_000;
const X_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

type CacheEntry = { at: number; value: AgentX | null };

const cache = new Map<string, CacheEntry>();

export function normalizeHandle(raw: unknown) {
  if (typeof raw !== "string") return "";
  const handle = raw.trim().replace(/^@+/, "");
  return /^[A-Za-z0-9_]{1,15}$/.test(handle) ? handle : "";
}

function numberAfter(html: string, key: string) {
  const match = html.match(new RegExp(`${key}:(\\d+)`));
  return match ? Number(match[1]) : null;
}

function parseJoined(html: string) {
  const createdAt = html.match(/createdAtMs:(\d{12,})/);
  if (createdAt) {
    const date = new Date(Number(createdAt[1]));
    if (!Number.isNaN(date.getTime())) return date;
  }
  const joined = html.match(/Joined\s+([A-Z][a-z]{2})\s+(\d{4})/);
  if (joined) {
    const date = new Date(`${joined[1]} 1, ${joined[2]} 00:00:00 UTC`);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return null;
}

function parseTimeline(html: string, keywords: string[]) {
  const segments: string[] = [];
  const seen = new Set<string>();
  let cursor = 0;

  while (segments.length < 60) {
    const start = html.indexOf("full_text", cursor);
    if (start < 0) break;
    cursor = start + 9;
    const window = html.slice(start, start + 2_600);
    const end = window.indexOf("hashtag_entities");
    const text = (end > 0 ? window.slice(0, end) : window.slice(0, 1_400)).trim();
    const key = text.slice(0, 120);
    if (key.length > 0 && !seen.has(key)) {
      seen.add(key);
      segments.push(text);
    }
  }

  return {
    segments,
    projectPosts: countProjectPosts(segments, keywords)
  };
}

function countProjectPosts(segments: string[], keywords: string[]) {
  if (segments.length === 0) return null;
  const needles = keywords.map((keyword) => keyword.toLowerCase()).filter(Boolean);
  if (needles.length === 0) return null;
  return segments.filter((segment) => needles.some((needle) => segment.toLowerCase().includes(needle))).length;
}

async function readFxTimeline(handle: string): Promise<string[]> {
  try {
    const response = await fetch(`https://api.fxtwitter.com/2/profile/${encodeURIComponent(handle)}/statuses?count=20`, {
      cache: "no-store",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(5_000)
    });
    if (!response.ok) return [];
    const data = (await response.json()) as { results?: Array<{ type?: string; text?: string }> };
    if (!Array.isArray(data.results)) return [];
    const seen = new Set<string>();
    const texts: string[] = [];
    data.results.forEach((item) => {
      if (item.type !== "status" || typeof item.text !== "string") return;
      const key = item.text.slice(0, 120);
      if (seen.has(key)) return;
      seen.add(key);
      texts.push(item.text);
    });
    return texts;
  } catch {
    return [];
  }
}

async function fetchProfile(handle: string, keywords: string[]): Promise<AgentX | null> {
  const [response, extra] = await Promise.all([
    fetch(`https://x.com/${encodeURIComponent(handle)}`, {
      cache: "no-store",
      redirect: "follow",
      headers: {
        "user-agent": X_UA,
        accept: "text/html,application/xhtml+xml",
        "accept-language": "en-US,en;q=0.9"
      },
      signal: AbortSignal.timeout(6_000)
    }),
    readFxTimeline(handle)
  ]);

  if (!response.ok) return null;
  const html = await response.text();
  const marker = `screenName:"${handle}"`;
  const index = html.indexOf(marker);
  if (index < 0 && !/followers:(\d+)/.test(html)) return null;

  const around = index >= 0 ? html.slice(Math.max(0, index - 900), index + 400) : html.slice(0, 12_000);
  const followers = numberAfter(html, "followers");
  const tweets = numberAfter(html, "tweets");
  const joined = parseJoined(html);
  const ageDays = joined ? Math.floor((Date.now() - joined.getTime()) / 86_400_000) : null;
  const timeline = parseTimeline(html, keywords);
  let segments = timeline.segments;
  if (segments.length < 10) {
    if (extra.length > 0) {
      const seen = new Set(segments.map((segment) => segment.slice(0, 120)));
      extra.forEach((segment) => {
        const key = segment.slice(0, 120);
        if (seen.has(key)) return;
        seen.add(key);
        segments.push(segment);
      });
    }
  }
  const projectPosts = countProjectPosts(segments, keywords);

  return {
    handle,
    url: `https://x.com/${handle}`,
    name: around.match(/name:"([^"]+)"/)?.[1] ?? null,
    avatar: around.match(/avatarUrl:"([^"]+)"/)?.[1] ?? null,
    followers,
    tweets,
    joinedAt: joined ? joined.toISOString() : null,
    ageDays,
    projectPosts,
    timelineCount: segments.length,
    verified: /isBlueVerified:!0/.test(around)
  };
}

export async function readX(handle: string, keywords: string[]): Promise<AgentX | null> {
  if (!handle) return null;
  const key = `${handle.toLowerCase()}|${keywords.join(",")}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < (cached.value ? X_CACHE_MS : X_FAIL_CACHE_MS)) {
    return cached.value;
  }

  try {
    const value = await fetchProfile(handle, keywords);
    cache.set(key, { at: Date.now(), value });
    return value;
  } catch {
    cache.set(key, { at: Date.now(), value: null });
    return null;
  }
}
