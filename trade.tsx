import { createFileRoute, Link } from "@tanstack/react-router";
import { LabTabs } from "@/components/lab-tabs";
import { CryptoChart } from "@/components/market-chart";
import { Ticket } from "@/components/ticket";
import { useDesk } from "@/lib/desk";
import { pct, px, qty, usd } from "@/lib/format";
import { useQuotes } from "@/lib/quotes";

export const Route = createFileRoute("/trade")({ component: TradePage });

function TradePage() {
  const symbol = useDesk((s) => s.symbol);
  const setSymbol = useDesk((s) => s.setSymbol);
  const cash = useDesk((s) => s.cash);
  const pos = useDesk((s) => s.positions[symbol]);
  const quotes = useQuotes((s) => s.quotes);
  const quote = quotes.find((q) => q.symbol === symbol);
  const price = quote?.price;

  return (
    <div>
      <LabTabs />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-sm text-subtle">
            {symbol}/USDT {quote ? pct(quote.change24h) : ""}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">{quote?.name ?? symbol}</h1>
        </div>
        <label className="text-sm text-muted">
          Chọn đồng
          <select
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            className="ml-2 h-11 rounded-sm border border-border bg-surface px-2 text-fg"
          >
            {(quotes.length ? quotes : [{ symbol: "BTC", name: "Bitcoin", rank: 1, price: 0, change24h: 0, marketCap: 0, volume: 0 }]).map((row) => (
              <option key={row.symbol} value={row.symbol}>
                {row.symbol}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-2 font-mono text-2xl tabular-nums">{price ? px(price) : "—"}</p>
      <div className="mt-3">
        <CryptoChart symbol={symbol} paper />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Ticket symbol={symbol} price={price} name={quote?.name ?? symbol} />
        <div className="rounded-xl border border-border bg-surface p-4 text-sm">
          <p>USDT khả dụng {usd(cash)}</p>
          <p className="mt-2">
            {symbol} đang giữ {qty(pos?.qty ?? 0)}
          </p>
          <p className="mt-2 text-muted">Phí mô phỏng 0.10%. Giá khớp = giá thị trường hiện tại.</p>
          <Link to="/bot" className="mt-4 inline-flex h-11 items-center text-sm text-fg underline">
            Gắn bot cho {symbol}
          </Link>
        </div>
      </div>
    </div>
  );
}
