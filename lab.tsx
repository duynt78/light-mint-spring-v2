import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { LabTabs } from "@/components/lab-tabs";
import { CryptoChart } from "@/components/market-chart";
import { Ticket } from "@/components/ticket";
import { useDesk } from "@/lib/desk";
import { pct, px, qty, tone, usd } from "@/lib/format";
import { priceOf, useQuotes } from "@/lib/quotes";

export const Route = createFileRoute("/lab")({ component: LabPage });

function LabPage() {
  const symbol = useDesk((s) => s.symbol);
  const setSymbol = useDesk((s) => s.setSymbol);
  const cash = useDesk((s) => s.cash);
  const pos = useDesk((s) => s.positions[symbol]);
  const trades = useDesk((s) => s.trades);
  const reset = useDesk((s) => s.reset);
  const quotes = useQuotes((s) => s.quotes);
  const quote = quotes.find((q) => q.symbol === symbol);
  const price = priceOf(quotes, symbol);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pick, setPick] = useState("");

  const openPnl = price && pos ? (price - pos.avg) * pos.qty : 0;

  return (
    <div>
      <LabTabs />
      <p className="text-xs text-subtle">Tập lệnh</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Phòng lab</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Tập mua bán bằng {usd(cash)} giấy. Giá thật, lệnh không vào sàn, không mất tiền.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="text-sm text-muted" htmlFor="lab-symbol">
          Chọn đồng · {symbol}
        </label>
        <input
          id="lab-symbol"
          value={pick}
          onChange={(e) => setPick(e.target.value.toUpperCase())}
          placeholder="BTC"
          className="h-11 w-full rounded-sm border border-border bg-surface px-3 font-mono text-sm sm:w-40"
        />
        <button
          type="button"
          className="h-11 rounded-sm border border-border px-4 text-sm hover:bg-surface-2"
          onClick={() => {
            const next = pick.trim().toUpperCase();
            if (/^[A-Z0-9]{1,12}$/.test(next)) {
              setSymbol(next);
              setPick("");
            }
          }}
        >
          Dùng mã này
        </button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Mini label="Tiền giấy" value={usd(cash)} />
        <Mini label={`${symbol} đang giữ`} value={qty(pos?.qty ?? 0)} />
        <Mini label="Giá vốn" value={pos ? px(pos.avg) : "—"} />
      </div>
      <p className={`mt-3 text-sm ${tone(openPnl) === "up" ? "text-up" : tone(openPnl) === "down" ? "text-down" : "text-muted"}`}>
        Lãi lỗ mở {pos && price ? usd(openPnl) : "—"}
        {quote ? ` · ${quote.name} ${px(quote.price)} ${pct(quote.change24h)}` : ""}
      </p>
      <div className="mt-4 grid gap-4 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <CryptoChart symbol={symbol} paper />
        </div>
        <div className="lg:col-span-2">
          <Ticket symbol={symbol} price={price} name={quote?.name ?? symbol} />
        </div>
      </div>
      <div className="mt-4">
        {confirmReset ? (
          <button type="button" className="h-11 rounded-sm border border-down px-4 text-sm text-down" onClick={() => reset()}>
            Xác nhận xóa sổ
          </button>
        ) : (
          <button type="button" className="h-11 rounded-sm border border-border px-4 text-sm text-muted hover:text-fg" onClick={() => setConfirmReset(true)}>
            Xóa sổ, tập lại từ đầu
          </button>
        )}
      </div>
      <h2 className="mt-8 text-sm font-medium">Lệnh giấy gần đây</h2>
      {trades.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Chưa có lệnh. Chọn số USDT rồi bấm Mua.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border rounded-xl border border-border bg-surface">
          {trades.slice(0, 8).map((t) => (
            <li key={t.id} className="flex items-center justify-between px-3 py-3 text-sm">
              <span>
                {t.side === "buy" ? "Mua" : "Bán"} {t.symbol}
              </span>
              <span className="font-mono text-muted">{usd(t.quote)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 font-mono text-lg tabular-nums">{value}</div>
    </div>
  );
}
