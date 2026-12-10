import { createServerFn } from "@tanstack/react-start";

export type Quote = {
  symbol: string;
  name: string;
  rank: number;
  price: number;
  change24h: number;
  marketCap: number;
  volume: number;
};

export type Candle = {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
};

const BARS = ["1m", "5m", "15m", "30m", "1H", "4H", "1D", "1W", "1M"] as const;
export type Bar = (typeof BARS)[number];

let cache: { at: number; quotes: Quote[] } | null = null;

type LoreRow = {
  symbol?: string;
  name?: string;
  rank?: number;
  price_usd?: string;
  percent_change_24h?: string;
  market_cap_usd?: string;
  volume24?: number;
};

async function loadPage(start: number): Promise<Quote[]> {
  const res = await fetch(`https://api.coinlore.net/api/tickers/?start=${start}&limit=100`, {
    headers: { accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Bảng giá trả về ${res.status}`);
  const json = (await res.json()) as { data?: LoreRow[] };
  const rows = json.data ?? [];
  return rows.flatMap((row) => {
    const symbol = (row.symbol ?? "").toUpperCase();
    if (!/^[A-Z0-9]{1,12}$/.test(symbol)) return [];
    const price = Number(row.price_usd);
    if (!(price > 0)) return [];
    return [
      {
        symbol,
        name: row.name || symbol,
        rank: Number(row.rank) || 0,
        price,
        change24h: Number(row.percent_change_24h) || 0,
        marketCap: Number(row.market_cap_usd) || 0,
        volume: Number(row.volume24) || 0,
      },
    ];
  });
}

export const getMarkets = createServerFn({ method: "GET" }).handler(async () => {
  if (cache && Date.now() - cache.at < 60_000) return cache.quotes;
  const settled = await Promise.allSettled([0, 100, 200, 300, 400].map((start) => loadPage(start)));
  const seen = new Set<string>();
  const quotes: Quote[] = [];
  for (const row of settled
    .flatMap((item) => (item.status === "fulfilled" ? item.value : []))
    .sort((a, b) => a.rank - b.rank)) {
    if (seen.has(row.symbol)) continue;
    seen.add(row.symbol);
    quotes.push(row);
  }
  if (quotes.length === 0) {
    if (cache) return cache.quotes;
    throw new Error("Không lấy được bảng giá. Bấm Thử lại.");
  }
  cache = { at: Date.now(), quotes };
  return quotes;
});

export const getCandles = createServerFn({ method: "GET" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as { symbol?: unknown; bar?: unknown }) : {};
    const symbol = typeof raw.symbol === "string" ? raw.symbol.toUpperCase() : "";
    if (!/^[A-Z0-9]{1,12}$/.test(symbol)) throw new Error("Mã không hợp lệ.");
    const bar = BARS.includes(raw.bar as Bar) ? (raw.bar as Bar) : "15m";
    return { symbol, bar };
  })
  .handler(async ({ data }) => {
    const key = `${data.symbol}:${data.bar}`;
    const hit = candleCache.get(key);
    if (hit && Date.now() - hit.at < 20_000) return hit.rows;
    const url = `https://www.okx.com/api/v5/market/candles?instId=${data.symbol}-USDT&bar=${data.bar}&limit=200`;
    let res: Response;
    try {
      res = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(12_000) });
    } catch {
      throw new Error("Mất kết nối tới OKX.");
    }
    if (!res.ok) throw new Error(`OKX trả về ${res.status}.`);
    const json = (await res.json()) as { code?: string; data?: string[][] };
    if (json.code !== "0" || !Array.isArray(json.data)) return [] as Candle[];
    const rows: Candle[] = json.data
      .map((row) => ({
        t: Number(row[0]),
        o: Number(row[1]),
        h: Number(row[2]),
        l: Number(row[3]),
        c: Number(row[4]),
        v: Number(row[7] ?? row[5] ?? 0) || 0,
      }))
      .filter((c) => c.c > 0 && c.h >= c.l)
      .reverse();
    candleCache.set(key, { at: Date.now(), rows });
    return rows;
  });

const YAHOO_BAR: Record<Bar, { interval: string; range: string }> = {
  "1m": { interval: "1m", range: "1d" },
  "5m": { interval: "5m", range: "5d" },
  "15m": { interval: "15m", range: "5d" },
  "30m": { interval: "30m", range: "1mo" },
  "1H": { interval: "60m", range: "1mo" },
  "4H": { interval: "60m", range: "3mo" },
  "1D": { interval: "1d", range: "1y" },
  "1W": { interval: "1wk", range: "5y" },
  "1M": { interval: "1mo", range: "10y" },
};

export const getStockCandles = createServerFn({ method: "GET" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as { symbol?: unknown; bar?: unknown }) : {};
    const symbol = typeof raw.symbol === "string" ? raw.symbol.trim() : "";
    if (!/^[A-Z0-9^=.\-]{1,24}$/i.test(symbol)) throw new Error("Mã chứng khoán không hợp lệ.");
    const bar = BARS.includes(raw.bar as Bar) ? (raw.bar as Bar) : "1D";
    return { symbol, bar };
  })
  .handler(async ({ data }) => {
    const key = `yh:${data.symbol}:${data.bar}`;
    const hit = candleCache.get(key);
    if (hit && Date.now() - hit.at < 20_000) return hit.rows;
    const spec = YAHOO_BAR[data.bar];
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(data.symbol)}?interval=${spec.interval}&range=${spec.range}`;
    let res: Response;
    try {
      res = await fetch(url, { headers: { accept: "application/json", "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(12_000) });
    } catch {
      throw new Error("Mất kết nối tới Yahoo Finance.");
    }
    if (!res.ok) throw new Error(`Yahoo Finance trả về ${res.status}.`);
    const json = (await res.json()) as {
      chart?: { result?: { timestamp?: number[]; indicators?: { quote?: { open?: (number | null)[]; high?: (number | null)[]; low?: (number | null)[]; close?: (number | null)[]; volume?: (number | null)[] }[] } }[] };
    };
    const result = json.chart?.result?.[0];
    const times = result?.timestamp ?? [];
    const quote = result?.indicators?.quote?.[0];
    const rows: Candle[] = [];
    for (let i = 0; i < times.length; i++) {
      const c = quote?.close?.[i];
      const o = quote?.open?.[i] ?? c;
      const h = quote?.high?.[i] ?? c;
      const l = quote?.low?.[i] ?? c;
      if (c == null || !(c > 0) || o == null || h == null || l == null) continue;
      rows.push({ t: times[i] * 1000, o, h, l, c, v: quote?.volume?.[i] ?? 0 });
    }
    const packed = data.bar === "4H" ? packCandles(rows, 4 * 60 * 60 * 1000) : rows;
    candleCache.set(key, { at: Date.now(), rows: packed });
    return packed;
  });

function packCandles(rows: Candle[], size: number): Candle[] {
  const groups = new Map<number, Candle>();
  for (const row of rows) {
    const t = Math.floor(row.t / size) * size;
    const prev = groups.get(t);
    if (!prev) groups.set(t, { ...row, t });
    else {
      prev.h = Math.max(prev.h, row.h);
      prev.l = Math.min(prev.l, row.l);
      prev.c = row.c;
      prev.v += row.v;
    }
  }
  return [...groups.values()].sort((a, b) => a.t - b.t);
}

const candleCache = new Map<string, { at: number; rows: Candle[] }>();
