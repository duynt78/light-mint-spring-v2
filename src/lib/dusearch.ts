export type Lane = "buyer" | "authority";
export type Theme = "pain" | "desire" | "solution" | "money" | "alt";
export type Pattern =
  | "pricing-rage"
  | "churn"
  | "build-vs-buy"
  | "rfp-bait"
  | "stack-audit"
  | "alternative-seeking"
  | "resurrect"
  | "rivals";

export const SOURCE_LIST = [
  { id: "reddit", label: "Reddit", open: true, note: "RSS công khai theo subreddit" },
  { id: "lemmy", label: "Lemmy", open: true, note: "Tìm trên lemmy.world" },
  { id: "quora", label: "Quora", open: false, note: "Không có API tìm công khai" },
  { id: "discord", label: "Discord", open: false, note: "Máy chủ riêng, không tìm công khai" },
  { id: "hn", label: "Hacker News", open: true, note: "API Algolia công khai" },
  { id: "stack", label: "Stack Exchange", open: true, note: "Câu hỏi công khai trên Stack Overflow" },
  { id: "bsky", label: "Bluesky", open: true, note: "Tìm bài công khai" },
  { id: "facebook", label: "Facebook Groups", open: false, note: "Nhóm không mở API tìm" },
  { id: "mastodon", label: "Mastodon", open: true, note: "Hashtag công khai trên mastodon.social" },
  { id: "lobsters", label: "Lobsters", open: true, note: "Bài mới công khai, lọc theo từ khóa" },
  { id: "discourse", label: "Discourse", open: true, note: "Tìm trên meta.discourse.org" },
] as const;

export type SourceId = (typeof SOURCE_LIST)[number]["id"];

const SOURCE_IDS = new Set<string>(SOURCE_LIST.map((item) => item.id));

export function sourceIds(value: unknown): SourceId[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<SourceId>();
  for (const item of value) {
    if (typeof item !== "string" || !SOURCE_IDS.has(item)) continue;
    seen.add(item as SourceId);
    if (seen.size >= 8) break;
  }
  return [...seen];
}

export type RawPost = { source: string; sub: string; title: string; href: string; text: string; at: number };
export type ScoredPost = RawPost & { lane: Lane; patterns: Pattern[]; themes: Theme[]; score: number };

const BUYER = new Set<Pattern>(["pricing-rage", "churn", "alternative-seeking", "rfp-bait", "rivals"]);

const PATTERN_WORDS: Record<Exclude<Pattern, "resurrect" | "rivals">, string[]> = {
  "pricing-rage": ["price hike", "renewal", "too expensive", "overpriced", "raised the price", "subscription cost", "tăng giá"],
  churn: ["switching from", "ditch", "moved off", "cancel my", "looking to leave", "bỏ dùng"],
  "build-vs-buy": ["build vs buy", "build it ourselves", "roll our own", "in-house", "tự làm"],
  "rfp-bait": [" vs ", "versus", "which is better", "comparison", "so với"],
  "stack-audit": ["too many tools", "cut tools", "simplify the stack", "replace our stack"],
  "alternative-seeking": ["alternative to", "alternatives for", "replacement for", "instead of", "thay cho"],
};

const THEME_WORDS: Record<Theme, string[]> = {
  pain: ["struggle", "frustrating", "annoying", "hate", "problem", "pain", "khó chịu", "nỗi đau"],
  desire: ["i wish", "would love", "want a", "need a way", "mong", "ước"],
  solution: ["looking for", "recommend", "how do i", "anyone use", "what tool", "cần công cụ"],
  money: ["price", "cost", "pay", "budget", "worth it", "giá", "chi phí"],
  alt: ["alternative", "competitor", "instead of", "thay thế"],
};

export const PATTERN_LABEL: Record<Pattern, string> = {
  "pricing-rage": "Bực giá gia hạn",
  churn: "Muốn bỏ công cụ",
  "build-vs-buy": "Tự làm hay mua",
  "rfp-bait": "So sánh A với B",
  "stack-audit": "Cắt bớt công cụ",
  "alternative-seeking": "Tìm sản phẩm thay",
  resurrect: "Bài cũ vẫn được đọc",
  rivals: "Nhắc đối thủ",
};

export const THEME_LABEL: Record<Theme, string> = {
  pain: "Điểm đau",
  desire: "Mong muốn",
  solution: "Xin giải pháp",
  money: "Nói về tiền",
  alt: "Tìm thay thế",
};

function has(text: string, words: string[]): boolean {
  return words.some((word) => text.includes(word));
}

function decode(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, '"')
    .replace(/&#39;|'/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function tag(chunk: string, name: string): string {
  const match = new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`).exec(chunk);
  return match?.[1] ?? "";
}

export function parseRedditFeed(xml: string, fallbackSub: string): RawPost[] {
  const chunks = xml.split(/<entry\b|<item\b/).slice(1);
  const posts: RawPost[] = [];
  for (const chunk of chunks) {
    const title = decode(tag(chunk, "title")).slice(0, 240);
    const links = [...chunk.matchAll(/<link\b[^>]*href="([^"]+)"/g)].map((item) => item[1]);
    const plain = decode(tag(chunk, "link"));
    const href = links.find((item) => item.includes("/comments/")) ?? links[0] ?? plain;
    const when = tag(chunk, "updated") || tag(chunk, "published") || tag(chunk, "pubDate");
    const at = Date.parse(decode(when));
    const text = decode(tag(chunk, "content") || tag(chunk, "description")).slice(0, 500);
    const sub = /\/r\/([A-Za-z0-9_]+)/.exec(href)?.[1] ?? fallbackSub;
    if (!title || !href.startsWith("https://")) continue;
    posts.push({ source: "Reddit", sub, title, href, text, at: Number.isFinite(at) ? at : 0 });
    if (posts.length >= 25) break;
  }
  return posts;
}

export function scorePost(post: RawPost, rivals: string[], now = Date.now()): ScoredPost {
  const text = `${post.title}\n${post.text}`.toLowerCase();
  const patterns: Pattern[] = [];
  for (const [name, words] of Object.entries(PATTERN_WORDS) as [Exclude<Pattern, "resurrect" | "rivals">, string[]][]) {
    if (has(text, words)) patterns.push(name);
  }
  const names = rivals.map((item) => item.trim().toLowerCase()).filter((item) => item.length >= 2);
  if (names.some((name) => text.includes(name))) patterns.push("rivals");
  const ageDays = post.at > 0 ? (now - post.at) / 86_400_000 : 0;
  if (ageDays >= 180 && ageDays <= 540) patterns.push("resurrect");
  const themes = (Object.keys(THEME_WORDS) as Theme[]).filter((theme) => has(text, THEME_WORDS[theme]));
  const buyer = patterns.some((item) => BUYER.has(item));
  const fresh = post.at > 0 && now - post.at < 86_400_000;
  const score = Math.min(99, (buyer ? 40 : patterns.length ? 20 : 8) + (fresh ? 15 : 0) + patterns.length * 8 + themes.length * 4);
  return { ...post, patterns, themes, lane: buyer ? "buyer" : "authority", score };
}

export function ageLabel(at: number, now = Date.now()): string {
  if (!at) return "chưa rõ lúc đăng";
  const hours = Math.max(0, Math.round((now - at) / 3_600_000));
  if (hours < 24) return `${hours} giờ`;
  const days = Math.round(hours / 24);
  return `${days} ngày`;
}
