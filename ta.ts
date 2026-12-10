export function sma(values: number[], period: number): number | null {
  if (values.length < period) return null;
  let sum = 0;
  for (let i = values.length - period; i < values.length; i++) sum += values[i] ?? 0;
  return sum / period;
}

export function rsi(values: number[], period = 14): number | null {
  if (values.length < period + 1) return null;
  let gain = 0;
  let loss = 0;
  for (let i = values.length - period; i < values.length; i++) {
    const diff = (values[i] ?? 0) - (values[i - 1] ?? 0);
    if (diff >= 0) gain += diff;
    else loss -= diff;
  }
  if (loss === 0) return 100;
  const rs = gain / loss;
  return 100 - 100 / (1 + rs);
}

export function bollinger(values: number[], period = 20): { mid: number; up: number; lo: number } | null {
  const mid = sma(values, period);
  if (mid == null) return null;
  let acc = 0;
  for (let i = values.length - period; i < values.length; i++) {
    const d = (values[i] ?? 0) - mid;
    acc += d * d;
  }
  const sd = Math.sqrt(acc / period);
  return { mid, up: mid + 2 * sd, lo: mid - 2 * sd };
}
