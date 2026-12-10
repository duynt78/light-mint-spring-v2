import type { Candle } from "@/lib/market-api";
import { compactUsd, pct, px } from "@/lib/format";

export function CandleChart({ candles, symbol }: { candles: Candle[]; symbol?: string }) {
  if (candles.length < 2) {
    return <p className="px-4 py-16 text-center text-sm text-muted">Không có nến USDT trên OKX cho mã này.</p>;
  }
  const width = 720;
  const height = 260;
  const padL = 8;
  const padR = 92;
  const padY = 16;
  const last = candles[candles.length - 1];
  const first = candles[0];
  const highs = candles.map((c) => c.h);
  const lows = candles.map((c) => c.l);
  const max = Math.max(...highs);
  const min = Math.min(...lows);
  const span = max - min || 1;
  const slot = (width - padL - padR) / candles.length;
  const y = (v: number) => padY + ((max - v) / span) * (height - padY * 2);
  const change = first.o ? ((last.c - first.o) / first.o) * 100 : 0;
  const up = last.c >= last.o;
  const levels = [max, (max + min) / 2, min];
  const volume = candles.reduce((sum, candle) => sum + (candle.v || 0), 0);

  return (
    <div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 px-3 pt-3 font-mono text-xs">
        {symbol ? <span className="font-semibold">{symbol}/USDT</span> : null}
        <span>Mở {px(last.o)}</span>
        <span>Cao {px(last.h)}</span>
        <span>Thấp {px(last.l)}</span>
        <span>Đóng {px(last.c)}</span>
        <span className={change >= 0 ? "text-up" : "text-down"}>{pct(change)}</span>
        {volume > 0 ? <span>KL {compactUsd(volume)}</span> : null}
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-64 w-full" role="img" aria-label="Biểu đồ nến">
        {levels.map((level) => (
          <g key={level}>
            <line x1={padL} x2={width - padR} y1={y(level)} y2={y(level)} stroke="var(--color-border)" strokeWidth="1" />
            <text x={width - padR + 8} y={y(level) + 4} fill="currentColor" fontSize="11" fontFamily="ui-monospace, monospace">
              {px(level)}
            </text>
          </g>
        ))}
        <line x1={padL} x2={width - padR} y1={y(last.c)} y2={y(last.c)} stroke={up ? "var(--color-up)" : "var(--color-down)"} strokeDasharray="3 3" strokeWidth="1" />
        <text x={width - padR + 8} y={y(last.c) + 4} fill={up ? "var(--color-up)" : "var(--color-down)"} fontSize="11" fontFamily="ui-monospace, monospace">
          {px(last.c)}
        </text>
        {candles.map((c, i) => {
          const x = padL + i * slot + slot / 2;
          const rising = c.c >= c.o;
          const color = rising ? "var(--color-up)" : "var(--color-down)";
          const top = y(Math.max(c.o, c.c));
          const bot = y(Math.min(c.o, c.c));
          return (
            <g key={c.t}>
              <line x1={x} x2={x} y1={y(c.h)} y2={y(c.l)} stroke={color} strokeWidth="1" />
              <rect x={x - Math.max(slot * 0.28, 1.5)} y={top} width={Math.max(slot * 0.56, 3)} height={Math.max(bot - top, 1)} fill={color} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
