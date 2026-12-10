import { createServerFn } from "@tanstack/react-start";

export type Market = "vn" | "world";
export type Desk = "cap" | "active" | "gainers" | "losers";

export type StockRow = {
  id: string;
  symbol: string;
  name: string;
  exchange: string;
  price: number;
  change: number;
  pe: number | null;
  eps: number | null;
  dividend: number | null;
  tvUrl: string;
  yahooUrl: string;
};

export type StockBoard = {
  indices: StockRow[];
  cap: StockRow[];
  active: StockRow[];
  gainers: StockRow[];
  losers: StockRow[];
};

export type StockHit = { id: string; symbol: string; name: string; exchange: string };

export type StockDetail = StockRow & {
  currency: string;
  open: number | null;
  high: number | null;
  low: number | null;
  volume: number | null;
  avgVolume: number | null;
  marketCap: number | null;
  week: number | null;
  month: number | null;
  year: number | null;
  high52: number | null;
  low52: number | null;
  beta: number | null;
  sector: string | null;
  signal: string | null;
};

const UA = "Mozilla/5.0";
const boardCache = new Map<Market, { at: number; board: StockBoard }>();

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function signalOf(value: number | null): string | null {
  if (value == null) return null;
  if (value >= 0.5) return "Mua mạnh";
  if (value >= 0.1) return "Mua";
  if (value > -0.1) return "Trung lập";
  if (value > -0.5) return "Bán";
  return "Bán mạnh";
}

function tvOf(id: string): string {
  return `https://www.tradingview.com/symbols/${id.replace(":", "-")}/`;
}

function yahooOf(symbol: string): string {
  return `https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}`;
}

const VN_LIST = [
  "name",
  "description",
  "exchange",
  "close",
  "change",
  "price_earnings_ttm",
  "earnings_per_share_basic_ttm",
  "dividends_yield_current",
] as const;

async function scan(body: unknown) {
  const res = await fetch("https://scanner.tradingview.com/vietnam/scan", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error("Không tải được bảng giá Việt Nam.");
  return (await res.json()) as { data?: { s: string; d: unknown[] }[] };
}

function vnRow(id: string, d: unknown[]): StockRow {
  const symbol = String(d[0] ?? id.split(":")[1] ?? id);
  return {
    id,
    symbol,
    name: String(d[1] ?? symbol),
    exchange: String(d[2] ?? id.split(":")[0] ?? ""),
    price: num(d[3]) ?? 0,
    change: num(d[4]) ?? 0,
    pe: num(d[5]),
    eps: num(d[6]),
    dividend: num(d[7]),
    tvUrl: tvOf(id),
    yahooUrl: yahooOf(`${symbol}.VN`),
  };
}

async function vnList(sortBy: string, sortOrder: "asc" | "desc"): Promise<StockRow[]> {
  const json = await scan({
    filter: [{ left: "type", operation: "in_range", right: ["stock", "dr"] }],
    columns: VN_LIST,
    sort: { sortBy, sortOrder },
    range: [0, 15],
  });
  return (json.data ?? []).map((row) => vnRow(row.s, row.d));
}

async function vnBoard(): Promise<StockBoard> {
  const [indices, cap, active, gainers, losers] = await Promise.all([
    scan({
      symbols: { tickers: ["HOSE:VNINDEX", "HOSE:VN30", "HNX:HNXINDEX", "HOSE:VNFIN"] },
      columns: ["name", "description", "exchange", "close", "change"],
    }).then((json) =>
      (json.data ?? []).map((row) => {
        const item = vnRow(row.s, [row.d[0], row.d[1], row.d[2], row.d[3], row.d[4]]);
        item.pe = null;
        item.eps = null;
        item.dividend = null;
        return item;
      }),
    ),
    vnList("market_cap_basic", "desc"),
    vnList("volume", "desc"),
    vnList("change", "desc"),
    vnList("change", "asc"),
  ]);
  return { indices, cap, active, gainers, losers };
}

type YahooQuote = {
  symbol?: string;
  shortName?: string;
  longName?: string;
  fullExchangeName?: string;
  exchange?: string;
  quoteType?: string;
  currency?: string;
  regularMarketPrice?: number;
  regularMarketChangePercent?: number;
  regularMarketOpen?: number;
  regularMarketDayHigh?: number;
  regularMarketDayLow?: number;
  regularMarketVolume?: number;
  averageDailyVolume3Month?: number;
  marketCap?: number;
  trailingPE?: number;
  epsTrailingTwelveMonths?: number;
  trailingAnnualDividendYield?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  fiftyTwoWeekChangePercent?: number;
  beta?: number;
  sector?: string;
};

function worldRow(quote: YahooQuote, tv = ""): StockRow | null {
  const symbol = quote.symbol;
  const price = num(quote.regularMarketPrice);
  if (!symbol || price == null) return null;
  return {
    id: symbol,
    symbol,
    name: quote.longName || quote.shortName || symbol,
    exchange: quote.fullExchangeName || quote.exchange || "",
    price,
    change: num(quote.regularMarketChangePercent) ?? 0,
    pe: num(quote.trailingPE),
    eps: num(quote.epsTrailingTwelveMonths),
    dividend: num(quote.trailingAnnualDividendYield) == null ? null : (quote.trailingAnnualDividendYield as number) * 100,
    tvUrl: tv || `https://www.tradingview.com/symbols/${encodeURIComponent(symbol)}/`,
    yahooUrl: yahooOf(symbol),
  };
}

async function yahooJson<T>(url: string, cookie?: string): Promise<T> {
  const res = await fetch(url, { headers: { accept: "application/json", "user-agent": UA, ...(cookie ? { cookie } : {}) } });
  if (!res.ok) throw new Error("Không tải được bảng giá thế giới.");
  return (await res.json()) as T;
}

async function screen(id: string, extra = ""): Promise<StockRow[]> {
  const json = await yahooJson<{ finance?: { result?: Array<{ quotes?: YahooQuote[] }> } }>(
    `https://query1.finance.yahoo.com/v1/finance/screener/predefined/saved?scrIds=${id}&count=12${extra}`,
  );
  return (json.finance?.result?.[0]?.quotes ?? []).flatMap((quote) => {
    const row = worldRow(quote);
    return row ? [row] : [];
  });
}

const WORLD_INDICES: { symbol: string; label: string; name: string; tv: string }[] = [
  { symbol: "^GSPC", label: "SPX", name: "S&P 500", tv: "TVC-SPX" },
  { symbol: "^DJI", label: "DJI", name: "Dow Jones", tv: "TVC-DJI" },
  { symbol: "^IXIC", label: "IXIC", name: "Nasdaq", tv: "TVC-IXIC" },
  { symbol: "^N225", label: "NI225", name: "Nikkei 225", tv: "TVC-NI225" },
  { symbol: "^FTSE", label: "FTSE", name: "FTSE 100", tv: "TVC-UKX" },
  { symbol: "^HSI", label: "HSI", name: "Hang Seng", tv: "TVC-HSI" },
];

async function worldIndices(): Promise<StockRow[]> {
  const rows = await Promise.all(
    WORLD_INDICES.map(async (item) => {
      const json = await yahooJson<{ chart?: { result?: Array<{ meta?: YahooQuote }> } }>(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(item.symbol)}?interval=1d&range=1d`,
      );
      const meta = json.chart?.result?.[0]?.meta;
      if (!meta) return null;
      const row = worldRow({ ...meta, symbol: item.symbol, shortName: item.name }, `https://www.tradingview.com/symbols/${item.tv}/`);
      if (row) row.symbol = item.label;
      return row;
    }),
  );
  return rows.flatMap((row) => (row ? [row] : []));
}

async function worldBoard(): Promise<StockBoard> {
  const [indices, cap, active, gainers, losers] = await Promise.all([
    worldIndices(),
    screen("most_actives", "&sortField=intradaymarketcap&sortType=DESC"),
    screen("most_actives"),
    screen("day_gainers"),
    screen("day_losers"),
  ]);
  return { indices, cap, active, gainers, losers };
}

let crumbJar: { cookie: string; crumb: string; at: number } | null = null;

async function yahooAuth() {
  if (crumbJar && Date.now() - crumbJar.at < 20 * 60_000) return crumbJar;
  const seed = await fetch("https://fc.yahoo.com", { headers: { "user-agent": UA } });
  const cookie = (seed.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
  const crumbRes = await fetch("https://query1.finance.yahoo.com/v1/test/getcrumb", { headers: { "user-agent": UA, cookie } });
  const crumb = (await crumbRes.text()).trim();
  if (!crumb || crumb.startsWith("<")) throw new Error("Không tải được mã thế giới.");
  crumbJar = { cookie, crumb, at: Date.now() };
  return crumbJar;
}

async function worldDetail(symbol: string): Promise<StockDetail | null> {
  const auth = await yahooAuth();
  const json = await yahooJson<{ quoteResponse?: { result?: YahooQuote[] } }>(
    `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(symbol)}&crumb=${encodeURIComponent(auth.crumb)}`,
    auth.cookie,
  );
  const quote = json.quoteResponse?.result?.[0];
  const row = quote ? worldRow(quote) : null;
  if (!quote || !row) return null;
  return {
    ...row,
    currency: quote.currency || "USD",
    open: num(quote.regularMarketOpen),
    high: num(quote.regularMarketDayHigh),
    low: num(quote.regularMarketDayLow),
    volume: num(quote.regularMarketVolume),
    avgVolume: num(quote.averageDailyVolume3Month),
    marketCap: num(quote.marketCap),
    week: null,
    month: null,
    year: num(quote.fiftyTwoWeekChangePercent),
    high52: num(quote.fiftyTwoWeekHigh),
    low52: num(quote.fiftyTwoWeekLow),
    beta: num(quote.beta),
    sector: quote.sector ?? null,
    signal: null,
  };
}

const VN_DETAIL = [
  "name",
  "description",
  "exchange",
  "close",
  "change",
  "open",
  "high",
  "low",
  "volume",
  "average_volume_10d_calc",
  "market_cap_basic",
  "price_earnings_ttm",
  "earnings_per_share_basic_ttm",
  "dividends_yield_current",
  "Perf.W",
  "Perf.1M",
  "Perf.Y",
  "price_52_week_high",
  "price_52_week_low",
  "beta_1_year",
  "sector",
  "Recommend.All",
  "currency",
];

async function vnDetail(id: string): Promise<StockDetail | null> {
  const json = await scan({ symbols: { tickers: [id] }, columns: VN_DETAIL });
  const row = json.data?.[0];
  if (!row) return null;
  const d = row.d;
  const base = vnRow(row.s, [d[0], d[1], d[2], d[3], d[4], d[11], d[12], d[13]]);
  return {
    ...base,
    currency: String(d[22] ?? "VND"),
    open: num(d[5]),
    high: num(d[6]),
    low: num(d[7]),
    volume: num(d[8]),
    avgVolume: num(d[9]),
    marketCap: num(d[10]),
    week: num(d[14]),
    month: num(d[15]),
    year: num(d[16]),
    high52: num(d[17]),
    low52: num(d[18]),
    beta: num(d[19]),
    sector: typeof d[20] === "string" ? d[20] : null,
    signal: signalOf(num(d[21])),
  };
}

function marketOf(value: unknown): Market {
  return value === "world" ? "world" : "vn";
}

export const getStockBoard = createServerFn({ method: "GET" })
  .validator((input: unknown) => marketOf(input && typeof input === "object" ? (input as { market?: string }).market : "vn"))
  .handler(async ({ data }) => {
    const hit = boardCache.get(data);
    if (hit && Date.now() - hit.at < 60_000) return hit.board;
    const board = data === "vn" ? await vnBoard() : await worldBoard();
    boardCache.set(data, { at: Date.now(), board });
    return board;
  });

export const searchStocks = createServerFn({ method: "GET" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as { market?: string; query?: unknown }) : {};
    const query = typeof raw.query === "string" ? raw.query.trim().slice(0, 32) : "";
    return { market: marketOf(raw.market), query };
  })
  .handler(async ({ data }) => {
    if (!data.query) return [] as StockHit[];
    if (data.market === "vn") {
      const json = await scan({
        filter: [{ left: "name", operation: "match", right: data.query.toUpperCase() }],
        columns: ["name", "description", "exchange"],
        sort: { sortBy: "market_cap_basic", sortOrder: "desc" },
        range: [0, 8],
      });
      return (json.data ?? []).map((row) => ({
        id: row.s,
        symbol: String(row.d[0] ?? ""),
        name: String(row.d[1] ?? ""),
        exchange: String(row.d[2] ?? ""),
      }));
    }
    const json = await yahooJson<{ quotes?: Array<YahooQuote & { shortname?: string; exchDisp?: string }> }>(
      `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(data.query)}&quotesCount=8&newsCount=0`,
    );
    return (json.quotes ?? [])
      .filter((quote) => quote.quoteType === "EQUITY" || quote.quoteType === "INDEX" || quote.quoteType === "ETF")
      .slice(0, 8)
      .flatMap((quote) => {
        if (!quote.symbol) return [];
        return [{ id: quote.symbol, symbol: quote.symbol, name: quote.longName || quote.shortname || quote.shortName || quote.symbol, exchange: quote.exchDisp || quote.exchange || "" }];
      });
  });

export const getStockDetail = createServerFn({ method: "GET" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as { market?: string; id?: unknown }) : {};
    const id = typeof raw.id === "string" ? raw.id.trim().slice(0, 40) : "";
    return { market: marketOf(raw.market), id };
  })
  .handler(async ({ data }) => {
    if (!data.id) return null;
    if (data.market === "vn") {
      if (!/^[A-Z0-9]+:[A-Z0-9.]+$/.test(data.id)) return null;
      return vnDetail(data.id);
    }
    if (!/^[A-Z0-9.^=-]{1,16}$/.test(data.id)) return null;
    return worldDetail(data.id);
  });
