import { useEffect, useState } from "react";
import { BOT_PROMPT, useFloor, type Pulse } from "@/lib/bot-floor";
import { START_CASH, useDesk } from "@/lib/desk";
import { usd } from "@/lib/format";
import { priceOf, useQuotes } from "@/lib/quotes";

const STABLE = /^(USDT|USDC|DAI|FDUSD|TUSD|USDE|USD1)$/;

export function BotFloor() {
  const running = useFloor((s) => s.running);
  const setRunning = useFloor((s) => s.setRunning);
  const startedAt = useFloor((s) => s.startedAt);
  const cycle = useFloor((s) => s.cycle);
  const pid = useFloor((s) => s.pid);
  const wins = useFloor((s) => s.wins);
  const losses = useFloor((s) => s.losses);
  const equity = useFloor((s) => s.equity);
  const lines = useFloor((s) => s.lines);
  const comms = useFloor((s) => s.comms);
  const active = useFloor((s) => s.active);
  const selected = useFloor((s) => s.selected);
  const pulses = useFloor((s) => s.pulses);
  const tape = useFloor((s) => s.tape);
  const toggleCoin = useFloor((s) => s.toggleCoin);
  const cash = useDesk((s) => s.cash);
  const positions = useDesk((s) => s.positions);
  const quotes = useQuotes((s) => s.quotes);
  const [query, setQuery] = useState("");
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 400);
    return () => window.clearInterval(id);
  }, []);

  const marked = equity.at(-1) ?? cash;
  const pnl = marked - START_CASH;
  const winRate = wins + losses === 0 ? 0 : (wins / (wins + losses)) * 100;
  const uptime = formatUptime(now - startedAt);
  const needle = query.trim().toLowerCase();
  const choices = quotes.filter((row) => row.price > 0 && !STABLE.test(row.symbol) && (!needle || row.symbol.toLowerCase().includes(needle) || row.name.toLowerCase().includes(needle))).slice(0, 18);

  return (
    <section className="overflow-hidden rounded-2xl border border-[#d7efe6] bg-[#f4fbf8] text-[#10231c]">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#d7efe6] bg-white px-4 py-4 sm:px-5">
        <div>
          <p className="text-[11px] font-medium tracking-[0.16em] text-[#1f8f6a]">BOT GIẤY · CHẠY KHI TRANG MỞ</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">Chọn đồng, bot chạy đúng đồng đó</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5d6b66]">
          <span className={running ? "rounded-full bg-[#e7f8f1] px-2 py-1 text-[#12815c]" : "rounded-full bg-neutral-100 px-2 py-1"}>{running ? "Đang chạy" : "Đang dừng"}</span>
          <span className="rounded-full bg-white px-2 py-1 ring-1 ring-[#d7efe6]">{uptime}</span>
          <span className="rounded-full bg-white px-2 py-1 ring-1 ring-[#d7efe6]">Vòng {cycle}</span>
          <span className="rounded-full bg-white px-2 py-1 ring-1 ring-[#d7efe6]">PID {pid}</span>
          <button type="button" className="h-9 rounded-full bg-[#10231c] px-4 text-xs text-white" onClick={() => setRunning(!running)}>
            {running ? "Tạm dừng" : "Chạy tiếp"}
          </button>
        </div>
      </header>

      <div className="grid gap-3 p-3 sm:p-4 lg:grid-cols-[minmax(0,300px)_1fr]">
        <article className="rounded-xl border border-[#d7efe6] bg-white p-4">
          <h3 className="text-xs font-medium tracking-wide text-[#1f8f6a]">PROMPT 24/7</h3>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#31443c]">{BOT_PROMPT}</p>
          <p className="mt-3 rounded-lg bg-[#f3faf7] px-3 py-2 text-sm text-[#1f8f6a]">{comms}</p>
        </article>
        <div className="grid content-start gap-3 sm:grid-cols-2">
          <Card label="Số dư" value={usd(marked)} hint={`Vốn đầu ${usd(START_CASH)}`} />
          <Card label="Lãi / lỗ" value={`${pnl >= 0 ? "+" : ""}${usd(pnl)}`} hint={`${((pnl / START_CASH) * 100).toFixed(2)}%`} green={pnl >= 0} />
          <Card label="Tỷ lệ thắng" value={`${winRate.toFixed(1)}%`} hint={`${wins} thắng · ${losses} thua`} />
          <Card label="Bot đang bật" value={String(selected.length)} hint="Chỉ các đồng bạn chọn" />
        </div>
      </div>

      <div className="px-3 sm:px-4">
        <div className="mb-2 text-xs text-[#5d6b66]">{selected.length ? `Đang xét ${active || selected[0]}` : "Chưa chọn đồng nào"}</div>
        {selected.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#d7efe6] bg-white px-4 py-6 text-sm text-[#5d6b66]">Bật một hoặc nhiều đồng bên dưới. Bot không tự chạy các đồng khác.</p>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-1">
            {selected.map((symbol) => {
              const pos = positions[symbol];
              const price = priceOf(quotes, symbol) ?? pos?.avg ?? 0;
              const open = pos ? (price - pos.avg) * pos.qty : 0;
              return <CoinBot key={symbol} symbol={symbol} price={price} open={open} value={pos ? pos.qty * price : 0} hot={symbol === active} pulse={pulses[symbol]} now={now} />;
            })}
          </div>
        )}
      </div>

      <div className="mt-3 grid gap-3 px-3 sm:px-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#d7efe6] bg-white p-4">
          <div className="text-xs text-[#5d6b66]">Biểu đồ vốn</div>
          <EquityChart points={equity} up={pnl >= 0} />
        </div>
        <div className="rounded-xl border border-[#d7efe6] bg-white p-4">
          <div className="text-xs text-[#5d6b66]">Nhật ký thực thi</div>
          <ul className="mt-3 h-52 space-y-1 overflow-hidden font-mono text-[12px] leading-5">
            {lines.length === 0 ? <li className="text-[#5d6b66]">Nhật ký chỉ ghi đồng đã bật.</li> : null}
            {lines.map((line) => (
              <li key={line.id} className={line.tone === "up" ? "text-[#12815c]" : line.tone === "down" ? "text-rose-500" : "text-[#24352e]"}>
                <span className="text-[#8aa097]">[{line.tag}]</span> {line.text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-3 px-3 pb-4 sm:px-4">
        <div className="overflow-hidden rounded-xl bg-[#07141a]">
          <div className="flex w-max gap-6 px-4 py-3 font-mono text-xs" style={{ animation: "bot-tape 18s linear infinite" }}>
            {(tape.length ? [...tape, ...tape] : [{ id: "wait", side: "buy" as const, text: "Chưa có lệnh" }]).map((item, index) => (
              <span key={`${item.id}-${index}`} className={item.side === "sell" ? "text-rose-300" : "text-[#7dffe0]"}>
                {item.text}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-3 rounded-xl border border-[#d7efe6] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-medium">Chọn đồng để tạo bot</h3>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm BTC, ETH…" className="h-10 w-44 rounded-lg border border-[#d7efe6] bg-[#f7fbf9] px-3 text-sm outline-none" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {choices.map((row) => {
              const on = selected.includes(row.symbol);
              return (
                <button key={row.symbol} type="button" onClick={() => toggleCoin(row.symbol)} className={on ? "h-10 rounded-full bg-[#10231c] px-3 text-sm text-white" : "h-10 rounded-full bg-[#f3faf7] px-3 text-sm text-[#31443c]"}>
                  {row.symbol}
                  {on ? " · tắt" : " · bật"}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <style>{`@keyframes bot-tape { from { transform: translateX(0); } to { transform: translateX(-50%); } } @keyframes q-spin { to { transform: rotate(360deg); } } @keyframes q-beat { 0%,100% { transform: scale(1); opacity: .55; } 50% { transform: scale(1.18); opacity: 1; } }`}</style>
    </section>
  );
}

function CoinBot({ symbol, price, open, value, hot, pulse, now }: { symbol: string; price: number; open: number; value: number; hot: boolean; pulse?: Pulse; now: number }) {
  const fresh = pulse ? now - pulse.at < 1400 : false;
  const side = fresh ? pulse?.side : undefined;
  const color = side === "sell" ? "#ff4d6d" : side === "buy" ? "#2ee59d" : "#7af6ff";
  return (
    <article className="w-44 shrink-0 rounded-2xl border bg-white p-3 text-center" style={{ borderColor: hot ? "#1f8f6a" : "#d7efe6" }}>
      <QuantumBall color={color} fresh={fresh} />
      <div className="mt-2 text-sm font-semibold">{symbol}</div>
      <div className="font-mono text-[11px] text-[#5d6b66]">{price ? usd(price) : "…"}</div>
      <div className={`mt-1 text-[11px] font-medium ${side === "sell" ? "text-rose-500" : side === "buy" ? "text-[#12815c]" : "text-[#5d6b66]"}`}>{side === "sell" ? "BÁN" : side === "buy" ? "MUA" : "CHỜ"}</div>
      <div className="mt-1 font-mono text-xs">{usd(value)}</div>
      <div className={`font-mono text-[11px] ${open >= 0 ? "text-[#12815c]" : "text-rose-500"}`}>
        {open >= 0 ? "+" : ""}
        {usd(open)}
      </div>
    </article>
  );
}

function QuantumBall({ color, fresh }: { color: string; fresh: boolean }) {
  return (
    <div className="relative mx-auto h-24 w-24">
      <span className="absolute inset-1 rounded-full blur-md" style={{ background: color, opacity: fresh ? 0.85 : 0.35, animation: fresh ? "q-beat .45s ease-in-out 3" : "q-beat 2.8s ease-in-out infinite" }} />
      <span className="absolute inset-2 rounded-full border" style={{ borderColor: color, animation: "q-spin 7s linear infinite" }} />
      <span className="absolute inset-4 rounded-full border border-dashed opacity-70" style={{ borderColor: color, animation: "q-spin 4.5s linear infinite reverse" }} />
      <span className="absolute inset-[22px] rounded-full" style={{ background: `radial-gradient(circle at 32% 30%, #ffffff 0%, ${color} 38%, #07141a 74%)`, boxShadow: `0 0 18px ${color}` }} />
    </div>
  );
}

function Card({ label, value, hint, green }: { label: string; value: string; hint: string; green?: boolean }) {
  return (
    <div className="rounded-xl border border-[#d7efe6] bg-white px-4 py-3">
      <div className="text-[11px] tracking-wide text-[#5d6b66]">{label}</div>
      <div className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${green ? "text-[#12815c]" : green === false ? "text-rose-500" : ""}`}>{value}</div>
      <div className={`mt-1 text-[11px] ${green ? "text-[#12815c]" : "text-[#8aa097]"}`}>{hint}</div>
    </div>
  );
}

function EquityChart({ points, up }: { points: number[]; up: boolean }) {
  if (points.length < 2) return <p className="grid h-52 place-items-center text-sm text-[#8aa097]">Đang gom số dư…</p>;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const width = 360;
  const height = 190;
  const color = up ? "#12815c" : "#e11d48";
  const coords = points.map((point, index) => {
    const x = (index / (points.length - 1)) * (width - 16) + 8;
    const y = 16 + ((max - point) / span) * (height - 36);
    return [x, y] as const;
  });
  const line = coords.map(([x, y], index) => `${index ? "L" : "M"}${x},${y}`).join(" ");
  const last = coords[coords.length - 1] ?? [0, 0];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="mt-2 h-52 w-full">
      <path d={`${line} L${last[0]},${height} L${coords[0]?.[0] ?? 0},${height} Z`} fill={color} opacity="0.12" />
      <path d={line} fill="none" stroke={color} strokeWidth="2.5" />
      <circle cx={last[0]} cy={last[1]} r="5" fill={color} />
    </svg>
  );
}

function formatUptime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
