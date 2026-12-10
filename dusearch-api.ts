import { createServerFn } from "@tanstack/react-start";
import { parseRedditFeed, scorePost, sourceIds, SOURCE_LIST, type RawPost, type ScoredPost, type SourceId } from "@/lib/dusearch";

const cache = new Map<string, { at: number; body: string }>();
const CLOSED = new Set<SourceId>(SOURCE_LIST.filter((item) => !item.open).map((item) => item.id));

function clip(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function subsOf(value: unknown): string[] {
  const seen = new Set<string>();
  for (const part of clip(value, 120).split(/[\s,]+/)) {
    const name = part.replace(/^r\//i, "");
    if (!/^[A-Za-z0-9_]{2,21}$/.test(name)) continue;
    seen.add(name);
    if (seen.size >= 3) break;
  }
  return [...seen];
}

function wordsOf(value: unknown): string[] {
  return clip(value, 180)
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter((item) => item.length >= 2)
    .slice(0, 8);
}

async function pull(url: string, accept: string): Promise<string> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < 600_000) return hit.body;
  const res = await fetch(url, {
    headers: { Accept: accept, "User-Agent": "honamduy-dusearch/1.0 (public research; does not post)" },
    signal: AbortSignal.timeout(12000),
  });
  if (res.status === 429) throw new Error("Nguồn đang giới hạn. Đợi rồi quét lại.");
  if (!res.ok) throw new Error(`trả ${res.status}`);
  const body = await res.text();
  cache.set(url, { at: Date.now(), body });
  return body;
}

function row(source: string, sub: string, title: string, href: string, text: string, at: number): RawPost | null {
  const clean = title.replace(/\s+/g, " ").trim().slice(0, 240);
  if (!clean || !href.startsWith("https://")) return null;
  return { source, sub: sub.slice(0, 40) || source, title: clean, href, text: text.replace(/\s+/g, " ").trim().slice(0, 500), at: Number.isFinite(at) ? at : 0 };
}

async function fromReddit(subs: string[], query: string): Promise<RawPost[]> {
  if (subs.length === 0) throw new Error("Reddit cần ít nhất một subreddit.");
  const posts: RawPost[] = [];
  for (const sub of subs) {
    const url = query
      ? `https://www.reddit.com/r/${sub}/search.rss?q=${encodeURIComponent(query)}&restrict_sr=on&sort=new&t=year`
      : `https://www.reddit.com/r/${sub}/new.rss`;
    posts.push(...parseRedditFeed(await pull(url, "application/atom+xml, application/rss+xml, text/xml"), sub));
  }
  return posts;
}

async function fromLemmy(query: string): Promise<RawPost[]> {
  const url = query
    ? `https://lemmy.world/api/v3/search?q=${encodeURIComponent(query)}&type_=Posts&listing_type=All&sort=New&limit=8`
    : "https://lemmy.world/api/v3/post/list?type_=All&sort=New&limit=8";
  const body = JSON.parse(await pull(url, "application/json")) as { posts?: { post?: { name?: string; body?: string; ap_id?: string; published?: string; community?: { name?: string } } }[] };
  return (body.posts ?? []).flatMap((item) => {
    const post = item.post;
    if (!post) return [];
    const next = row("Lemmy", post.community?.name || "lemmy.world", post.name || "", post.ap_id || "", post.body || "", Date.parse(post.published || ""));
    return next ? [next] : [];
  });
}

async function fromHn(query: string): Promise<RawPost[]> {
  const url = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=8`;
  const body = JSON.parse(await pull(url, "application/json")) as { hits?: { title?: string; story_text?: string; objectID?: string; created_at?: string }[] };
  return (body.hits ?? []).flatMap((hit) => {
    const next = row("Hacker News", "HN", hit.title || "", hit.objectID ? `https://news.ycombinator.com/item?id=${hit.objectID}` : "", hit.story_text || "", Date.parse(hit.created_at || ""));
    return next ? [next] : [];
  });
}

async function fromStack(query: string): Promise<RawPost[]> {
  const url = query
    ? `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=creation&site=stackoverflow&pagesize=8&q=${encodeURIComponent(query)}`
    : "https://api.stackexchange.com/2.3/questions?order=desc&sort=creation&site=stackoverflow&pagesize=8";
  const body = JSON.parse(await pull(url, "application/json")) as { items?: { title?: string; link?: string; creation_date?: number }[]; error_message?: string };
  if (body.error_message) throw new Error(body.error_message);
  return (body.items ?? []).flatMap((item) => {
    const next = row("Stack Exchange", "stackoverflow", item.title || "", item.link || "", "", (item.creation_date || 0) * 1000);
    return next ? [next] : [];
  });
}

async function fromBsky(query: string): Promise<RawPost[]> {
  if (!query) throw new Error("Bluesky cần từ khóa.");
  const url = `https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts?q=${encodeURIComponent(query)}&limit=8`;
  const body = JSON.parse(await pull(url, "application/json")) as { posts?: { uri?: string; indexedAt?: string; author?: { handle?: string }; record?: { text?: string } }[] };
  return (body.posts ?? []).flatMap((post) => {
    const rkey = post.uri?.split("/").pop() || "";
    const handle = post.author?.handle || "";
    const href = handle && rkey ? `https://bsky.app/profile/${handle}/post/${rkey}` : "";
    const text = post.record?.text || "";
    const next = row("Bluesky", handle, text.slice(0, 120) || "Bài Bluesky", href, text, Date.parse(post.indexedAt || ""));
    return next ? [next] : [];
  });
}

async function fromMastodon(keywords: string[]): Promise<RawPost[]> {
  const tag = (keywords[0] || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (tag.length < 2) throw new Error("Mastodon chỉ đọc một hashtag công khai. Thêm từ khóa chữ không dấu.");
  const url = `https://mastodon.social/api/v1/timelines/tag/${encodeURIComponent(tag)}?limit=8`;
  const body = JSON.parse(await pull(url, "application/json")) as { content?: string; url?: string; created_at?: string; account?: { acct?: string } }[];
  if (!Array.isArray(body)) return [];
  return body.flatMap((item) => {
    const text = (item.content || "").replace(/<[^>]+>/g, " ");
    const next = row("Mastodon", item.account?.acct || "mastodon.social", text.slice(0, 120) || "Bài Mastodon", item.url || "", text, Date.parse(item.created_at || ""));
    return next ? [next] : [];
  });
}

async function fromLobsters(keywords: string[]): Promise<RawPost[]> {
  const body = JSON.parse(await pull("https://lobste.rs/newest.json", "application/json")) as { title?: string; short_id?: string; created_at?: string; description?: string; tags?: string[] }[];
  const needles = keywords.map((item) => item.toLowerCase());
  const rows = (Array.isArray(body) ? body : []).filter((item) => {
    if (needles.length === 0) return true;
    const hay = `${item.title || ""} ${(item.tags || []).join(" ")}`.toLowerCase();
    return needles.some((word) => hay.includes(word));
  });
  return rows.slice(0, 8).flatMap((item) => {
    const next = row("Lobsters", "lobsters", item.title || "", item.short_id ? `https://lobste.rs/s/${item.short_id}` : "", item.description || "", Date.parse(item.created_at || ""));
    return next ? [next] : [];
  });
}

async function fromDiscourse(query: string): Promise<RawPost[]> {
  if (!query) throw new Error("Discourse cần từ khóa.");
  const url = `https://meta.discourse.org/search.json?q=${encodeURIComponent(query)}`;
  const body = JSON.parse(await pull(url, "application/json")) as { topics?: { id?: number; title?: string; slug?: string; created_at?: string; excerpt?: string }[] };
  return (body.topics ?? []).slice(0, 8).flatMap((topic) => {
    const href = topic.id && topic.slug ? `https://meta.discourse.org/t/${topic.slug}/${topic.id}` : "";
    const next = row("Discourse", "meta.discourse.org", topic.title || "", href, topic.excerpt || "", Date.parse(topic.created_at || ""));
    return next ? [next] : [];
  });
}

const OPEN: Record<Exclude<SourceId, "quora" | "discord" | "facebook">, (subs: string[], query: string, words: string[]) => Promise<RawPost[]>> = {
  reddit: (subs, query) => fromReddit(subs, query),
  lemmy: (_subs, query) => fromLemmy(query),
  hn: (_subs, query) => fromHn(query),
  stack: (_subs, query) => fromStack(query),
  bsky: (_subs, query) => fromBsky(query),
  mastodon: (_subs, _query, words) => fromMastodon(words),
  lobsters: (_subs, _query, words) => fromLobsters(words),
  discourse: (_subs, query) => fromDiscourse(query),
};

export const scanDusearch = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
    const sources = sourceIds(raw.sources);
    return { subs: subsOf(raw.subs), keywords: wordsOf(raw.keywords), rivals: wordsOf(raw.rivals), sources: sources.length ? sources : (["reddit"] as SourceId[]) };
  })
  .handler(async ({ data }): Promise<{ posts: ScoredPost[]; warning: string }> => {
    const query = data.keywords.join(" OR ").slice(0, 180);
    const posts: ScoredPost[] = [];
    const warnings: string[] = [];
    const closed = data.sources.filter((item) => CLOSED.has(item)).map((item) => SOURCE_LIST.find((row) => row.id === item)?.label || item);
    if (closed.length) warnings.push(`${closed.join(", ")} không có API tìm công khai. Không lấy bài.`);
    for (const source of data.sources) {
      if (source === "quora" || source === "discord" || source === "facebook") continue;
      try {
        const found = await OPEN[source](data.subs, query, data.keywords);
        for (const post of found) posts.push(scorePost(post, data.rivals));
      } catch (error) {
        const label = SOURCE_LIST.find((item) => item.id === source)?.label || source;
        warnings.push(`${label}: ${error instanceof Error ? error.message : "không đọc được."}`);
      }
    }
    const seen = new Set<string>();
    const unique = posts.filter((post) => (seen.has(post.href) ? false : seen.add(post.href)));
    unique.sort((a, b) => b.score - a.score || b.at - a.at);
    return { posts: unique.slice(0, 40), warning: warnings.filter(Boolean).join(" ") };
  });
