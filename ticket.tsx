import { useState } from "react";
import { FEE, useDesk } from "@/lib/desk";
import { px, qty, usd } from "@/lib/format";

const STEPS = [10, 25, 50, 100];

export function Ticket({
  symbol,
  price,
  name,
}: {
  symbol: string;
  price: number | undefined;
  name: string;
}) {
  const cash = useDesk((s) => s.cash);
  const pos = useDesk((s) => s.positions[symbol]);
  const buy = useDesk((s) => s.buy);
  const sell = useDesk((s) => s.sell);
  const [amount, setAmount] = useState("25");
  const [note, setNote] = useState("");

  const quote = Number(amount);
  const held = pos?.qty ?? 0;
  const heldUsd = price ? held * price : 0;

  function run(side: "buy" | "sell") {
    if (!(price && price > 0)) {
      setNote("Chưa có giá thị trường.");
      return;
    }
    const err = side === "buy" ? buy(symbol, quote, price) : sell(symbol, quote, price);
    setNote(err ?? (side === "buy" ? `Đã khớp mua ${symbol}.` : `Đã khớp bán ${symbol}.`));
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-xs text-subtle">Số USDT muốn khớp</p>
      <input
        inputMode="decimal"
        value={amount}
        onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
        className="mt-2 h-11 w-full rounded-sm border border-border bg-bg px-3 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Số USDT"
      />
      <div className="mt-3 flex gap-2">
        {STEPS.map((step) => (
          <button
            key={step}
            type="button"
            className="h-11 flex-1 rounded-sm border border-border text-sm hover:bg-surface-2"
            onClick={() => setAmount(String(Math.floor((cash * step) / 100)))}
          >
            {step}%
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-subtle">
        Phí giấy {(FEE * 100).toFixed(2)}%. Mua trừ vào số dư. Bán lấy theo số USDT này, tối đa số đang giữ ({usd(heldUsd)}). {name}.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" className="h-11 rounded-sm bg-up font-medium text-bg" onClick={() => run("buy")}>
          Mua
        </button>
        <button type="button" className="h-11 rounded-sm bg-down font-medium text-bg" onClick={() => run("sell")}>
          Bán
        </button>
      </div>
      <p className="mt-3 font-mono text-xs text-muted">Đang giữ {qty(held)} {symbol}</p>
      {note ? <p className="mt-2 text-sm text-fg">{note}</p> : null}
      {price ? <p className="mt-1 font-mono text-xs text-subtle">Giá khớp {px(price)}</p> : null}
    </div>
  );
}
