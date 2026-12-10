import { useEffect, useState } from "react";
import { AdvancedChart } from "@/components/advanced-chart";
import { analyze } from "@/lib/chart-math";
import { useDesk } from "@/lib/desk";
import { getCandles, getStockCandles, type Bar, type Candle } from "@/lib/market-api";
import { useQuotes } from "@/lib/quotes";

export function CryptoChart({ symbol, paper = false }: { symbol: string; paper?: boolean }) {
  const [bar, setBar] = useState<Bar>("15m");
  const [candles, setCandles] = useState<Candle[]>([]);
  const [compare, setCompare] = useState<Candle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [reload, setReload] = useState(0);
  const quote = useQuotes((s) => s.quotes.find((row) => row.symbol === symbol));
  const cash = useDesk((s) => s.cash);
  const buy = useDesk((s) => s.buy);
  const sell = useDesk((s) => s.sell);

  useEffect(() => {
    let stop = false;
    setLoading(true);
    setError("");
    const other: Bar = bar === "1D" ? "4H" : "1D";
    Promise.all([getCandles({ data: { symbol, bar } }), getCandles({ data: { symbol, bar: other } }).catch(() => [] as Candle[])])
      .then(([rows, extra]) => {
        if (stop) return;
        setCandles(rows);
        setCompare(extra);
        setUpdatedAt(Date.now());
      })
      .catch((err: unknown) => {
        if (!stop) setError(err instanceof Error ? err.message : "Mất kết nối tới OKX.");
      })
      .finally(() => {
        if (!stop) setLoading(false);
      });
    return () => {
      stop = true;
    };
  }, [bar, reload, symbol]);

  const price = quote?.price ?? candles.at(-1)?.c ?? 0;
  return (
    <AdvancedChart
      title={`${symbol}/USDT`}
      venue="OKX spot"
      marketKind="Tiền điện tử giao ngay"
      candles={candles}
      loading={loading}
      error={error}
      updatedAt={updatedAt}
      bar={bar}
      onBar={setBar}
      onRetry={() => setReload((n) => n + 1)}
      change24h={quote?.change24h ?? null}
      compare={compare.length ? analyze(compare, bar === "1D" ? "4H" : "1D") : null}
      paper={
        paper
          ? {
              cash,
              submit: (side, quoteSize) => (side === "buy" ? buy(symbol, quoteSize, price) : sell(symbol, quoteSize, price)),
            }
          : null
      }
    />
  );
}

export function StockChart({ symbol, title, venue }: { symbol: string; title: string; venue: string }) {
  const [bar, setBar] = useState<Bar>("1D");
  const [candles, setCandles] = useState<Candle[]>([]);
  const [compare, setCompare] = useState<Candle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let stop = false;
    setLoading(true);
    setError("");
    const other: Bar = bar === "1W" ? "1D" : "1W";
    Promise.all([
      getStockCandles({ data: { symbol, bar } }),
      getStockCandles({ data: { symbol, bar: other } }).catch(() => [] as Candle[]),
    ])
      .then(([rows, extra]) => {
        if (stop) return;
        setCandles(rows);
        setCompare(extra);
        setUpdatedAt(Date.now());
      })
      .catch((err: unknown) => {
        if (!stop) setError(err instanceof Error ? err.message : "Mất kết nối tới Yahoo Finance.");
      })
      .finally(() => {
        if (!stop) setLoading(false);
      });
    return () => {
      stop = true;
    };
  }, [bar, reload, symbol]);

  return (
    <AdvancedChart
      title={title}
      venue={venue}
      marketKind="Chứng khoán"
      candles={candles}
      loading={loading}
      error={error}
      updatedAt={updatedAt}
      bar={bar}
      onBar={setBar}
      onRetry={() => setReload((n) => n + 1)}
      priceText={(n) => n.toLocaleString("vi-VN", { maximumFractionDigits: n >= 100 ? 2 : 4 })}
      change24h={null}
      compare={compare.length ? analyze(compare, bar === "1W" ? "1D" : "1W") : null}
      paper={null}
    />
  );
}
