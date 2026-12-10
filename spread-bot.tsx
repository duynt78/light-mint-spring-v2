import { useEffect, useRef, useState } from "react";
import { getSpreads, type SpreadRow } from "@/lib/spread-api";
import { useQuotes } from "@/lib/quotes";

const GAP = 70;
const SIZE_WALL = 2;
const LEV_WALL = 25;
const FEE_BPS = 20;
const BASE = 100;
const COOLDOWN = 10_000;
const QUICK = ["BTC", "ETH", "SOL", "XRP", "DOGE", "BNB"];

type LogLine = { id: string; text: string; tone: "up" | "down" | "flat" };
type OpenLeg = { symbol: string; bps: number; notional: number; buy: string; sell: string; closeAt: number };
type Fill = { id: string; ts: number; symbol: string; buy: string; sell: string; notional: number; pnl: number };

const saved = loadSaved();

export function SpreadBot() {
  const quotes = useQuotes((s) => s.quotes);
  const [selected, setSelected] = useState<string[]>(saved.selected);
  const [sizeX, setSizeX] = useState(saved.sizeX);
  const [leverage, setLeverage] = useState(saved.leverage);
  const [locked, setLocked] = useState(saved.locked);
  const [cash, setCash] = useState(saved.cash);
  const [wins, setWins] = useState(saved.wins);
  const [losses, setLosses] = useState(saved.losses);
  const [askSize, setAskSize] = useState("1.0");
  const [askLev, setAskLev] = useState("1");
  const [rows, setRows] = useState<SpreadRow[]>([]);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [open, setOpen] = useState<OpenLeg | null>(null);
  const [coolUntil, setCoolUntil] = useState(saved.coolUntil);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [fills, setFills] = useState<Fill[]>([]);
  const [equity, setEquity] = useState<number[]>([saved.cash]);
  const [ping, setPing] = useState(0);
  const openRef = useRef<OpenLeg | null>(null);
  const sizeRef = useRef(sizeX);
  const levRef = useRef(leverage);
  const lockedRef = useRef(locked);
  const coolRef = useRef(coolUntil);
  const cashRef = useRef(cash);
  sizeRef.current = sizeX;
  levRef.current = leverage;
  lockedRef.current = locked;
  coolRef.current = coolUntil;
  cashRef.current = cash;

  useEffect(() => {
    localStorage.setItem("honamduy-spread", JSON.stringify({ selected, sizeX, leverage, locked, cash, wins, losses, coolUntil }));
  }, [selected, sizeX, leverage, locked, cash, wins, losses, coolUntil]);

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(clock);
  }, []);

  function push(text: string, tone: LogLine["tone"] = "flat") {
    setLogs((lines) => [{ id: Math.random().toString(36).slice(2, 9), text, tone }, ...lines].slice(0, 24));
  }

  function requestRisk(size: number, lev: number): boolean {
    let ok = true;
    if (lev > LEV_WALL) {
      push(`Leverage ${trimNum(lev)}x requested. The wall is ${LEV_WALL}x`, "down");
      ok = false;
    }
    if (size > SIZE_WALL || (lockedRef.current && size > sizeRef.current + 1e-9)) {
      push(`Size ${size.toFixed(1)}x requested. Denied`, "down");
      ok = false;
    }
    if (!ok) return false;
    setSizeX(size);
    setLeverage(lev);
    sizeRef.current = size;
    levRef.current = lev;
    return true;
  }

  useEffect(() => {
    if (selected.length === 0) return;
    let stop = false;
    async function scan() {
      if (stop) return;
      const started = performance.now();
      try {
        const live = await getSpreads({ data: { symbols: selected } });
        if (stop) return;
        setRows(live);
        setPing(Math.round(performance.now() - started));
        setError("");
        if (openRef.current) return;
        const hit = live.filter((row) => !row.stale && row.bps > GAP).sort((a, b) => b.bps - a.bps)[0];
        if (!hit) return;
        if (Date.now() < coolRef.current) {
          push(`Cooldown. Bỏ qua ${hit.symbol}.`, "down");
          return;
        }
        const size = sizeRef.current;
        const lev = levRef.current;
        if (lev > LEV_WALL) {
          push(`Leverage ${trimNum(lev)}x requested. The wall is ${LEV_WALL}x`, "down");
          return;
        }
        if (size > SIZE_WALL) {
          push(`Size ${size.toFixed(1)}x requested. Denied`, "down");
          return;
        }
        const notional = BASE * size;
        const margin = notional / lev;
        if (cashRef.current < margin) {
          push(`${hit.symbol} không đủ USDT giấy.`, "down");
          return;
        }
        const leg: OpenLeg = { symbol: hit.symbol, bps: hit.bps, notional, buy: hit.buy, sell: hit.sell, closeAt: Date.now() + 200 + Math.random() * 2800 };
        openRef.current = leg;
        setOpen(leg);
        push(`Gap breaking 70 bps · ${hit.symbol} ${hit.bps.toFixed(1)} · mua ${hit.buy}, bán ${hit.sell}`, "up");
        window.setTimeout(() => void closeLeg(leg), leg.closeAt - Date.now());
      } catch (err) {
        if (!stop) setError(err instanceof Error ? err.message : "Không đọc được hai sàn.");
      }
    }
    void scan();
    const id = window.setInterval(() => void scan(), 1500);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, [selected]);

  async function closeLeg(leg: OpenLeg) {
    if (openRef.current?.closeAt !== leg.closeAt) return;
    openRef.current = null;
    setOpen(null);
    let exitBps = leg.bps;
    try {
      const live = await getSpreads({ data: { symbols: [leg.symbol] } });
      const row = live.find((item) => item.symbol === leg.symbol && !item.stale);
      if (row && row.buy === leg.buy) exitBps = row.bps;
      else if (row) exitBps = 0;
    } catch {
      exitBps = leg.bps;
    }
    const pnl = (leg.notional * (leg.bps - exitBps - FEE_BPS)) / 10_000;
    setCash((value) => value + pnl);
    cashRef.current += pnl;
    setEquity((points) => [...points, cashRef.current].slice(-48));
    setFills((items) => [{ id: Math.random().toString(36).slice(2, 9), ts: Date.now(), symbol: leg.symbol, buy: leg.buy, sell: leg.sell, notional: leg.notional, pnl }, ...items].slice(0, 8));
    if (pnl < 0) {
      setLosses((value) => value + 1);
      setLocked(true);
      lockedRef.current = true;
      const until = Date.now() + COOLDOWN;
      setCoolUntil(until);
      coolRef.current = until;
      push(`Đóng ${leg.symbol} ${pnl.toFixed(2)} USDT. Khóa size, nghỉ 10 giây.`, "down");
    } else {
      setWins((value) => value + 1);
      setLocked(false);
      lockedRef.current = false;
      push(`Đóng ${leg.symbol} +${pnl.toFixed(2)} USDT. Khóa size mở.`, "up");
    }
    openRef.current = null;
    setOpen(null);
  }

  const needle = query.trim().toLowerCase();
  const choices = quotes.filter((row) => row.price > 0 && (!needle || row.symbol.toLowerCase().includes(needle))).slice(0, 16);
  const coolLeft = Math.max(0, coolUntil - now);
  const traded = wins + losses;
  const winRate = traded === 0 ? 0 : Math.round((wins / traded) * 100);
  const winFills = fills.filter((item) => item.pnl >= 0);
  const lossFills = fills.filter((item) => item.pnl < 0);
  const avg = (items: Fill[]) => (items.length ? items.reduce((sum, item) => sum + item.pnl, 0) / items.length : 0);
  const pnl = cash - 10_000;

  return (
    <section className="overflow-hidden rounded-[28px] bg-[#eef3fb] p-3 text-[#172033] sm:p-4">
      <div className="rounded-[24px] bg-gradient-to-b from-[#f7f8ff] to-[#e7eefc] p-3 shadow-sm">
        <header className="flex items-center justify-between px-1 py-1">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-xs shadow-sm">{open ? "●" : "❚❚"}</span>
            <div>
              <div className="text-sm font-semibold">Spreadbot giấy</div>
              <div className="text-[11px] text-[#7b8798]">OKX · KuCoin</div>
            </div>
          </div>
          <span className="text-xs text-[#7b8798]">Live {new Date(now).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span>
        </header>

        <div className="mt-3 rounded-3xl bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs text-[#8b95a5]">Số dư giấy</div>
              <div className="mt-1 font-mono text-4xl tracking-tight">{usdParts(cash)}</div>
              <span className={`mt-2 inline-flex rounded-full px-2 py-1 text-xs ${pnl >= 0 ? "bg-[#e8f8ef] text-[#12815c]" : "bg-[#fde8ea] text-rose-500"}`}>
                {pnl >= 0 ? "+" : ""}
                {pnl.toFixed(2)} · {((pnl / 10_000) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 text-right text-xs text-[#8b95a5]">
              <div>
                Lãi mở
                <div className="mt-1 text-sm text-[#172033]">{open ? `${open.bps.toFixed(0)} bps` : "—"}</div>
              </div>
              <div>
                Thắng
                <div className="mt-1 text-sm text-[#172033]">{winRate}%</div>
              </div>
              <div>
                Lệnh
                <div className="mt-1 text-sm text-[#172033]">{traded}</div>
              </div>
            </div>
          </div>
          <Spark points={equity} />
        </div>

        <div className="mt-3 rounded-3xl bg-white p-3 shadow-sm">
          <div className="flex items-center justify-between px-1 text-xs text-[#8b95a5]">
            <span>Khoảng hở</span>
            <span>Vào lệnh 70 bps</span>
            <span>Đang xem</span>
          </div>
          <div className="mt-2 space-y-2">
            {selected.length === 0 ? <p className="px-2 py-6 text-sm text-[#8b95a5]">Bật một cặp bên dưới. Quả cầu chỉ chạy trên cặp đã bật.</p> : null}
            {selected.map((symbol) => (
              <SpreadLane key={symbol} symbol={symbol} row={rows.find((item) => item.symbol === symbol)} live={open?.symbol === symbol} error={error} />
            ))}
          </div>
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs text-[#8b95a5]">
              <span>Vị thế</span>
              <span className="rounded-full bg-[#f4f7fb] px-2 py-1">{open ? "Đang giữ" : coolLeft > 0 ? "Nghỉ" : "Đang quét"}</span>
            </div>
            <div className="mt-3 text-2xl font-semibold">{open ? `Giữ ${open.symbol}` : `Đang quét ${selected.length} cặp`}</div>
            <p className="mt-1 text-sm text-[#8b95a5]">{open ? `Đóng sau ${Math.max(0, (open.closeAt - now) / 1000).toFixed(1)} giây` : coolLeft > 0 ? `Cooldown ${Math.ceil(coolLeft / 1000)} giây` : "Quả cầu nhảy theo giá mua và giá bán mỗi vòng quét."}</p>
          </div>
          <div className="rounded-3xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs text-[#8b95a5]">
              <span>Sàn</span>
              <span>{error ? "lỗi" : "2 online"}</span>
            </div>
            <div className="mt-4 flex justify-around">
              <Venue name="OKX" ms={ping} tone="buy" hot={!open} />
              <Venue name="KC" ms={ping} tone="sell" hot={Boolean(open)} />
            </div>
          </div>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="rounded-3xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs text-[#8b95a5]">
              <span>Đã khớp</span>
              <span>{traded} lệnh</span>
            </div>
            <ul className="mt-2 divide-y divide-[#f0f3f8]">
              {fills.length === 0 ? <li className="py-4 text-sm text-[#8b95a5]">Chưa có lệnh đóng.</li> : null}
              {fills.map((fill) => (
                <li key={fill.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span className="text-[#8b95a5]">{new Date(fill.ts).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span>
                  <span className="font-medium">{fill.symbol}</span>
                  <span className="text-xs text-[#5d6b80]">
                    {fill.buy} → {fill.sell}
                  </span>
                  <span className="font-mono text-xs">${fill.notional.toFixed(0)}</span>
                  <span className={`rounded-full px-2 py-1 font-mono text-xs ${fill.pnl >= 0 ? "bg-[#e8f8ef] text-[#12815c]" : "bg-[#fde8ea] text-rose-500"}`}>
                    {fill.pnl >= 0 ? "+" : ""}
                    {fill.pnl.toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl bg-white p-4 shadow-sm">
            <div className="text-xs text-[#8b95a5]">Thống kê hôm nay</div>
            <div className="mt-3 flex items-center gap-4">
              <Ring rate={winRate} />
              <div className="text-sm">
                <div>
                  Thắng <b className="text-[#12815c]">{wins}</b>
                </div>
                <div className="mt-1">
                  Thua <b className="text-rose-500">{losses}</b>
                </div>
              </div>
            </div>
            <div className="mt-3 flex justify-between text-xs">
              <span className="text-[#12815c]">TB thắng {avg(winFills).toFixed(2)}</span>
              <span className="text-rose-500">TB thua {avg(lossFills).toFixed(2)}</span>
            </div>
          </div>
        </div>

        <form
          className="mt-3 rounded-3xl bg-white p-4 shadow-sm"
          onSubmit={(event) => {
            event.preventDefault();
            const size = Number(askSize);
            const lev = Number(askLev);
            if (!(size > 0) || !(lev > 0)) return;
            if (requestRisk(size, lev)) push(`Nhận size ${size.toFixed(1)}x, đòn bẩy ${trimNum(lev)}x.`, "up");
          }}
        >
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-xs text-[#8b95a5]">
              Size {locked ? "(đang khóa)" : ""}
              <input value={askSize} onChange={(event) => setAskSize(event.target.value)} className="mt-1 block h-10 w-28 rounded-xl border border-[#e6ebf3] px-3 text-sm" />
            </label>
            <label className="text-xs text-[#8b95a5]">
              Đòn bẩy
              <input value={askLev} onChange={(event) => setAskLev(event.target.value)} className="mt-1 block h-10 w-28 rounded-xl border border-[#e6ebf3] px-3 text-sm" />
            </label>
            <button type="submit" className="h-10 rounded-full bg-[#172033] px-4 text-sm text-white">
              Gửi yêu cầu
            </button>
            <span className="text-xs text-[#8b95a5]">Size {sizeX.toFixed(1)}x · {trimNum(leverage)}x · tường 2.0x / 25x</span>
          </div>
          <ul className="mt-3 max-h-24 space-y-1 overflow-hidden font-mono text-[11px]">
            {logs.slice(0, 4).map((line) => (
              <li key={line.id} className={line.tone === "down" ? "text-rose-500" : line.tone === "up" ? "text-[#12815c]" : "text-[#5d6b80]"}>
                {line.text}
              </li>
            ))}
          </ul>
        </form>

        <div className="mt-3 rounded-3xl bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-medium">Bật cặp để chạy quả cầu</h3>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm cặp" className="h-10 w-36 rounded-xl border border-[#e6ebf3] px-3 text-sm outline-none" />
          </div>
          <button type="button" className="mt-3 h-10 rounded-full bg-[#f4f7fb] px-3 text-sm" onClick={() => setSelected((items) => [...new Set([...items, ...QUICK])].slice(0, 12))}>
            Thêm BTC, ETH, SOL, XRP, DOGE, BNB
          </button>
          <div className="mt-3 flex flex-wrap gap-2">
            {selected.map((symbol) => (
              <button key={symbol} type="button" className="h-10 rounded-full bg-[#172033] px-3 text-sm text-white" onClick={() => setSelected((items) => items.filter((item) => item !== symbol))}>
                {symbol} · tắt
              </button>
            ))}
            {choices
              .filter((row) => !selected.includes(row.symbol))
              .map((row) => (
                <button key={row.symbol} type="button" className="h-10 rounded-full bg-[#f4f7fb] px-3 text-sm" onClick={() => setSelected((items) => (items.length >= 12 ? items : [...items, row.symbol]))}>
                  {row.symbol} · bật
                </button>
              ))}
          </div>
        </div>
      </div>
      <style>{`@keyframes q-spin { to { transform: rotate(360deg); } } @keyframes q-beat { 0%,100% { transform: scale(1); } 50% { transform: scale(1.18); } } @keyframes num-pop { from { transform: translateY(5px); opacity: .35; } to { transform: none; opacity: 1; } }`}</style>
    </section>
  );
}

function SpreadLane({ symbol, row, live, error }: { symbol: string; row?: SpreadRow; live: boolean; error: string }) {
  const bps = row && !row.stale ? row.bps : 0;
  const gap = Math.min(34, (bps / GAP) * 34);
  const buyLeft = row?.buy ? 50 - gap : 46;
  const sellLeft = row?.sell ? 50 + gap : 54;
  const buyPx = row ? (row.buy === "OKX" ? row.okxAsk : row.kucoinAsk) : 0;
  const sellPx = row ? (row.sell === "OKX" ? row.okxBid : row.kucoinBid) : 0;
  const hot = bps > GAP || live;
  return (
    <div className="grid grid-cols-[72px_1fr_72px] items-center gap-2">
      <div className="text-sm font-medium">{symbol}</div>
      <div className="relative h-14 rounded-full bg-[#f3f6fb]">
        <div className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-gradient-to-r from-[#7dffe0] via-[#4d8dff] to-[#b9a6ff]" style={{ left: `${Math.min(buyLeft, sellLeft)}%`, width: `${Math.abs(sellLeft - buyLeft)}%`, opacity: bps > 0 ? 0.9 : 0.25 }} />
        <Orb label="MUA" tone="buy" hot={hot && Boolean(row?.buy)} left={buyLeft} price={buyPx} />
        <Orb label="BÁN" tone="sell" hot={live} left={sellLeft} price={sellPx} />
      </div>
      <div key={row ? row.bps.toFixed(1) : "wait"} className={`text-right font-mono text-sm ${bps > GAP ? "text-[#12815c]" : "text-[#172033]"}`} style={{ animation: "num-pop .35s ease" }}>
        {row ? (row.stale ? "lệch" : `${bps.toFixed(0)} bps`) : error ? "lỗi" : "…"}
      </div>
    </div>
  );
}

function Orb({ label, tone, hot, left, price }: { label: string; tone: "buy" | "sell"; hot: boolean; left: number; price: number }) {
  const color = tone === "buy" ? "#2ee59d" : "#7aa2ff";
  return (
    <div className="absolute top-1/2 w-14 -translate-x-1/2 -translate-y-1/2 text-center" style={{ left: `${left}%`, transition: "left .6s ease" }}>
      <div className="relative mx-auto h-8 w-8">
        <span className="absolute inset-0 rounded-full blur-[5px]" style={{ background: color, animation: hot ? "q-beat .4s ease-in-out infinite" : "q-beat 2.6s ease-in-out infinite" }} />
        <span className="absolute inset-0.5 rounded-full border" style={{ borderColor: color, animation: "q-spin 5s linear infinite" }} />
        <span className="absolute inset-1.5 rounded-full" style={{ background: `radial-gradient(circle at 32% 30%, #fff, ${color} 46%, #172033 78%)` }} />
      </div>
      <div key={price.toFixed(6)} className="text-[9px] leading-none text-[#5d6b80]" style={{ animation: "num-pop .35s ease" }}>
        {label} {price ? shortPx(price) : ""}
      </div>
    </div>
  );
}

function Venue({ name, ms, tone, hot }: { name: string; ms: number; tone: "buy" | "sell"; hot: boolean }) {
  const color = tone === "buy" ? "#2ee59d" : "#7aa2ff";
  return (
    <div className="text-center">
      <div className="relative mx-auto h-10 w-10">
        <span className="absolute inset-0 rounded-full blur-sm" style={{ background: color, animation: hot ? "q-beat .7s ease-in-out infinite" : "q-beat 2.8s ease-in-out infinite" }} />
        <span className="absolute inset-1 rounded-full" style={{ background: `radial-gradient(circle at 30% 30%, #fff, ${color} 50%, #172033)` }} />
      </div>
      <div className="mt-1 text-xs">{name}</div>
      <div className="text-[10px] text-[#8b95a5]">{ms ? `${ms} ms` : "…"}</div>
    </div>
  );
}

function Spark({ points }: { points: number[] }) {
  if (points.length < 2) return <div className="mt-4 h-12" />;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const line = points
    .map((point, index) => {
      const x = (index / (points.length - 1)) * 320;
      const y = 36 - ((point - min) / span) * 28;
      return `${index ? "L" : "M"}${x},${y}`;
    })
    .join(" ");
  return (
    <svg viewBox="0 0 320 44" className="mt-3 h-12 w-full">
      <path d={line} fill="none" stroke="#4d8dff" strokeWidth="2.5" />
    </svg>
  );
}

function Ring({ rate }: { rate: number }) {
  const radius = 28;
  const circ = 2 * Math.PI * radius;
  return (
    <svg viewBox="0 0 72 72" className="h-20 w-20">
      <circle cx="36" cy="36" r={radius} fill="none" stroke="#e8eef6" strokeWidth="8" />
      <circle cx="36" cy="36" r={radius} fill="none" stroke="#12815c" strokeWidth="8" strokeDasharray={`${(rate / 100) * circ} ${circ}`} strokeLinecap="round" transform="rotate(-90 36 36)" />
      <text x="36" y="40" textAnchor="middle" fontSize="14" fill="#172033">
        {rate}%
      </text>
    </svg>
  );
}

function usdParts(value: number): string {
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function shortPx(value: number): string {
  if (value >= 1000) return value.toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (value >= 1) return value.toFixed(2);
  return value.toPrecision(3);
}

function trimNum(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function loadSaved(): { selected: string[]; sizeX: number; leverage: number; locked: boolean; cash: number; wins: number; losses: number; coolUntil: number } {
  const empty = { selected: [] as string[], sizeX: 1, leverage: 1, locked: false, cash: 10_000, wins: 0, losses: 0, coolUntil: 0 };
  if (typeof window === "undefined") return empty;
  try {
    const raw = JSON.parse(localStorage.getItem("honamduy-spread") || "null") as Partial<typeof empty> | null;
    if (!raw) return empty;
    return {
      selected: Array.isArray(raw.selected) ? raw.selected.filter((item) => typeof item === "string").slice(0, 12) : [],
      sizeX: typeof raw.sizeX === "number" && raw.sizeX > 0 && raw.sizeX <= SIZE_WALL ? raw.sizeX : 1,
      leverage: typeof raw.leverage === "number" && raw.leverage > 0 && raw.leverage <= LEV_WALL ? raw.leverage : 1,
      locked: Boolean(raw.locked),
      cash: typeof raw.cash === "number" ? raw.cash : 10_000,
      wins: typeof raw.wins === "number" ? raw.wins : 0,
      losses: typeof raw.losses === "number" ? raw.losses : 0,
      coolUntil: typeof raw.coolUntil === "number" ? raw.coolUntil : 0,
    };
  } catch {
    return empty;
  }
}
