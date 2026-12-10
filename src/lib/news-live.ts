import { getNews, type NewsItem, type Topic } from "@/lib/news-api";

export type NewsBoard = { items: NewsItem[]; updatedAt: number | null };

const TOPICS: Topic[] = ["crypto", "economy", "politics", "tech", "cars", "property"];
const EVERY = 10 * 60_000;

const empty = (): NewsBoard => ({ items: [], updatedAt: null });

let boards: Record<Topic, NewsBoard> = {
  crypto: empty(),
  economy: empty(),
  politics: empty(),
  tech: empty(),
  cars: empty(),
  property: empty(),
};

const listeners = new Set<() => void>();
let started = false;

function emit() {
  for (const listener of listeners) listener();
}

async function refreshTopic(topic: Topic) {
  try {
    const rows = await getNews({ data: { topic, at: Date.now() } });
    if (rows.length === 0 && boards[topic].items.length > 0) return;
    boards = { ...boards, [topic]: { items: rows, updatedAt: Date.now() } };
    emit();
  } catch {
    /* giữ tin đang có nếu lần này lỗi */
  }
}

function refreshAll() {
  void Promise.allSettled(TOPICS.map((topic) => refreshTopic(topic)));
}

export function startNewsClock() {
  if (started || typeof window === "undefined") return;
  started = true;
  refreshAll();
  window.setInterval(refreshAll, EVERY);
}

export function subscribeNews(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getNewsBoards() {
  return boards;
}
