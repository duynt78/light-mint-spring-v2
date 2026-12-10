import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { StockChart } from "@/components/market-chart";
import { pct, tone } from "@/lib/format";
import {
  getStockBoard,
  getStockDetail,
  searchStocks,
  type Desk,
  type Market,
  type StockBoard,
  type StockDetail,
  type StockHit,
  type StockRow,
} from "@/lib/stocks-api";

export const Route = createFileRoute("/stocks")({ component: StocksPage });

const DESKS: { id: Desk; label: string }[] = [
  { id: "cap", label: "Vốn hóa" },
  { id: "active", label: "Thanh khoản" },
  { id: "gainers", label: "Tăng" },
  { id: "losers", label: "Giảm" },
];

function priceText(value: number): string {
  return value.toLocaleString("vi-VN", { maximumFractionDigits: value >= 100 ? 2 : 4 });
}

function compact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1e12) return `${(value / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${(value / 1e3).toFixed(2)}K`;
  return value.toLocaleString("vi-VN");
}

function StocksPage() {
  const [market, setMarket] = useState<Market>("vn");
  const [desk, setDesk] = useState<Desk>("cap");
  const [board, setBoard] = useState<StockBoard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<StockHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    let stop = false;
    setLoading(true);
    setError("");
    setBoard(null);
    getStockBoard({ data: { market } })
      .then((next) => {
        if (!stop) setBoard(next);
      })
      .catch(() => {
        if (!stop) setError("Không tải được bảng giá. Mở trang gốc trực tiếp.");
      })
      .finally(() => {
        if (!stop) setLoading(false);
      });
    return () => {
      stop = true;
    };
  }, [market]);

  const rows = board?.[desk] ?? [];
  const source =
    market === "vn"
      ? { href: "https://vn.tradingview.com/markets/", note: "vn.tradingview.com/markets" }
      : { href: "https://finance.yahoo.com/", note: "finance.yahoo.com" };

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-subtle uppercase">Thị trường</p>
          <h1 className="text-3xl leading-tight font-medium tracking-tight">Chứng khoán</h1>
          <p className="mt-1 max-w-xl text-sm text-muted">
            {market === "vn" ? "Chỉ số và cổ phiếu Việt Nam từ TradingView." : "Chỉ số và cổ phiếu thế giới từ Yahoo Finance."} Giá để theo dõi, không phải lệnh và không phải lời khuyên.
          </p>
        </div>
        <div className="flex gap-2">
          <a href="https://vn.tradingview.com/markets/" target="_blank" rel="noreferrer" className="inline-flex h-11 items-center rounded-sm border border-border px-3 text-sm hover:bg-surface-2">
            TradingView
          </a>
          <a href="https://finance.yahoo.com/" target="_blank" rel="noreferrer" className="inline-flex h-11 items-center rounded-sm border border-border px-3 text-sm hover:bg-surface-2">
            Yahoo
          </a>
        </div>
      </div>
      <div className="mb-4 flex gap-1 overflow-x-auto">
        {(
          [
            ["vn", "Chứng khoán Việt Nam"],
            ["world", "Chứng khoán thế giới"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={market === id ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm" : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted"}
            onClick={() => {
              setMarket(id);
              setDesk("cap");
              setPicked(null);
              setHits(null);
              setQuery("");
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <form
        className="mb-4"
        onSubmit={(event) => {
          event.preventDefault();
          const next = query.trim();
          if (!next) {
            setHits(null);
            return;
          }
          setSearching(true);
          searchStocks({ data: { market, query: next } })
            .then(setHits)
            .catch(() => setHits([]))
            .finally(() => setSearching(false));
        }}
      >
        <div className="flex gap-2">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={market === "vn" ? "Chọn mã Việt Nam, ví dụ VCB" : "Chọn mã thế giới, ví dụ AAPL"}
            aria-label="Chọn mã"
            className="h-11 min-w-0 flex-1 rounded-sm border border-border bg-surface px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button type="submit" className="h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg">
            Xem
          </button>
        </div>
        {searching ? <p className="mt-2 text-xs text-subtle">Đang tìm mã…</p> : null}
        {hits ? (
          <div className="mt-2 overflow-hidden rounded-xl border border-border">
            {hits.length === 0 ? <p className="px-3 py-3 text-sm text-muted">Không thấy mã.</p> : null}
            {hits.map((hit) => (
              <button
                key={hit.id}
                type="button"
                className="flex h-11 w-full items-center justify-between gap-3 border-b border-border px-3 text-left last:border-0 hover:bg-surface-2"
                onClick={() => setPicked(hit.id)}
              >
                <span className="font-medium">{hit.symbol}</span>
                <span className="truncate text-xs text-subtle">
                  {hit.exchange} · {hit.name}
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </form>
      {loading ? <div className="h-28 animate-pulse rounded-xl bg-surface-2" /> : null}
      {error ? <p className="text-sm text-muted">{error}</p> : null}
      {board ? (
        <>
          <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
            {board.indices.map((row) => (
              <button key={row.id} type="button" className="min-w-36 shrink-0 rounded-xl border border-border bg-surface px-3 py-3 text-left" onClick={() => setPicked(row.id)}>
                <div className="text-xs text-subtle">{row.symbol}</div>
                <div className="mt-1 font-mono text-sm tabular-nums">{priceText(row.price)}</div>
                <div className={tone(row.change) === "down" ? "font-mono text-xs tabular-nums text-down" : "font-mono text-xs tabular-nums text-up"}>{pct(row.change)}</div>
              </button>
            ))}
          </div>
          <div className="mb-3 flex gap-1 overflow-x-auto">
            {DESKS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={desk === item.id ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm" : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted"}
                onClick={() => setDesk(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="overflow-hidden rounded-xl border border-border">
            {rows.length === 0 ? <p className="px-3 py-4 text-sm text-muted">Chưa có mã.</p> : null}
            {rows.map((row) => (
              <Row key={row.id} quote={row} onPick={setPicked} />
            ))}
          </div>
          <p className="mt-3 text-xs text-subtle">
            Nguồn{" "}
            <a href={source.href} target="_blank" rel="noreferrer" className="underline">
              {source.note}
            </a>
            . Bấm một mã để xem thông tin.
          </p>
        </>
      ) : null}
      <Detail market={market} id={picked} onClose={() => setPicked(null)} />
    </div>
  );
}

function Row({ quote, onPick }: { quote: StockRow; onPick: (id: string) => void }) {
  const up = quote.change >= 0;
  return (
    <div className="border-b border-border px-3 py-3 last:border-0">
      <button type="button" className="flex w-full items-center gap-3 text-left" onClick={() => onPick(quote.id)}>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium">{quote.symbol}</div>
          <div className="truncate text-xs text-subtle">
            {quote.exchange}
            {quote.name && quote.name !== quote.symbol ? ` · ${quote.name}` : ""}
          </div>
        </div>
        <div className="text-right">
          <div className="font-mono text-sm tabular-nums">{priceText(quote.price)}</div>
          <div className={up ? "font-mono text-xs tabular-nums text-up" : "font-mono text-xs tabular-nums text-down"}>{pct(quote.change)}</div>
        </div>
      </button>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-subtle">
          P/E {quote.pe == null ? "—" : quote.pe.toLocaleString("vi-VN", { maximumFractionDigits: 2 })} · EPS {quote.eps == null ? "—" : priceText(quote.eps)} · Cổ tức {quote.dividend == null ? "—" : pct(quote.dividend)}
        </p>
        <Links tvUrl={quote.tvUrl} yahooUrl={quote.yahooUrl} />
      </div>
    </div>
  );
}

function yahooTicker(url: string): string {
  const match = url.match(/quote\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

function Links({ tvUrl, yahooUrl }: { tvUrl: string; yahooUrl: string }) {
  return (
    <div className="flex gap-2">
      <a href={tvUrl} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center rounded-sm border border-border px-2 text-xs hover:bg-surface-2">
        TradingView
      </a>
      <a href={yahooUrl} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center rounded-sm border border-border px-2 text-xs hover:bg-surface-2">
        Yahoo
      </a>
    </div>
  );
}

function Detail({ market, id, onClose }: { market: Market; id: string | null; onClose: () => void }) {
  const [row, setRow] = useState<StockDetail | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  useEffect(() => {
    if (!id) return;
    let stop = false;
    setState("loading");
    setRow(null);
    getStockDetail({ data: { market, id } })
      .then((next) => {
        if (stop) return;
        if (!next) setState("error");
        else {
          setRow(next);
          setState("idle");
        }
      })
      .catch(() => {
        if (!stop) setState("error");
      });
    return () => {
      stop = true;
    };
  }, [id, market]);

  if (!id) return null;
  const facts = row
    ? [
        ["Sàn", row.exchange],
        ["Tiền tệ", row.currency],
        row.open == null ? null : ["Giá mở", priceText(row.open)],
        row.high == null ? null : ["Cao nhất", priceText(row.high)],
        row.low == null ? null : ["Thấp nhất", priceText(row.low)],
        row.volume == null ? null : ["Khối lượng", compact(row.volume)],
        row.avgVolume == null ? null : ["KL trung bình", compact(row.avgVolume)],
        row.marketCap == null ? null : ["Vốn hóa", compact(row.marketCap)],
        ["P/E", row.pe == null ? "—" : row.pe.toLocaleString("vi-VN", { maximumFractionDigits: 2 })],
        ["EPS", row.eps == null ? "—" : priceText(row.eps)],
        ["Cổ tức", row.dividend == null ? "—" : pct(row.dividend)],
        row.week == null ? null : ["1 tuần", pct(row.week)],
        row.month == null ? null : ["1 tháng", pct(row.month)],
        row.year == null ? null : ["1 năm", pct(row.year)],
        row.high52 == null ? null : ["Cao 52 tuần", priceText(row.high52)],
        row.low52 == null ? null : ["Thấp 52 tuần", priceText(row.low52)],
        row.beta == null ? null : ["Beta", row.beta.toLocaleString("vi-VN", { maximumFractionDigits: 2 })],
        row.sector ? ["Ngành", row.sector] : null,
        row.signal ? ["Tín hiệu kỹ thuật", row.signal] : null,
      ].filter((item): item is [string, string] => item != null)
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="max-h-[90dvh] w-full max-w-5xl overflow-y-auto rounded-xl border border-border bg-bg p-4" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-medium">{row ? `${row.symbol} · ${row.name}` : "Thông tin mã"}</h2>
          <button type="button" className="h-11 rounded-sm px-3 text-sm text-muted" onClick={onClose}>
            Đóng
          </button>
        </div>
        {state === "loading" ? <p className="mt-3 text-sm text-muted">Đang tải thông tin…</p> : null}
        {state === "error" ? <p className="mt-3 text-sm text-muted">Không tải được mã này.</p> : null}
        {row ? (
          <div className="mt-3">
            <div className="flex items-end justify-between gap-3">
              <div className="font-mono text-2xl tabular-nums">{priceText(row.price)}</div>
              <div className={row.change >= 0 ? "font-mono text-sm tabular-nums text-up" : "font-mono text-sm tabular-nums text-down"}>{pct(row.change)}</div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-x-4">
              {facts.map(([label, value]) => (
                <div key={label} className="border-b border-border py-2">
                  <div className="text-xs text-subtle">{label}</div>
                  <div className="text-sm">{value}</div>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <StockChart symbol={yahooTicker(row.yahooUrl)} title={`${row.symbol} · ${row.exchange || "sàn"}`} venue="Yahoo Finance, không trộn nguồn khác" />
            </div>
            <div className="mt-4">
              <Links tvUrl={row.tvUrl} yahooUrl={row.yahooUrl} />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
