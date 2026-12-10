import { createFileRoute, Link } from "@tanstack/react-router";
import { START_CASH, useDesk } from "@/lib/desk";
import { pct, usd } from "@/lib/format";
import { CryptoChart } from "@/components/market-chart";
import { NavOrbs } from "@/components/nav-orbs";
import { useQuotes } from "@/lib/quotes";

export const Route = createFileRoute("/")({ component: OverviewPage });

function OverviewPage() {
  const quotes = useQuotes((s) => s.quotes);
  const cash = useDesk((s) => s.cash);
  const positions = useDesk((s) => s.positions);
  const symbol = useDesk((s) => s.symbol);
  const trades = useDesk((s) => s.trades);

  const holdings = Object.entries(positions).map(([name, position]) => {
    const live = quotes.find((row) => row.symbol === name)?.price;
    const price = live && live > 0 ? live : position.avg;
    const value = position.qty * price;
    const cost = position.qty * position.avg;
    return { name, qty: position.qty, price, value, pnl: value - cost };
  });
  const marked = holdings.reduce((sum, row) => sum + row.value, 0);
  const pnl = cash + marked - START_CASH;

  return (
    <div className="-mt-6">
      <NavOrbs />
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Tổng tài sản" value={usd(cash + marked)} />
        <Stat label="USDT còn" value={usd(cash)} />
        <Stat label="Giá trị danh mục" value={usd(marked)} />
        <Stat label="Lãi / lỗ" value={`${pnl >= 0 ? "+" : ""}${usd(pnl)} · ${pct((pnl / START_CASH) * 100)}`} tone={pnl > 0 ? "up" : pnl < 0 ? "down" : ""} />
      </div>
      <div className="mt-4">
        <CryptoChart symbol={symbol} />
      </div>
      <section className="mt-4 rounded-xl border border-border bg-surface p-4">
        <h2 className="text-sm font-medium">Danh mục đang giữ</h2>
        {holdings.length === 0 ? <p className="mt-3 text-sm text-muted">Chưa có vị thế. Vào phòng lab để mua bằng USDT giấy.</p> : null}
        <ul className="mt-3 divide-y divide-border">
          {holdings.map((row) => (
            <li key={row.name} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div>
                <div className="font-medium">{row.name}</div>
                <div className="text-xs text-subtle">
                  {row.qty.toFixed(4)} · giá {row.price.toLocaleString("en-US")}
                </div>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div>{usd(row.value)}</div>
                <div className={row.pnl >= 0 ? "text-xs text-up" : "text-xs text-down"}>{usd(row.pnl)}</div>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-subtle">{trades.length} lệnh giấy đã ghi.</p>
      </section>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="/market" search={{ q: "", sort: "rank", side: "all" }} className="inline-flex h-11 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-fg">
          Mở bảng giá
        </Link>
        <Link to="/lab" className="inline-flex h-11 items-center rounded-md border border-border px-4 text-sm">
          Phòng lab
        </Link>
      </div>
    </div>
  );
}

function Stat({ label, value, tone: paint }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className={`mt-1 font-mono text-lg tabular-nums ${paint === "up" ? "text-up" : paint === "down" ? "text-down" : ""}`}>{value}</div>
    </div>
  );
}
