import { useEffect, useMemo, useRef, useState } from "react";
import { pct } from "@/lib/format";
import { getTape, type TapeQuote } from "@/lib/tape-api";
import type { Quote } from "@/lib/market-api";

const COLORS = ["#e11d48", "#2563eb", "#d97706", "#059669", "#7c3aed", "#db2777", "#0891b2", "#c2410c", "#4f46e5", "#0f766e", "#be123c", "#0369a1"];
const SPEED = 110;

type Item = { id: string; label: string; price: number; change: number };

function priceText(price: number): string {
  if (price >= 1000) return price.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (price >= 1) return price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return price.toLocaleString("en-US", { maximumFractionDigits: 4 });
}

function cryptoItems(quotes: Quote[]): Item[] {
  return [...quotes]
    .filter((quote) => quote.price > 0)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 40)
    .map((quote) => ({ id: quote.symbol, label: quote.symbol, price: quote.price, change: quote.change24h }));
}

export function Tape({ quotes }: { quotes: Quote[] }) {
  const [tape, setTape] = useState<TapeQuote[]>([]);
  const [seconds, setSeconds] = useState(80);
  const trackRef = useRef<HTMLDivElement>(null);
  const items = useMemo(() => [...tape, ...cryptoItems(quotes)], [tape, quotes]);
  const signature = items.map((item) => item.id).join("|");

  useEffect(() => {
    let stop = false;
    const load = () => {
      getTape()
        .then((rows) => {
          if (!stop) setTape(rows);
        })
        .catch(() => undefined);
    };
    load();
    const timer = window.setInterval(load, 15_000);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const node = trackRef.current;
    if (!node) return;
    const half = node.scrollWidth / 2;
    if (half > 0) setSeconds(Math.max(12, half / SPEED));
  }, [signature]);

  const loop = items.length > 0 ? [...items, ...items] : [];

  return (
    <div className="tape overflow-hidden border-b border-border bg-bg" aria-label="Bảng giá chạy liên tục">
      {loop.length === 0 ? (
        <p className="px-3 py-2 text-xs text-subtle">Đang lấy giá thị trường…</p>
      ) : (
        <div ref={trackRef} className="tape-track py-2" style={{ animationDuration: `${seconds}s` }}>
          {loop.map((item, index) => {
            const color = COLORS[index % COLORS.length] ?? COLORS[0];
            return (
              <span key={`${item.id}-${index}`} className="inline-flex items-center gap-2 px-4 font-mono text-sm font-semibold whitespace-nowrap" style={{ color }}>
                <span>{item.label}</span>
                <span className="tabular-nums">{priceText(item.price)}</span>
                <span className="tabular-nums">{pct(item.change)}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
