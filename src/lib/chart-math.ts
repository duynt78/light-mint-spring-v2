import type { Candle } from "@/lib/market-api";

export function smaSeries(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = Array(values.length).fill(null);
  if (period < 1) return out;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i] ?? 0;
    if (i >= period) sum -= values[i - period] ?? 0;
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function emaSeries(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = Array(values.length).fill(null);
  if (period < 1 || values.length < period) return out;
  let sum = 0;
  for (let i = 0; i < period; i++) sum += values[i] ?? 0;
  let prev = sum / period;
  out[period - 1] = prev;
  const k = 2 / (period + 1);
  for (let i = period; i < values.length; i++) {
    prev = (values[i] ?? 0) * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

export function rsiSeries(values: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = Array(values.length).fill(null);
  if (values.length <= period) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = (values[i] ?? 0) - (values[i - 1] ?? 0);
    if (diff >= 0) gain += diff;
    else loss -= diff;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < values.length; i++) {
    const diff = (values[i] ?? 0) - (values[i - 1] ?? 0);
    const g = diff > 0 ? diff : 0;
    const l = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + g) / period;
    avgLoss = (avgLoss * (period - 1) + l) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

export function macdSeries(values: number[]): { macd: (number | null)[]; signal: (number | null)[]; hist: (number | null)[] } {
  const fast = emaSeries(values, 12);
  const slow = emaSeries(values, 26);
  const macd = values.map((_, i) => (fast[i] == null || slow[i] == null ? null : (fast[i] as number) - (slow[i] as number)));
  const compact = macd.map((n) => n ?? 0);
  const start = macd.findIndex((n) => n != null);
  const signalRaw = emaSeries(start < 0 ? [] : compact.slice(start), 9);
  const signal: (number | null)[] = Array(values.length).fill(null);
  signalRaw.forEach((n, i) => {
    if (start >= 0) signal[start + i] = n;
  });
  const hist = macd.map((n, i) => (n == null || signal[i] == null ? null : n - (signal[i] as number)));
  return { macd, signal, hist };
}

export function stochRsiSeries(values: number[], period = 14): { k: (number | null)[]; d: (number | null)[] } {
  const rsi = rsiSeries(values, period);
  const raw: (number | null)[] = Array(values.length).fill(null);
  for (let i = 0; i < values.length; i++) {
    if (rsi[i] == null || i < period * 2) continue;
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = i - period + 1; j <= i; j++) {
      const n = rsi[j];
      if (n == null) continue;
      hi = Math.max(hi, n);
      lo = Math.min(lo, n);
    }
    raw[i] = hi === lo ? 50 : (((rsi[i] as number) - lo) / (hi - lo)) * 100;
  }
  const k = smaSeries(raw.map((n) => n ?? 0), 3).map((n, i) => (raw[i] == null || i < 2 ? null : n));
  const d = smaSeries(k.map((n) => n ?? 0), 3).map((n, i) => (k[i] == null ? null : n));
  return { k, d };
}

export function atrSeries(candles: Candle[], period = 14): (number | null)[] {
  const tr = candles.map((c, i) => {
    const prev = candles[i - 1]?.c ?? c.o;
    return Math.max(c.h - c.l, Math.abs(c.h - prev), Math.abs(c.l - prev));
  });
  return emaLikeWilder(tr, period);
}

function emaLikeWilder(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = Array(values.length).fill(null);
  if (values.length < period) return out;
  let sum = 0;
  for (let i = 0; i < period; i++) sum += values[i] ?? 0;
  let prev = sum / period;
  out[period - 1] = prev;
  for (let i = period; i < values.length; i++) {
    prev = (prev * (period - 1) + (values[i] ?? 0)) / period;
    out[i] = prev;
  }
  return out;
}

export function adxSeries(candles: Candle[], period = 14): (number | null)[] {
  const plus = Array(candles.length).fill(0);
  const minus = Array(candles.length).fill(0);
  const tr = Array(candles.length).fill(0);
  for (let i = 1; i < candles.length; i++) {
    const up = candles[i].h - candles[i - 1].h;
    const down = candles[i - 1].l - candles[i].l;
    plus[i] = up > down && up > 0 ? up : 0;
    minus[i] = down > up && down > 0 ? down : 0;
    const prev = candles[i - 1].c;
    tr[i] = Math.max(candles[i].h - candles[i].l, Math.abs(candles[i].h - prev), Math.abs(candles[i].l - prev));
  }
  const atr = emaLikeWilder(tr, period);
  const pSm = emaLikeWilder(plus, period);
  const mSm = emaLikeWilder(minus, period);
  const dx: number[] = candles.map((_, i) => {
    if (atr[i] == null || atr[i] === 0 || pSm[i] == null || mSm[i] == null) return 0;
    const pdi = ((pSm[i] as number) / (atr[i] as number)) * 100;
    const mdi = ((mSm[i] as number) / (atr[i] as number)) * 100;
    const sum = pdi + mdi;
    return sum === 0 ? 0 : (Math.abs(pdi - mdi) / sum) * 100;
  });
  return emaLikeWilder(dx, period);
}

export function bollingerSeries(values: number[], period = 20, mult = 2): { mid: (number | null)[]; up: (number | null)[]; lo: (number | null)[] } {
  const mid = smaSeries(values, period);
  const up: (number | null)[] = Array(values.length).fill(null);
  const lo: (number | null)[] = Array(values.length).fill(null);
  for (let i = period - 1; i < values.length; i++) {
    const center = mid[i];
    if (center == null) continue;
    let acc = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const d = (values[j] ?? 0) - center;
      acc += d * d;
    }
    const sd = Math.sqrt(acc / period);
    up[i] = center + mult * sd;
    lo[i] = center - mult * sd;
  }
  return { mid, up, lo };
}

export function vwapSeries(candles: Candle[]): (number | null)[] {
  let pv = 0;
  let vol = 0;
  return candles.map((c) => {
    const typical = (c.h + c.l + c.c) / 3;
    pv += typical * (c.v || 0);
    vol += c.v || 0;
    return vol > 0 ? pv / vol : null;
  });
}

export function obvSeries(candles: Candle[]): number[] {
  let acc = 0;
  return candles.map((c, i) => {
    const prev = candles[i - 1]?.c ?? c.o;
    if (c.c > prev) acc += c.v || 0;
    else if (c.c < prev) acc -= c.v || 0;
    return acc;
  });
}

export function heikinAshi(candles: Candle[]): Candle[] {
  const out: Candle[] = [];
  for (const c of candles) {
    const close = (c.o + c.h + c.l + c.c) / 4;
    const prev = out[out.length - 1];
    const open = prev ? (prev.o + prev.c) / 2 : (c.o + c.c) / 2;
    out.push({ t: c.t, o: open, c: close, h: Math.max(c.h, open, close), l: Math.min(c.l, open, close), v: c.v });
  }
  return out;
}

export function volumeProfile(candles: Candle[], bins = 12): { price: number; volume: number }[] {
  if (candles.length === 0) return [];
  const hi = Math.max(...candles.map((c) => c.h));
  const lo = Math.min(...candles.map((c) => c.l));
  const span = hi - lo || 1;
  const rows = Array.from({ length: bins }, (_, i) => ({ price: lo + ((i + 0.5) * span) / bins, volume: 0 }));
  for (const c of candles) {
    const mid = (c.h + c.l) / 2;
    const index = Math.min(bins - 1, Math.max(0, Math.floor(((mid - lo) / span) * bins)));
    rows[index].volume += c.v || 0;
  }
  return rows;
}

export type Swing = { index: number; price: number; kind: "high" | "low" };

export function swings(candles: Candle[]): Swing[] {
  const found: Swing[] = [];
  for (let i = 2; i < candles.length - 2; i++) {
    const h = candles[i].h;
    const l = candles[i].l;
    const high = h >= candles[i - 1].h && h >= candles[i - 2].h && h > candles[i + 1].h && h > candles[i + 2].h;
    const low = l <= candles[i - 1].l && l <= candles[i - 2].l && l < candles[i + 1].l && l < candles[i + 2].l;
    if (high) found.push({ index: i, price: h, kind: "high" });
    if (low) found.push({ index: i, price: l, kind: "low" });
  }
  return found;
}

export type Analysis = {
  trend: "tăng" | "giảm" | "đi ngang";
  reasons: string[];
  confirm: string;
  invalid: string;
  patterns: string[];
  support: number[];
  resistance: number[];
  limits: string;
};

export function analyze(candles: Candle[], label: string): Analysis {
  const limits = "Đây là quy tắc trên nến đã tải, không phải mô hình học máy và không phải xác suất đã kiểm định.";
  if (candles.length < 30) {
    return { trend: "đi ngang", reasons: [`${label}: chưa đủ 30 nến để nhận định.`], confirm: "Cần thêm nến đã đóng.", invalid: "Không đủ dữ liệu.", patterns: [], support: [], resistance: [], limits };
  }
  const closes = candles.map((c) => c.c);
  const ema20 = emaSeries(closes, 20);
  const ema50 = emaSeries(closes, 50);
  const last = candles.length - 1;
  const closed = Math.max(0, last - 1);
  const price = candles[closed].c;
  const e20 = ema20[closed];
  const e50 = ema50[closed];
  let trend: Analysis["trend"] = "đi ngang";
  if (e20 != null && e50 != null && price > e20 && e20 > e50) trend = "tăng";
  else if (e20 != null && e50 != null && price < e20 && e20 < e50) trend = "giảm";
  const points = swings(candles);
  const support = points.filter((p) => p.kind === "low").slice(-2).map((p) => p.price);
  const resistance = points.filter((p) => p.kind === "high").slice(-2).map((p) => p.price);
  const patterns = patternsOf(candles, closed);
  const priorHigh = Math.max(...candles.slice(Math.max(0, closed - 20), closed).map((c) => c.h));
  const broke = candles[closed].c > priorHigh;
  const reasons = [
    `${label}: giá đóng ${trend === "tăng" ? "trên" : trend === "giảm" ? "dưới" : "lẫn"} EMA 20 và EMA 50.`,
    broke ? `${label}: đóng cửa vượt đỉnh 20 nến trước.` : `${label}: chưa đóng cửa vượt đỉnh 20 nến trước.`,
  ];
  return {
    trend,
    reasons,
    confirm: "Cần một nến đã đóng cùng chiều và khối lượng không thấp hơn nến liền trước.",
    invalid: e50 == null ? "Chưa có EMA 50." : `Mất hiệu lực nếu một nến đóng cắt ngược qua EMA 50 (${e50.toPrecision(6)}).`,
    patterns,
    support,
    resistance,
    limits,
  };
}

function patternsOf(candles: Candle[], index: number): string[] {
  const c = candles[index];
  const prev = candles[index - 1];
  if (!c || !prev) return [];
  const range = c.h - c.l || 1;
  const body = Math.abs(c.c - c.o);
  const found: string[] = [];
  if (body / range < 0.1) found.push("Doji trên nến đã đóng gần nhất.");
  const lower = Math.min(c.o, c.c) - c.l;
  const upper = c.h - Math.max(c.o, c.c);
  if (lower > body * 2 && upper < body) found.push("Hammer trên nến đã đóng gần nhất.");
  const prevBodyTop = Math.max(prev.o, prev.c);
  const prevBodyBot = Math.min(prev.o, prev.c);
  const bodyTop = Math.max(c.o, c.c);
  const bodyBot = Math.min(c.o, c.c);
  const up = c.c >= c.o;
  const prevUp = prev.c >= prev.o;
  if (up !== prevUp && bodyTop >= prevBodyTop && bodyBot <= prevBodyBot) found.push(up ? "Bullish engulfing trên nến đã đóng." : "Bearish engulfing trên nến đã đóng.");
  return found;
}

export function lastNumber(series: (number | null)[]): number | null {
  for (let i = series.length - 1; i >= 0; i--) if (series[i] != null) return series[i];
  return null;
}
