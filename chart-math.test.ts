import assert from "node:assert/strict";
import test from "node:test";
import { analyze, emaSeries, heikinAshi, rsiSeries, smaSeries } from "./chart-math.ts";
import type { Candle } from "./market-api.ts";

test("sma uses only the lookback window", () => {
  assert.equal(smaSeries([1, 2, 3, 4], 2)[3], 3.5);
  assert.equal(smaSeries([1, 2], 3)[1], null);
});

test("ema starts at the first full period", () => {
  const series = emaSeries([1, 2, 3, 4, 5], 3);
  assert.equal(series[1], null);
  assert.equal(series[2], 2);
  assert.ok((series[4] ?? 0) > 3);
});

test("rsi is 100 when price only rises", () => {
  const values = [1, 2, 3, 4, 5, 6];
  assert.equal(rsiSeries(values, 3).at(-1), 100);
});

test("heikin ashi first open is the midpoint", () => {
  const candle: Candle = { t: 1, o: 10, h: 12, l: 9, c: 11, v: 1 };
  const [first] = heikinAshi([candle]);
  assert.equal(first.o, 10.5);
  assert.equal(first.c, 10.5);
});

test("short history does not invent a trend", () => {
  const candles: Candle[] = Array.from({ length: 5 }, (_, i) => ({ t: i, o: 1, h: 2, l: 1, c: 1, v: 1 }));
  const note = analyze(candles, "1 giờ");
  assert.equal(note.trend, "đi ngang");
  assert.match(note.reasons[0], /chưa đủ/);
});

test("bad candles do not throw", () => {
  assert.equal(analyze([], "1 ngày").patterns.length, 0);
});
