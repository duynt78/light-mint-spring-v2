import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { LabTabs } from "@/components/lab-tabs";
import { BotFloor } from "@/components/bot-floor";
import { Comments } from "@/components/comments";
import { START_CASH, useDesk } from "@/lib/desk";
import { pct, px, qty, tone, usd } from "@/lib/format";
import { priceOf, useQuotes } from "@/lib/quotes";

export const Route = createFileRoute("/portfolio")({ component: PortfolioPage });

function PortfolioPage() {
  const cash = useDesk((s) => s.cash);
  const positions = useDesk((s) => s.positions);
  const trades = useDesk((s) => s.trades);
  const reset = useDesk((s) => s.reset);
  const quotes = useQuotes((s) => s.quotes);
  const [armed, setArmed] = useState(false);
  const rows = Object.entries(positions);
  const pnl = rows.reduce((sum, [symbol, pos]) => {
    const mark = priceOf(quotes, symbol) ?? pos.avg;
    return sum + (mark - pos.avg) * pos.qty;
  }, 0);

  return (
    <div>
      <LabTabs />
      <p className="text-xs text-subtle">Sổ cái giấy</p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Danh mục</h1>
        {armed ? (
          <button type="button" className="h-11 rounded-sm border border-down px-4 text-sm text-down" onClick={() => reset()}>
            Xác nhận đặt lại
          </button>
        ) : (
          <button type="button" className="h-11 rounded-sm border border-border px-4 text-sm" onClick={() => setArmed(true)}>
            Đặt lại tài khoản
          </button>
        )}
      </div>
      <div className="mt-4">
        <BotFloor />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Tài sản" value={usd(cash + rows.reduce((s, [sym, p]) => s + p.qty * (priceOf(quotes, sym) ?? p.avg), 0))} />
        <Stat label="USDT" value={usd(cash)} />
        <Stat label="Lãi/lỗ" value={usd(pnl)} />
        <Stat label="Số lệnh" value={String(trades.length)} />
      </div>
      <p className={`mt-3 text-sm ${tone(pnl) === "up" ? "text-up" : tone(pnl) === "down" ? "text-down" : "text-muted"}`}>
        So với vốn {usd(START_CASH)}: {pct(((cash + rows.reduce((s, [sym, p]) => s + p.qty * (priceOf(quotes, sym) ?? p.avg), 0) - START_CASH) / START_CASH) * 100)}
      </p>
      <h2 className="mt-6 text-sm font-medium">Tài sản</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted">
          Chưa có vị thế. <Link to="/lab" className="underline">Mua đồng đầu tiên</Link>
        </p>
      ) : (
        <div className="mt-2 overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-xl text-left text-sm">
            <thead className="text-xs text-subtle">
              <tr className="border-b border-border">
                <th className="px-3 py-3 font-medium">Tài sản</th>
                <th className="px-3 py-3 text-right font-medium">Khối lượng</th>
                <th className="px-3 py-3 text-right font-medium">Giá TB</th>
                <th className="px-3 py-3 text-right font-medium">Giá</th>
                <th className="px-3 py-3 text-right font-medium">Giá trị</th>
                <th className="px-3 py-3 text-right font-medium">Lãi mở</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([symbol, pos]) => {
                const mark = priceOf(quotes, symbol) ?? pos.avg;
                const open = (mark - pos.avg) * pos.qty;
                return (
                  <tr key={symbol} className="border-b border-border last:border-0">
                    <td className="px-3 py-3 font-medium">{symbol}</td>
                    <td className="px-3 py-3 text-right font-mono">{qty(pos.qty)}</td>
                    <td className="px-3 py-3 text-right font-mono">{px(pos.avg)}</td>
                    <td className="px-3 py-3 text-right font-mono">{px(mark)}</td>
                    <td className="px-3 py-3 text-right font-mono">{usd(pos.qty * mark)}</td>
                    <td className={`px-3 py-3 text-right font-mono ${tone(open) === "up" ? "text-up" : tone(open) === "down" ? "text-down" : ""}`}>{usd(open)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <h2 className="mt-6 text-sm font-medium">Lịch sử lệnh</h2>
      {trades.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Chưa có lệnh.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border rounded-xl border border-border bg-surface">
          {trades.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-sm">
              <span>
                {t.side === "buy" ? "Mua" : "Bán"} {qty(t.qty)} {t.symbol}
              </span>
              <span className="font-mono text-muted">{usd(t.quote)} · phí {usd(t.fee)}</span>
            </li>
          ))}
        </ul>
      )}
      <Comments />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 font-mono text-lg tabular-nums">{value}</div>
    </div>
  );
}
