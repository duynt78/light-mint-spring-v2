import { createServerFn } from "@tanstack/react-start";

export type NewsItem = { title: string; link: string; source: string; time: string; at: number };

const TOPICS = {
  crypto: "bitcoin OR ethereum OR crypto",
  economy: "kinh tế OR lạm phát OR lãi suất",
  politics: "chính trị Việt Nam",
  tech: "công nghệ OR trí tuệ nhân tạo",
  cars: "ô tô OR xe điện",
  property: "bất động sản",
} as const;

export type Topic = keyof typeof TOPICS;

function decode(value: string): string {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'" };
  return value
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, body: string) => {
      const key = body.toLowerCase();
      if (key.startsWith("#x")) return String.fromCharCode(parseInt(key.slice(2), 16));
      if (key.startsWith("#")) return String.fromCharCode(Number(key.slice(1)));
      return named[key] ?? entity;
    })
    .replace(/<[^>]+>/g, "")
    .trim();
}

function itemsFromRss(xml: string): NewsItem[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 40).flatMap((match) => {
    const block = match[1] ?? "";
    const title = decode(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "");
    const link = decode(block.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? "");
    const source = labelSource(decode(block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] ?? "Google News"));
    const published = decode(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? "");
    const parsed = published ? new Date(published) : null;
    const at = parsed && !Number.isNaN(parsed.getTime()) ? parsed.getTime() : 0;
    const time = at ? new Date(at).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : "";
    if (!title || !link.startsWith("http") || junk(title)) return [];
    return [{ title, link, source, time, at }];
  });
}

function labelSource(source: string): string {
  const text = source.toLowerCase();
  if (text.includes("cafeland")) return "CafeLand";
  if (text.includes("batdongsan")) return "Batdongsan.com.vn";
  if (text.includes("nhatot") || text.includes("nhà tốt") || text.includes("nha tot")) return "Nhà Tốt";
  if (text.includes("alonhadat")) return "Alonhadat";
  return source || "Google News";
}

function junk(title: string): boolean {
  return /thành viên|trang \d|đăng nhập|liên hệ|just a moment/i.test(title);
}

async function google(query: string): Promise<NewsItem[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=vi&gl=VN&ceid=VN:vi`;
  const res = await fetch(url, { cache: "no-store", headers: { accept: "application/rss+xml, application/xml, text/xml" } });
  if (!res.ok) return [];
  return itemsFromRss(await res.text());
}

async function cafeland(): Promise<NewsItem[]> {
  const res = await fetch("https://cafeland.vn/tin-tuc/", {
    headers: { accept: "text/html", "user-agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) return [];
  const html = await res.text();
  const seen = new Set<string>();
  const items: NewsItem[] = [];
  for (const match of html.matchAll(/<a[^>]+href="(https?:\/\/cafeland\.vn\/tin-tuc\/[^"]+|\/tin-tuc\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = match[1] ?? "";
    const link = href.startsWith("http") ? href : `https://cafeland.vn${href}`;
    const title = decode(match[2] ?? "").replace(/\s+/g, " ");
    if (title.length < 28 || seen.has(link) || !/\/tin-tuc\/.+\d/.test(link) || junk(title)) continue;
    seen.add(link);
    items.push({ title, link, source: "CafeLand", time: "", at: Date.now() });
    if (items.length >= 6) break;
  }
  return items;
}

async function propertyNews(): Promise<NewsItem[]> {
  const settled = await Promise.allSettled([
    cafeland(),
    google("site:batdongsan.com.vn when:14d"),
    google("site:nhatot.com when:14d"),
    google("site:alonhadat.com.vn when:14d"),
  ]);
  const groups = settled.map((item) => (item.status === "fulfilled" ? item.value : []));
  const mixed: NewsItem[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < 6; i++) {
    for (const group of groups) {
      const row = group[i];
      if (!row || seen.has(row.link)) continue;
      seen.add(row.link);
      mixed.push(row);
    }
  }
  return mixed.slice(0, 16);
}

export const getNews = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as { topic?: string; at?: number }) : {};
    const topic = raw.topic && raw.topic in TOPICS ? (raw.topic as Topic) : "crypto";
    const at = typeof raw.at === "number" ? raw.at : Date.now();
    return { topic, at };
  })
  .handler(async ({ data }) => {
    if (data.topic === "property") return propertyNews();
    const q = `${TOPICS[data.topic]} when:1d`;
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=vi&gl=VN&ceid=VN:vi&t=${data.at}`;
    const res = await fetch(url, {
      cache: "no-store",
      headers: { accept: "application/rss+xml, application/xml, text/xml", "cache-control": "no-cache" },
    });
    if (!res.ok) return [] as NewsItem[];
    return itemsFromRss(await res.text()).sort((a, b) => b.at - a.at).slice(0, 12);
  });
