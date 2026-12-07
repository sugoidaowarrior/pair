const X_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

export type ParsedPost = {
  id: string;
  handle: string;
  text: string;
  url: string;
};

export function parsePostUrl(raw: unknown): { id: string; handle: string | null } | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value) return null;
  const match = value.match(/(?:x|twitter)\.com\/(?:([A-Za-z0-9_]{1,15})\/)?(?:i\/)?status\/(\d{5,25})/i);
  if (!match) return null;
  const handle = match[1] && /^[A-Za-z0-9_]{1,15}$/.test(match[1]) ? match[1] : null;
  return { id: match[2], handle };
}

function unescapeText(raw: string) {
  return raw
    .replace(/\\\\n/g, "\n")
    .replace(/\\\\"/g, '"')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\");
}

function firstFullText(html: string) {
  const start = html.indexOf("full_text");
  if (start < 0) return null;
  const window = html.slice(start, start + 2_600);
  const end = window.indexOf("hashtag_entities");
  const raw = (end > 0 ? window.slice(0, end) : window.slice(0, 1_400)).trim();
  return unescapeText(raw);
}

function metaContent(html: string, key: string) {
  const pattern = new RegExp(
    `<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']`,
    "i"
  );
  return pattern.exec(html)?.[1] ?? null;
}

async function readFxPost(id: string): Promise<ParsedPost | null> {
  try {
    const response = await fetch(`https://api.fxtwitter.com/status/${encodeURIComponent(id)}`, {
      cache: "no-store",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(6_000)
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      code?: number;
      tweet?: {
        text?: string;
        author?: { screen_name?: string };
      };
    };
    const handle = data.tweet?.author?.screen_name;
    const text = data.tweet?.text;
    if (data.code !== 200 || !handle || !text) return null;
    return {
      id,
      handle,
      text,
      url: `https://x.com/${handle}/status/${id}`
    };
  } catch {
    return null;
  }
}

export async function readPost(postUrl: string): Promise<{ post: ParsedPost | null; error: string | null }> {
  const parsed = parsePostUrl(postUrl);
  if (!parsed) {
    return { post: null, error: "Paste the full link to the X post that contains the code." };
  }

  const fxPost = await readFxPost(parsed.id);
  if (fxPost) return { post: fxPost, error: null };

  const target = parsed.handle
    ? `https://x.com/${parsed.handle}/status/${parsed.id}`
    : `https://x.com/i/status/${parsed.id}`;

  try {
    const response = await fetch(target, {
      cache: "no-store",
      redirect: "follow",
      headers: {
        "user-agent": X_UA,
        accept: "text/html,application/xhtml+xml",
        "accept-language": "en-US,en;q=0.9"
      },
      signal: AbortSignal.timeout(8_000)
    });
    if (!response.ok) {
      return { post: null, error: "The X post could not be opened." };
    }
    const html = await response.text();
    // X status pages list recommended accounts before the target, so read the post creator
    // from the page metadata instead of the first screenName in the bundle.
    const creator = metaContent(html, "twitter:creator");
    const articleAuthor = metaContent(html, "article:author");
    const author =
      creator?.replace(/^@+/, "") ||
      articleAuthor?.match(/(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})/)?.[1] ||
      html.match(/screenName:"([A-Za-z0-9_]{1,15})"/)?.[1] ||
      null;
    const text = metaContent(html, "og:description") ?? firstFullText(html);
    if (!author || !text) {
      return { post: null, error: "The X post could not be read. Open the post in X and try again." };
    }
    return {
      post: { id: parsed.id, handle: author, text, url: target },
      error: null
    };
  } catch {
    return { post: null, error: "The X post could not be read. Open the post in X and try again." };
  }
}
