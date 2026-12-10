import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  adxSeries,
  analyze,
  atrSeries,
  bollingerSeries,
  emaSeries,
  heikinAshi,
  lastNumber,
  macdSeries,
  obvSeries,
  rsiSeries,
  smaSeries,
  stochRsiSeries,
  swings,
  volumeProfile,
  vwapSeries,
  type Analysis,
} from "@/lib/chart-math";
import { pct, px } from "@/lib/format";
import type { Bar, Candle } from "@/lib/market-api";

const BARS: Bar[] = ["1m", "5m", "15m", "30m", "1H", "4H", "1D", "1W", "1M"];
const BAR_MS: Record<Bar, number> = { "1m": 60_000, "5m": 300_000, "15m": 900_000, "30m": 1_800_000, "1H": 3_600_000, "4H": 14_400_000, "1D": 86_400_000, "1W": 604_800_000, "1M": 2_592_000_000 };

type Tool = "cursor" | "trend" | "hline" | "zone" | "fib" | "channel" | "range" | "text";
type Point = { t: number; price: number };
type Drawing =
  | { id: string; kind: "hline"; price: number }
  | { id: string; kind: "trend" | "zone" | "fib" | "range"; a: Point; b: Point }
  | { id: string; kind: "channel"; a: Point; b: Point }
  | { id: string; kind: "text"; at: Point; text: string };

type Alert = { id: string; title: string; kind: "above" | "below" | "rsi"; level: number; paused: boolean };

type Flags = {
  ema20: boolean;
  ema50: boolean;
  ema100: boolean;
  ema200: boolean;
  sma: boolean;
  bb: boolean;
  vwap: boolean;
  volume: boolean;
  profile: boolean;
  rsi: boolean;
  macd: boolean;
  stoch: boolean;
  adx: boolean;
  obv: boolean;
};

const DEFAULT_FLAGS: Flags = {
  ema20: true,
  ema50: false,
  ema100: false,
  ema200: false,
  sma: false,
  bb: false,
  vwap: false,
  volume: true,
  profile: false,
  rsi: false,
  macd: false,
  stoch: false,
  adx: false,
  obv: false,
};

export function AdvancedChart({
  title,
  venue,
  marketKind,
  candles,
  loading,
  error,
  updatedAt,
  bar,
  onBar,
  onRetry,
  priceText = px,
  change24h,
  paper,
  compare,
}: {
  title: string;
  venue: string;
  marketKind: string;
  candles: Candle[];
  loading: boolean;
  error: string;
  updatedAt: number | null;
  bar: Bar;
  onBar: (bar: Bar) => void;
  onRetry: () => void;
  priceText?: (n: number) => string;
  change24h?: number | null;
  paper?: { cash: number; submit: (side: "buy" | "sell", quote: number) => string | null } | null;
  compare?: Analysis | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<"candle" | "line" | "area" | "heikin">("candle");
  const [flags, setFlags] = useState<Flags>(DEFAULT_FLAGS);
  const [smaPeriod, setSmaPeriod] = useState(20);
  const [rsiPeriod, setRsiPeriod] = useState(14);
  const [tool, setTool] = useState<Tool>("cursor");
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [hiddenDraw, setHiddenDraw] = useState(false);
  const [draft, setDraft] = useState<Point | null>(null);
  const [note, setNote] = useState("");
  const [hover, setHover] = useState<number | null>(null);
  const [span, setSpan] = useState(80);
  const [from, setFrom] = useState(0);
  const [aiOn, setAiOn] = useState(true);
  const [swingsOn, setSwingsOn] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [fired, setFired] = useState<string[]>([]);
  const [alertKind, setAlertKind] = useState<Alert["kind"]>("above");
  const [alertLevel, setAlertLevel] = useState("");
  const [orderQuote, setOrderQuote] = useState("100");
  const [stop, setStop] = useState("");
  const [take, setTake] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const drag = useRef<{ x: number; from: number } | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`honamduy-draw:${title}`);
      setDrawings(raw ? (JSON.parse(raw) as Drawing[]) : []);
      const saved = window.localStorage.getItem("honamduy-alerts");
      setAlerts(saved ? (JSON.parse(saved) as Alert[]).filter((item) => item.title === title) : []);
    } catch {
      setDrawings([]);
      setAlerts([]);
    }
    setFrom(0);
    setSpan(80);
  }, [title]);

  function saveDrawings(next: Drawing[] | ((rows: Drawing[]) => Drawing[])) {
    setDrawings((rows) => {
      const value = typeof next === "function" ? next(rows) : next;
      window.localStorage.setItem(`honamduy-draw:${title}`, JSON.stringify(value));
      return value;
    });
  }

  function saveAlerts(next: Alert[] | ((rows: Alert[]) => Alert[])) {
    setAlerts((rows) => {
      const value = typeof next === "function" ? next(rows) : next;
      const saved = window.localStorage.getItem("honamduy-alerts");
      const others = saved ? (JSON.parse(saved) as Alert[]).filter((item) => item.title !== title) : [];
      window.localStorage.setItem("honamduy-alerts", JSON.stringify([...others, ...value]));
      return value;
    });
  }

  const view = useMemo(() => {
    const count = Math.min(span, Math.max(candles.length, 1));
    const start = Math.max(0, Math.min(from || candles.length - count, candles.length - count));
    return { start, rows: candles.slice(start, start + count) };
  }, [candles, from, span]);

  const series = kind === "heikin" ? heikinAshi(candles) : candles;
  const shown = series.slice(view.start, view.start + view.rows.length);
  const closes = candles.map((c) => c.c);
  const ema20 = flags.ema20 ? emaSeries(closes, 20) : [];
  const ema50 = flags.ema50 ? emaSeries(closes, 50) : [];
  const ema100 = flags.ema100 ? emaSeries(closes, 100) : [];
  const ema200 = flags.ema200 ? emaSeries(closes, 200) : [];
  const sma = flags.sma ? smaSeries(closes, Math.max(2, smaPeriod)) : [];
  const bands = flags.bb ? bollingerSeries(closes, 20, 2) : null;
  const vwap = flags.vwap ? vwapSeries(candles) : [];
  const rsi = flags.rsi ? rsiSeries(closes, Math.max(2, rsiPeriod)) : [];
  const macd = flags.macd ? macdSeries(closes) : null;
  const stoch = flags.stoch ? stochRsiSeries(closes, 14) : null;
  const adx = flags.adx ? adxSeries(candles, 14) : [];
  const obv = flags.obv ? obvSeries(candles) : [];
  const atr = atrSeries(candles, 14);
  const profile = flags.profile ? volumeProfile(view.rows.length ? candles.slice(view.start, view.start + view.rows.length) : [], 12) : [];
  const study = useMemo(() => analyze(candles, bar), [bar, candles]);
  const swingMarks = swingsOn ? swings(candles) : [];
  const last = candles[candles.length - 1];
  const forming = last ? Date.now() < last.t + BAR_MS[bar] : false;
  const windowHigh = shown.length ? Math.max(...shown.map((c) => c.h)) : 0;
  const windowLow = shown.length ? Math.min(...shown.map((c) => c.l)) : 0;
  const windowVolume = shown.reduce((sum, c) => sum + (c.v || 0), 0);

  useEffect(() => {
    if (!last) return;
    const rsiNow = lastNumber(rsiSeries(candles.map((c) => c.c), 14));
    const hits = alerts
      .filter((item) => !item.paused)
      .flatMap((item) => {
        if (item.kind === "above" && last.c >= item.level) return [`${title} chạm trên ${priceText(item.level)}`];
        if (item.kind === "below" && last.c <= item.level) return [`${title} chạm dưới ${priceText(item.level)}`];
        if (item.kind === "rsi" && rsiNow != null && rsiNow >= item.level) return [`RSI ${title} vượt ${item.level}`];
        return [];
      });
    setFired(hits);
  }, [alerts, candles, last, priceText, title]);

  const width = 960;
  const priceH = 280;
  const padL = 12;
  const padR = 78;
  const padY = 16;
  const slot = shown.length ? (width - padL - padR) / shown.length : 1;
  const prices = shown.flatMap((c) => [c.h, c.l]);
  for (const line of [ema20, ema50, ema100, ema200, sma, vwap, bands?.up ?? [], bands?.lo ?? []]) {
    for (let i = 0; i < shown.length; i++) {
      const n = line[view.start + i];
      if (n != null) prices.push(n);
    }
  }
  const max = prices.length ? Math.max(...prices) : 1;
  const min = prices.length ? Math.min(...prices) : 0;
  const range = max - min || 1;
  const y = (value: number) => padY + ((max - value) / range) * (priceH - padY * 2);
  const x = (index: number) => padL + index * slot + slot / 2;

  function linePath(line: (number | null)[]) {
    let d = "";
    shown.forEach((_, i) => {
      const n = line[view.start + i];
      if (n == null) return;
      d += `${d ? "L" : "M"}${x(i)},${y(n)} `;
    });
    return d;
  }

  function place(event: ReactPointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const localX = ((event.clientX - rect.left) / rect.width) * width;
    const localY = ((event.clientY - rect.top) / rect.height) * priceH;
    const index = Math.max(0, Math.min(shown.length - 1, Math.floor((localX - padL) / slot)));
    const price = max - ((localY - padY) / (priceH - padY * 2)) * range;
    return { index, price };
  }

  function onPointer(event: ReactPointerEvent<SVGSVGElement>) {
    if (!shown.length || tool !== "cursor") return;
    setHover(place(event).index);
  }

  function onClickChart(event: ReactPointerEvent<SVGSVGElement>) {
    if (!shown.length || tool === "cursor") return;
    const hit = place(event);
    const candle = shown[hit.index];
    if (!candle) return;
    const point = { t: candle.t, price: hit.price };
    if (tool === "hline") {
      saveDrawings((rows) => [...rows, { id: crypto.randomUUID(), kind: "hline", price: hit.price }]);
      return;
    }
    if (tool === "text") {
      if (!note.trim()) return;
      saveDrawings((rows) => [...rows, { id: crypto.randomUUID(), kind: "text", at: point, text: note.trim() }]);
      return;
    }
    if (!draft) {
      setDraft(point);
      return;
    }
    const kindName = tool === "channel" ? "channel" : tool;
    saveDrawings((rows) => [...rows, { id: crypto.randomUUID(), kind: kindName, a: draft, b: point } as Drawing]);
    setDraft(null);
  }

  const oscillator = flags.rsi ? "rsi" : flags.macd ? "macd" : flags.stoch ? "stoch" : flags.adx ? "adx" : flags.obv ? "obv" : "";
  const hoverCandle = hover == null ? last : shown[hover];
  const entry = last?.c ?? 0;
  const stopN = Number(stop);
  const takeN = Number(take);
  const reward = entry && stopN > 0 && takeN > 0 ? Math.abs(takeN - entry) / Math.abs(entry - stopN) : null;

  return (
    <section className="rounded-xl border border-border bg-surface" ref={box}>
      <header className="flex flex-col gap-3 border-b border-border p-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium tracking-wide text-subtle uppercase">{marketKind}</p>
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="text-xs text-subtle">
              {venue}. {error ? "Mất kết nối." : loading ? "Đang tải." : candles.length ? "Đã kết nối." : "Không có nến."}{" "}
              {updatedAt ? `Cập nhật ${new Date(updatedAt).toLocaleString("vi-VN")}.` : ""} Giờ nến hiển thị theo máy bạn.
            </p>
          </div>
          <div className="text-right">
            <div className="font-mono text-2xl tabular-nums">{last ? priceText(last.c) : "—"}</div>
            <div className={change24h == null ? "text-xs text-subtle" : change24h >= 0 ? "text-xs text-up" : "text-xs text-down"}>
              {change24h == null ? "Không có biến động 24 giờ từ nguồn này." : `24 giờ ${pct(change24h)}`}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted">
          <span>Cao cửa sổ {shown.length ? priceText(windowHigh) : "—"}</span>
          <span>Thấp cửa sổ {shown.length ? priceText(windowLow) : "—"}</span>
          <span>Khối lượng cửa sổ {windowVolume ? windowVolume.toLocaleString("en-US", { maximumFractionDigits: 0 }) : "—"}</span>
          <span>{forming ? "Nến cuối đang hình thành." : "Nến cuối đã đóng."}</span>
          <span>ATR 14 {lastNumber(atr) == null ? "—" : priceText(lastNumber(atr) as number)}</span>
        </div>
        <div className="flex gap-1 overflow-x-auto">
          {BARS.map((item) => (
            <button key={item} type="button" className={item === bar ? "h-10 shrink-0 rounded-md bg-surface-2 px-3 text-sm font-medium" : "h-10 shrink-0 rounded-md px-3 text-sm text-muted"} onClick={() => onBar(item)}>
              {item}
            </button>
          ))}
        </div>
      </header>
      {error ? (
        <div className="flex items-center justify-between gap-3 px-3 py-3 text-sm text-down">
          <span>{error}</span>
          <button type="button" className="h-10 rounded-md border border-border px-3 text-fg" onClick={onRetry}>
            Thử lại
          </button>
        </div>
      ) : null}
      {loading && candles.length === 0 ? <p className="px-3 py-10 text-sm text-muted">Đang tải nến…</p> : null}
      {!loading && !error && candles.length === 0 ? <p className="px-3 py-10 text-sm text-muted">Nguồn không có nến cho mã này.</p> : null}
      {shown.length > 0 ? (
        <div className="px-2 pt-2">
          <svg
            viewBox={`0 0 ${width} ${priceH}`}
            className="h-72 w-full touch-none"
            role="img"
            aria-label={`Biểu đồ ${title}`}
            onPointerMove={onPointer}
            onPointerDown={(event) => {
              if (tool !== "cursor") return;
              drag.current = { x: event.clientX, from: view.start };
            }}
            onPointerUp={(event) => {
              if (tool === "cursor" && drag.current && Math.abs(event.clientX - drag.current.x) > 8) {
                const shift = Math.round((drag.current.x - event.clientX) / 12);
                setFrom(Math.max(0, drag.current.from + shift));
              } else onClickChart(event);
              drag.current = null;
            }}
            onPointerLeave={() => setHover(null)}
          >
            {[max, (max + min) / 2, min].map((level) => (
              <g key={level}>
                <line x1={padL} x2={width - padR} y1={y(level)} y2={y(level)} stroke="var(--color-border)" />
                <text x={width - padR + 6} y={y(level) + 4} fill="currentColor" fontSize="11">
                  {priceText(level)}
                </text>
              </g>
            ))}
            {last ? <line x1={padL} x2={width - padR} y1={y(last.c)} y2={y(last.c)} stroke="#25C79A" strokeDasharray="4 3" /> : null}
            {shown[0] ? <line x1={padL} x2={width - padR} y1={y(shown[0].o)} y2={y(shown[0].o)} stroke="var(--color-subtle)" strokeDasharray="2 4" /> : null}
            {kind === "candle" || kind === "heikin"
              ? shown.map((c, i) => {
                  const up = c.c >= c.o;
                  const color = up ? "var(--color-up)" : "var(--color-down)";
                  const top = y(Math.max(c.o, c.c));
                  const bot = y(Math.min(c.o, c.c));
                  return (
                    <g key={c.t}>
                      <line x1={x(i)} x2={x(i)} y1={y(c.h)} y2={y(c.l)} stroke={color} />
                      <rect x={x(i) - Math.max(slot * 0.28, 1.2)} y={top} width={Math.max(slot * 0.56, 2.4)} height={Math.max(bot - top, 1)} fill={color} />
                    </g>
                  );
                })
              : null}
            {kind === "line" || kind === "area" ? <path d={shown.map((c, i) => `${i ? "L" : "M"}${x(i)},${y(c.c)}`).join(" ")} fill="none" stroke="#25C79A" strokeWidth="2" /> : null}
            {kind === "area" ? <path d={`${shown.map((c, i) => `${i ? "L" : "M"}${x(i)},${y(c.c)}`).join(" ")} L${x(shown.length - 1)},${priceH - padY} L${x(0)},${priceH - padY} Z`} fill="#25C79A" opacity="0.15" /> : null}
            {flags.ema20 ? <path d={linePath(ema20)} fill="none" stroke="#25C79A" strokeWidth="1.4" /> : null}
            {flags.ema50 ? <path d={linePath(ema50)} fill="none" stroke="#7aa2ff" strokeWidth="1.4" /> : null}
            {flags.ema100 ? <path d={linePath(ema100)} fill="none" stroke="#d4a017" strokeWidth="1.2" /> : null}
            {flags.ema200 ? <path d={linePath(ema200)} fill="none" stroke="#c2414a" strokeWidth="1.2" /> : null}
            {flags.sma ? <path d={linePath(sma)} fill="none" stroke="currentColor" strokeWidth="1.2" /> : null}
            {bands ? (
              <>
                <path d={linePath(bands.up)} fill="none" stroke="var(--color-subtle)" />
                <path d={linePath(bands.lo)} fill="none" stroke="var(--color-subtle)" />
              </>
            ) : null}
            {flags.vwap ? <path d={linePath(vwap)} fill="none" stroke="#25C79A" strokeDasharray="2 2" /> : null}
            {!hiddenDraw
              ? drawings.map((item) => {
                  if (item.kind === "hline") return <line key={item.id} x1={padL} x2={width - padR} y1={y(item.price)} y2={y(item.price)} stroke="#d4a017" />;
                  if (item.kind === "text") {
                    const i = Math.max(0, shown.findIndex((c) => c.t >= item.at.t));
                    return (
                      <text key={item.id} x={x(i)} y={y(item.at.price)} fill="currentColor" fontSize="12">
                        {item.text}
                      </text>
                    );
                  }
                  const ia = Math.max(0, shown.findIndex((c) => c.t >= item.a.t));
                  const ib = Math.max(0, shown.findIndex((c) => c.t >= item.b.t));
                  if (item.kind === "zone" || item.kind === "range") {
                    return <rect key={item.id} x={Math.min(x(ia), x(ib))} y={Math.min(y(item.a.price), y(item.b.price))} width={Math.abs(x(ib) - x(ia)) || 2} height={Math.abs(y(item.b.price) - y(item.a.price)) || 2} fill="#25C79A" opacity="0.15" />;
                  }
                  if (item.kind === "fib") {
                    return [0, 0.382, 0.5, 0.618, 1].map((level) => {
                      const price = item.a.price + (item.b.price - item.a.price) * level;
                      return <line key={level} x1={padL} x2={width - padR} y1={y(price)} y2={y(price)} stroke="#7aa2ff" strokeDasharray="3 3" />;
                    });
                  }
                  if (item.kind === "channel") {
                    const gap = range * 0.08;
                    return (
                      <g key={item.id}>
                        <line x1={x(ia)} x2={x(ib)} y1={y(item.a.price)} y2={y(item.b.price)} stroke="#d4a017" />
                        <line x1={x(ia)} x2={x(ib)} y1={y(item.a.price + gap)} y2={y(item.b.price + gap)} stroke="#d4a017" />
                      </g>
                    );
                  }
                  return <line key={item.id} x1={x(ia)} x2={x(ib)} y1={y(item.a.price)} y2={y(item.b.price)} stroke="#d4a017" />;
                })
              : null}
            {aiOn
              ? [...study.support, ...study.resistance].map((price) => <line key={price} x1={padL} x2={width - padR} y1={y(price)} y2={y(price)} stroke="#25C79A" strokeDasharray="1 4" />)
              : null}
            {swingMarks.map((mark) => {
              const i = mark.index - view.start;
              if (i < 0 || i >= shown.length) return null;
              return <circle key={`${mark.kind}${mark.index}`} cx={x(i)} cy={y(mark.price)} r="3" fill={mark.kind === "high" ? "var(--color-down)" : "var(--color-up)"} />;
            })}
            {hover != null && shown[hover] ? <line x1={x(hover)} x2={x(hover)} y1={padY} y2={priceH - padY} stroke="var(--color-subtle)" /> : null}
          </svg>
          {flags.volume ? (
            <VolumeBars candles={shown} />
          ) : null}
          {oscillator ? <Oscillator name={oscillator} candles={shown} start={view.start} rsi={rsi} macd={macd} stoch={stoch} adx={adx} obv={obv} /> : null}
          {hoverCandle ? (
            <p className="px-2 py-2 font-mono text-xs text-muted">
              {new Date(hoverCandle.t).toLocaleString("vi-VN")} · O {priceText(hoverCandle.o)} H {priceText(hoverCandle.h)} L {priceText(hoverCandle.l)} C {priceText(hoverCandle.c)} V {hoverCandle.v.toLocaleString("en-US", { maximumFractionDigits: 0 })}
              {kind === "heikin" ? " · Heikin Ashi, không phải giá khớp." : " · Giá nến thật."}
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2 border-t border-border p-3">
        <button type="button" className="h-10 rounded-md border border-border px-3 text-sm" onClick={() => setSpan((n) => Math.max(20, n - 20))}>
          Phóng to
        </button>
        <button type="button" className="h-10 rounded-md border border-border px-3 text-sm" onClick={() => setSpan((n) => Math.min(200, n + 20))}>
          Thu nhỏ
        </button>
        <button type="button" className="h-10 rounded-md border border-border px-3 text-sm" onClick={() => { setSpan(80); setFrom(0); }}>
          Vừa khung
        </button>
        <button type="button" className="h-10 rounded-md border border-border px-3 text-sm" onClick={() => void box.current?.requestFullscreen?.()}>
          Toàn màn hình
        </button>
        {(["candle", "line", "area", "heikin"] as const).map((item) => (
          <button key={item} type="button" className={kind === item ? "h-10 rounded-md bg-surface-2 px-3 text-sm" : "h-10 rounded-md px-3 text-sm text-muted"} onClick={() => setKind(item)}>
            {item === "candle" ? "Nến" : item === "line" ? "Đường" : item === "area" ? "Vùng" : "Heikin"}
          </button>
        ))}
      </div>
      <div className="grid gap-4 border-t border-border p-3 lg:grid-cols-[220px_minmax(0,1fr)]">
        <div className="flex flex-col gap-1">
          {(
            [
              ["cursor", "Con trỏ"],
              ["trend", "Xu hướng"],
              ["hline", "Đường ngang"],
              ["zone", "Vùng"],
              ["fib", "Fibonacci"],
              ["channel", "Kênh"],
              ["range", "Khoảng giá"],
              ["text", "Chữ"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" className={tool === id ? "h-10 rounded-md bg-surface-2 px-3 text-left text-sm" : "h-10 rounded-md px-3 text-left text-sm text-muted"} onClick={() => { setTool(id); setDraft(null); }}>
              {label}
            </button>
          ))}
          <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Nội dung chữ" className="h-10 rounded-md border border-border bg-bg px-3 text-sm" />
          <button type="button" className="h-10 rounded-md border border-border px-3 text-sm" onClick={() => setHiddenDraw((value) => !value)}>
            {hiddenDraw ? "Hiện nét vẽ" : "Ẩn nét vẽ"}
          </button>
          <button type="button" className="h-10 rounded-md border border-border px-3 text-sm" onClick={() => saveDrawings((rows) => rows.slice(0, -1))}>
            Xóa nét cuối
          </button>
          <button type="button" className="h-10 rounded-md border border-border px-3 text-sm" onClick={() => setSwingsOn((value) => !value)}>
            {swingsOn ? "Ẩn swing" : "Đánh dấu swing"}
          </button>
          <p className="text-xs text-subtle">Nét vẽ lưu trên máy này. Kéo trên biểu đồ để kéo khung. Chưa kéo được một nét đã vẽ; xóa rồi vẽ lại.</p>
        </div>
        <div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["ema20", "EMA 20"],
                ["ema50", "EMA 50"],
                ["ema100", "EMA 100"],
                ["ema200", "EMA 200"],
                ["sma", "SMA"],
                ["bb", "Bollinger"],
                ["vwap", "VWAP"],
                ["volume", "Volume"],
                ["profile", "Volume profile"],
                ["rsi", "RSI"],
                ["macd", "MACD"],
                ["stoch", "Stoch RSI"],
                ["adx", "ADX"],
                ["obv", "OBV"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" className={flags[id] ? "h-10 rounded-md bg-surface-2 px-3 text-sm" : "h-10 rounded-md border border-border px-3 text-sm text-muted"} onClick={() => setFlags((current) => ({ ...current, [id]: !current[id] }))}>
                {label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            <label>
              SMA
              <input type="number" min={2} max={200} value={smaPeriod} onChange={(event) => setSmaPeriod(Number(event.target.value))} className="ml-2 h-10 w-20 rounded-md border border-border bg-bg px-2" />
            </label>
            <label>
              RSI
              <input type="number" min={2} max={50} value={rsiPeriod} onChange={(event) => setRsiPeriod(Number(event.target.value))} className="ml-2 h-10 w-20 rounded-md border border-border bg-bg px-2" />
            </label>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-subtle">
            EMA/SMA làm mượt giá. RSI và Stochastic RSI đo quá mua quá bán. MACD là hiệu EMA 12 và 26. ADX đo sức xu hướng. Bollinger là độ lệch quanh SMA 20. VWAP cộng dồn trên cửa sổ đang tải, không reset theo phiên. OBV cộng trừ khối lượng theo chiều nến. Volume profile gom khối lượng theo vùng giá của phần đang xem.
          </p>
          {flags.profile && profile.every((row) => row.volume === 0) ? <p className="mt-2 text-sm text-muted">Chưa đủ khối lượng cho volume profile.</p> : null}
          {profile.some((row) => row.volume > 0) ? (
            <ul className="mt-2 grid grid-cols-2 gap-1 text-xs sm:grid-cols-4">
              {profile.filter((row) => row.volume > 0).map((row) => (
                <li key={row.price} className="font-mono text-muted">
                  {priceText(row.price)} · {row.volume.toLocaleString("en-US", { maximumFractionDigits: 0 })}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
      <div className="grid gap-4 border-t border-border p-3 lg:grid-cols-2">
        <Study title="Nhận định theo quy tắc" study={study} extra={compare} aiOn={aiOn} onToggle={() => setAiOn((value) => !value)} />
        <div>
          <h3 className="text-sm font-medium">Dự báo giá</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">Chưa có dự báo. Chưa có mô hình được xây dựng và kiểm định cho mốc 1 giờ, 4 giờ, 24 giờ hay 7 ngày, nên không vẽ đường giá tương lai.</p>
          <h3 className="mt-4 text-sm font-medium">Dữ liệu chưa gắn</h3>
          <p className="mt-2 text-sm text-muted">Chưa có sổ lệnh, chênh lệch bid/ask, funding, open interest hay thanh lý. Nến lấy từ một nguồn, ghi ở đầu biểu đồ, không trộn sàn.</p>
        </div>
      </div>
      <div className="grid gap-4 border-t border-border p-3 lg:grid-cols-2">
        <div>
          <h3 className="text-sm font-medium">Cảnh báo trên trang</h3>
          <p className="mt-1 text-xs text-subtle">Không gửi thông báo đẩy. Chỉ hiện khi trang này đang mở.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <select value={alertKind} onChange={(event) => setAlertKind(event.target.value as Alert["kind"])} className="h-10 rounded-md border border-border bg-bg px-2 text-sm">
              <option value="above">Giá vượt</option>
              <option value="below">Giá thủng</option>
              <option value="rsi">RSI vượt</option>
            </select>
            <input value={alertLevel} onChange={(event) => setAlertLevel(event.target.value)} placeholder="Mức" className="h-10 w-28 rounded-md border border-border bg-bg px-2 text-sm" />
            <button
              type="button"
              className="h-10 rounded-md bg-accent px-3 text-sm text-accent-fg"
              onClick={() => {
                const level = Number(alertLevel);
                if (!(level > 0)) return;
                saveAlerts((rows) => [...rows, { id: crypto.randomUUID(), title, kind: alertKind, level, paused: false }]);
                setAlertLevel("");
              }}
            >
              Thêm
            </button>
          </div>
          {fired.map((item) => (
            <p key={item} className="mt-2 text-sm text-down">
              {item}
            </p>
          ))}
          <ul className="mt-2 space-y-1 text-sm">
            {alerts.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2">
                <span>
                  {item.kind} {item.level} {item.paused ? "· tạm dừng" : ""}
                </span>
                <span className="flex gap-2">
                  <button type="button" className="underline" onClick={() => saveAlerts((rows) => rows.map((row) => (row.id === item.id ? { ...row, paused: !row.paused } : row)))}>
                    {item.paused ? "Bật" : "Dừng"}
                  </button>
                  <button type="button" className="underline" onClick={() => saveAlerts((rows) => rows.filter((row) => row.id !== item.id))}>
                    Xóa
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
        {paper ? (
          <div>
            <h3 className="text-sm font-medium">Lệnh giấy từ biểu đồ</h3>
            <p className="mt-1 text-xs text-subtle">Khớp theo giá nến cuối, phí 0,10%. Stop và chốt chỉ là mốc, không tự khớp. Không gửi lệnh thật.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <input value={orderQuote} onChange={(event) => setOrderQuote(event.target.value)} aria-label="USDT" className="h-10 w-24 rounded-md border border-border bg-bg px-2 text-sm" />
              <input value={stop} onChange={(event) => setStop(event.target.value)} placeholder="Stop" className="h-10 w-24 rounded-md border border-border bg-bg px-2 text-sm" />
              <input value={take} onChange={(event) => setTake(event.target.value)} placeholder="Chốt" className="h-10 w-24 rounded-md border border-border bg-bg px-2 text-sm" />
            </div>
            <p className="mt-2 font-mono text-xs text-muted">
              Vào {entry ? priceText(entry) : "—"} · USDT còn {paper.cash.toLocaleString("en-US")} · Rủi ro/lợi nhuận {reward == null || !Number.isFinite(reward) ? "—" : reward.toFixed(2)}
            </p>
            <div className="mt-2 flex gap-2">
              <button type="button" className="h-10 rounded-md bg-accent px-3 text-sm text-accent-fg" onClick={() => setOrderNote(paper.submit("buy", Number(orderQuote)) ?? "Đã ghi lệnh mua giấy.")}>
                Mua giấy
              </button>
              <button type="button" className="h-10 rounded-md border border-border px-3 text-sm" onClick={() => setOrderNote(paper.submit("sell", Number(orderQuote)) ?? "Đã ghi lệnh bán giấy.")}>
                Bán giấy
              </button>
            </div>
            {orderNote ? <p className="mt-2 text-sm">{orderNote}</p> : null}
          </div>
        ) : (
          <p className="text-sm text-muted">Phòng lab giấy chỉ khớp coin USDT. Mã này không tạo lệnh từ biểu đồ.</p>
        )}
      </div>
    </section>
  );
}

function Study({ title, study, extra, aiOn, onToggle }: { title: string; study: Analysis; extra?: Analysis | null; aiOn: boolean; onToggle: () => void }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{title}</h3>
        <button type="button" className="h-10 rounded-md border border-border px-3 text-sm" onClick={onToggle}>
          {aiOn ? "Ẩn lớp nhận định" : "Hiện lớp nhận định"}
        </button>
      </div>
      <p className="mt-2 text-sm">Xu hướng khung này: {study.trend}.</p>
      <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-muted">
        {study.reasons.map((item) => (
          <li key={item}>{item}</li>
        ))}
        {study.patterns.map((item) => (
          <li key={item}>{item}</li>
        ))}
        <li>Hỗ trợ: {study.support.length ? study.support.map((n) => n.toPrecision(6)).join(", ") : "chưa thấy swing thấp."}</li>
        <li>Kháng cự: {study.resistance.length ? study.resistance.map((n) => n.toPrecision(6)).join(", ") : "chưa thấy swing cao."}</li>
        <li>Xác nhận: {study.confirm}</li>
        <li>Vô hiệu: {study.invalid}</li>
        {extra ? <li>Khung so sánh: {extra.trend}. {extra.reasons[0]}</li> : <li>Chưa tải được khung thời gian đối chiếu.</li>}
        <li>{study.limits}</li>
      </ul>
    </div>
  );
}

function VolumeBars({ candles }: { candles: Candle[] }) {
  const max = Math.max(...candles.map((c) => c.v), 1);
  return (
    <svg viewBox={`0 0 ${candles.length} 24`} className="h-12 w-full" aria-hidden="true">
      {candles.map((c, i) => (
        <rect key={c.t} x={i + 0.15} y={24 - (c.v / max) * 24} width={0.7} height={(c.v / max) * 24} fill={c.c >= c.o ? "var(--color-up)" : "var(--color-down)"} opacity="0.8" />
      ))}
    </svg>
  );
}

function Oscillator({
  name,
  candles,
  start,
  rsi,
  macd,
  stoch,
  adx,
  obv,
}: {
  name: string;
  candles: Candle[];
  start: number;
  rsi: (number | null)[];
  macd: { macd: (number | null)[]; signal: (number | null)[]; hist: (number | null)[] } | null;
  stoch: { k: (number | null)[]; d: (number | null)[] } | null;
  adx: (number | null)[];
  obv: number[];
}) {
  const values = candles.map((_, i) => {
    const index = start + i;
    if (name === "rsi") return rsi[index];
    if (name === "macd") return macd?.macd[index] ?? null;
    if (name === "stoch") return stoch?.k[index] ?? null;
    if (name === "adx") return adx[index];
    return obv[index] ?? null;
  });
  const nums = values.filter((n): n is number => n != null);
  const hi = Math.max(...nums, 1);
  const lo = Math.min(...nums, 0);
  const span = hi - lo || 1;
  const d = values
    .map((n, i) => (n == null ? "" : `${i ? "L" : "M"}${i},${20 - ((n - lo) / span) * 20}`))
    .join(" ");
  return (
    <div className="px-2">
      <p className="text-xs text-subtle">{name.toUpperCase()} · cuối {nums.length ? nums[nums.length - 1].toFixed(2) : "—"}</p>
      <svg viewBox={`0 0 ${Math.max(candles.length - 1, 1)} 20`} className="h-16 w-full">
        <path d={d} fill="none" stroke="#25C79A" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}
