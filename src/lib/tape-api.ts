import { createServerFn } from "@tanstack/react-start";

export type TapeKind = "stock" | "commodity";

export type TapeQuote = {
  id: string;
  label: string;
  price: number;
  change: number;
  kind: TapeKind;
};

const INDICES = [
  { id: "^GSPC", label: "S&P 500" },
  { id: "^DJI", label: "Dow" },
  { id: "^IXIC", label: "Nasdaq" },
  { id: "^N225", label: "Nikkei" },
  { id: "^HSI", label: "Hằng Sinh" },
  { id: "^FTSE", label: "FTSE" },
];

const COMMODITIES = [
  { id: "GC=F", label: "Vàng" },
  { id: "SI=F", label: "Bạc" },
  { id: "CL=F", label: "Dầu WTI" },
  { id: "BZ=F", label: "Dầu Brent" },
  { id: "NG=F", label: "Khí đốt" },
  { id: "HG=F", label: "Đồng" },
];

let cache: { at: number; rows: TapeQuote[] } | null = null;

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

async function yahoo(id: string, label: string, kind: TapeKind): Promise<TapeQuote | null> {
  try {
    const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(id)}?interval=1d&range=1d`, {
      headers: { accept: "application/json", "user-agent": "Mozilla/5.0" },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      chart?: { result?: Array<{ meta?: { regularMarketPrice?: number; regularMarketChangePercent?: number } }> };
    };
    const meta = json.chart?.result?.[0]?.meta;
    const price = meta?.regularMarketPrice;
    if (typeof price !== "number") return null;
    return { id, label, price, change: meta?.regularMarketChangePercent ?? 0, kind };
  } catch {
    return null;
  }
}

async function scan(market: string, body: unknown): Promise<{ s: string; d: unknown[] }[]> {
  const res = await fetch(`https://scanner.tradingview.com/${market}/scan`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) return [];
  const json = (await res.json()) as { data?: { s: string; d: unknown[] }[] };
  return json.data ?? [];
}

function listed(rows: { s: string; d: unknown[] }[], labels?: Record<string, string>): TapeQuote[] {
  return rows.flatMap((row) => {
    const price = num(row.d[1]);
    if (price == null || price <= 0) return [];
    const symbol = String(row.d[0] ?? row.s.split(":")[1] ?? row.s);
    return [{ id: row.s, label: labels?.[row.s] ?? symbol, price, change: num(row.d[2]) ?? 0, kind: "stock" as const }];
  });
}

async function quiet<T>(work: Promise<T>, fallback: T): Promise<T> {
  try {
    return await work;
  } catch {
    return fallback;
  }
}

export const getTape = createServerFn({ method: "GET" }).handler(async () => {
  if (cache && Date.now() - cache.at < 15_000) return cache.rows;
  const [vnIndex, vnStocks, worldStocks, indices, goods] = await Promise.all([
    quiet(
      scan("vietnam", {
        symbols: { tickers: ["HOSE:VNINDEX", "HOSE:VN30", "HNX:HNXINDEX"] },
        columns: ["name", "close", "change"],
      }),
      [],
    ),
    quiet(
      scan("vietnam", {
        filter: [{ left: "type", operation: "in_range", right: ["stock", "dr"] }],
        columns: ["name", "close", "change"],
        sort: { sortBy: "market_cap_basic", sortOrder: "desc" },
        range: [0, 160],
      }),
      [],
    ),
    quiet(
      scan("america", {
        filter: [
          { left: "type", operation: "in_range", right: ["stock"] },
          { left: "market_cap_basic", operation: "nempty" },
        ],
        columns: ["name", "close", "change"],
        sort: { sortBy: "market_cap_basic", sortOrder: "desc" },
        range: [0, 80],
      }),
      [],
    ),
    Promise.all(INDICES.map((item) => quiet(yahoo(item.id, item.label, "stock"), null))),
    Promise.all(COMMODITIES.map((item) => quiet(yahoo(item.id, item.label, "commodity"), null))),
  ]);
  const rows = [
    ...listed(vnIndex, { "HOSE:VNINDEX": "VN-Index", "HOSE:VN30": "VN30", "HNX:HNXINDEX": "HNX" }),
    ...listed(vnStocks),
    ...indices.flatMap((row) => (row ? [row] : [])),
    ...listed(worldStocks),
    ...goods.flatMap((row) => (row ? [row] : [])),
  ];
  if (rows.length > 0) cache = { at: Date.now(), rows };
  else if (cache) return cache.rows;
  return rows;
});
