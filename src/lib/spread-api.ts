import { createServerFn } from "@tanstack/react-start";

export type SpreadRow = {
  symbol: string;
  okxBid: number;
  okxAsk: number;
  kucoinBid: number;
  kucoinAsk: number;
  bps: number;
  buy: "OKX" | "KuCoin" | "";
  sell: "OKX" | "KuCoin" | "";
  stale: boolean;
};

type Book = { bid: number; ask: number };

let cache: { at: number; okx: Map<string, Book>; kucoin: Map<string, Book> } | null = null;

async function okxBook(): Promise<Map<string, Book>> {
  const res = await fetch("https://www.okx.com/api/v5/market/tickers?instType=SPOT", {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`OKX ${res.status}`);
  const json = (await res.json()) as { data?: { instId?: string; bidPx?: string; askPx?: string }[] };
  const book = new Map<string, Book>();
  for (const row of json.data ?? []) {
    if (!row.instId?.endsWith("-USDT")) continue;
    const bid = Number(row.bidPx);
    const ask = Number(row.askPx);
    if (bid > 0 && ask >= bid) book.set(row.instId.slice(0, -5), { bid, ask });
  }
  return book;
}

async function kucoinBook(): Promise<Map<string, Book>> {
  const res = await fetch("https://api.kucoin.com/api/v1/market/allTickers", {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`KuCoin ${res.status}`);
  const json = (await res.json()) as { data?: { ticker?: { symbol?: string; buy?: string; sell?: string }[] } };
  const book = new Map<string, Book>();
  for (const row of json.data?.ticker ?? []) {
    if (!row.symbol?.endsWith("-USDT")) continue;
    const bid = Number(row.buy);
    const ask = Number(row.sell);
    if (bid > 0 && ask >= bid) book.set(row.symbol.slice(0, -5), { bid, ask });
  }
  return book;
}

async function books() {
  if (cache && Date.now() - cache.at < 800) return cache;
  const [okx, kucoin] = await Promise.all([okxBook(), kucoinBook()]);
  cache = { at: Date.now(), okx, kucoin };
  return cache;
}

export function crossOf(okx: Book, kucoin: Book): Pick<SpreadRow, "bps" | "buy" | "sell" | "stale"> {
  const okxMid = (okx.bid + okx.ask) / 2;
  const kcMid = (kucoin.bid + kucoin.ask) / 2;
  const mid = (okxMid + kcMid) / 2;
  if (!(mid > 0) || Math.abs(okxMid - kcMid) / mid > 0.025) return { bps: 0, buy: "", sell: "", stale: true };
  const sellOkx = okx.bid - kucoin.ask;
  const sellKc = kucoin.bid - okx.ask;
  if (sellOkx >= sellKc && sellOkx > 0) return { bps: (sellOkx / ((okx.bid + kucoin.ask) / 2)) * 10_000, buy: "KuCoin", sell: "OKX", stale: false };
  if (sellKc > 0) return { bps: (sellKc / ((kucoin.bid + okx.ask) / 2)) * 10_000, buy: "OKX", sell: "KuCoin", stale: false };
  return { bps: 0, buy: "", sell: "", stale: false };
}

export const getSpreads = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as { symbols?: unknown }) : {};
    const symbols = Array.isArray(raw.symbols)
      ? [...new Set(raw.symbols.filter((item): item is string => typeof item === "string").map((item) => item.toUpperCase().replace(/[^A-Z0-9]/g, "")).filter(Boolean))].slice(0, 16)
      : [];
    return { symbols };
  })
  .handler(async ({ data }) => {
    const live = await books();
    return data.symbols.flatMap((symbol) => {
      const okx = live.okx.get(symbol);
      const kucoin = live.kucoin.get(symbol);
      if (!okx || !kucoin) return [];
      const cross = crossOf(okx, kucoin);
      return [{ symbol, okxBid: okx.bid, okxAsk: okx.ask, kucoinBid: kucoin.bid, kucoinAsk: kucoin.ask, ...cross }];
    });
  });
