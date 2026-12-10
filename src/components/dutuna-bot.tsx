import { useEffect, useRef, useState } from "react";
import { ASK_SPREAD, BID_SPREAD, crossHedge, MAX_BASE_USD, midOf, MIN_PROFIT, ORDER_USD, quoteAround, START_USD, takeMake, type Book, type DutunaFill, type Resting } from "@/lib/dutuna";
import { usd } from "@/lib/format";
import { getSpreads } from "@/lib/spread-api";
import { useQuotes } from "@/lib/quotes";

type Mode = "make" | "cross";

export function DutunaBot() {
  const quotes = useQuotes((s) => s.quotes);
  const [mode, setMode] = useState<Mode>("make");
  const [symbol, setSymbol] = useState("");
  const [query, setQuery] = useState("");
  const [cash, setCash] = useState(START_USD);
  const [qty, setQty] = useState(0);
  const [resting, setResting] = useState<Resting | null>(null);
  const [fills, setFills] = useState<DutunaFill[]>([]);
  const [book, setBook] = useState<{ okx: Book; kucoin: Book } | null>(null);
  const [note, setNote] = useState("Chọn một đồng trong danh sách.");
  const paper = useRef({ cash: START_USD, qty: 0, resting: null as Resting | null, lastHedge: 0 });

  useEffect(() => {
    paper.current = { cash: START_USD, qty: 0, resting: null, lastHedge: 0 };
    setCash(START_USD);
    setQty(0);
    setResting(null);
    setFills([]);
    setBook(null);
  }, [symbol, mode]);

  useEffect(() => {
    if (!symbol) return;
    let stop = false;
    async function tick() {
      try {
        const rows = await getSpreads({ data: { symbols: [symbol] } });
        const row = rows.find((item) => item.symbol === symbol && !item.stale);
        if (stop) return;
        if (!row) {
          setNote(`${symbol} không có giá OKX và KuCoin cùng lúc. Bỏ qua, không bịa giá.`);
          setBook(null);
          return;
        }
        const okx = { bid: row.okxBid, ask: row.okxAsk };
        const kucoin = { bid: row.kucoinBid, ask: row.kucoinAsk };
        setBook({ okx, kucoin });
        const held = paper.current;
        if (mode === "make") {
          const next = takeMake({ cash: held.cash, qty: held.qty, resting: held.resting, book: okx, symbol });
          paper.current = { cash: next.cash, qty: next.qty, resting: next.resting, lastHedge: held.lastHedge };
          setCash(next.cash);
          setQty(next.qty);
          setResting(next.resting);
          if (next.fill) setFills((items) => [next.fill as DutunaFill, ...items].slice(0, 12));
          setNote(next.fill ? next.fill.text : "Lệnh mua và bán đang nằm chờ quanh giá giữa.");
        } else {
          const ready = Date.now() - held.lastHedge >= 30_000;
          const next = crossHedge({ cash: held.cash, okx, kucoin, symbol });
          if (next.fill && ready) {
            paper.current = { ...held, cash: next.cash, lastHedge: Date.now() };
            setCash(next.cash);
            setFills((items) => [next.fill as DutunaFill, ...items].slice(0, 12));
            setNote(next.fill.text);
          } else {
            setNote(`Khoảng hở ${(next.gap * 10_000).toFixed(1)} bps, cần trên ${((MIN_PROFIT + 0.002) * 10_000).toFixed(0)} bps.`);
          }
        }
      } catch (error) {
        if (!stop) setNote(error instanceof Error ? error.message : "Không đọc được hai sàn.");
      }
    }
    void tick();
    const id = window.setInterval(() => void tick(), 2000);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, [symbol, mode]);

  const needle = query.trim().toLowerCase();
  const choices = quotes.filter((row) => row.price > 0 && (!needle || row.symbol.toLowerCase().includes(needle))).slice(0, 12);
  const mid = book ? midOf(book.okx) : 0;
  const baseUsd = qty * mid;
  const shown = resting ?? (mid > 0 ? { symbol, ...quoteAround(mid, baseUsd) } : null);

  return (
    <section className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs text-subtle">DUTUNA · GIẤY · THEO HUMMINGBOT</p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight">Market making và cross-exchange</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Hummingbot thật dùng API key. Gateway thật ký lệnh Uniswap, Jupiter, Raydium hoặc Orca bằng private key trên máy người chạy. Dutuna không nhận khóa, không ký và không gửi lệnh. Vốn {usd(START_USD)}. Giá bid/ask lấy từ OKX và KuCoin.
      </p>
      <div className="mt-4 flex gap-1" role="tablist" aria-label="Chiến lược Dutuna">
        <button type="button" className={mode === "make" ? "h-11 rounded-sm bg-surface-2 px-3 text-sm" : "h-11 rounded-sm px-3 text-sm text-muted"} onClick={() => setMode("make")}>
          Market making
        </button>
        <button type="button" className={mode === "cross" ? "h-11 rounded-sm bg-surface-2 px-3 text-sm" : "h-11 rounded-sm px-3 text-sm text-muted"} onClick={() => setMode("cross")}>
          Cross-exchange
        </button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <Stat label="USD giấy" value={usd(cash)} />
        <Stat label="Hàng đang giữ" value={usd(baseUsd)} />
        <Stat label="Bid giấy" value={shown ? shown.bid.toPrecision(6) : "—"} />
        <Stat label="Ask giấy" value={shown ? shown.ask.toPrecision(6) : "—"} />
      </div>
      <p className="mt-3 text-sm text-muted">{note}</p>
      <p className="mt-1 text-xs text-subtle">
        Lệnh {usd(ORDER_USD)}. Chênh market making {(BID_SPREAD * 100).toFixed(2)}% / {(ASK_SPREAD * 100).toFixed(2)}%. Trần hàng {usd(MAX_BASE_USD)}. Cross-exchange cần lãi tối thiểu {(MIN_PROFIT * 100).toFixed(2)}% sau phí hai chân.
      </p>
      <div className="mt-4 rounded-xl border border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-medium">{symbol ? `Đang chọn ${symbol}` : "Chọn một đồng"}</h3>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="BTC, ETH, SOL…" className="h-10 w-40 rounded-lg border border-border px-3 text-sm outline-none" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {choices.map((row) => (
            <button key={row.symbol} type="button" className={row.symbol === symbol ? "h-10 rounded-full bg-fg px-3 text-sm text-bg" : "h-10 rounded-full bg-surface-2 px-3 text-sm"} onClick={() => setSymbol(row.symbol)}>
              {row.symbol}
            </button>
          ))}
        </div>
      </div>
      <ul className="mt-4 space-y-1 font-mono text-xs">
        {fills.length === 0 ? <li className="text-muted">Chưa có lệnh khớp.</li> : null}
        {fills.map((fill) => (
          <li key={fill.id} className={fill.pnl >= 0 ? "text-up" : "text-down"}>
            {fill.text} {fill.pnl >= 0 ? "+" : ""}
            {usd(fill.pnl)}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border px-4 py-3">
      <div className="text-[11px] text-muted">{label}</div>
      <div className="mt-1 font-mono text-lg">{value}</div>
    </div>
  );
}
