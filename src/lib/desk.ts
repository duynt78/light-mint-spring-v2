import { create } from "zustand";
import { persist } from "zustand/middleware";

export const START_CASH = 100_000;
export const FEE = 0.001;

export type Side = "buy" | "sell";
export type Strategy = "rsi" | "dca" | "ma" | "grid" | "bb";

export type Position = { qty: number; avg: number };

export type Trade = {
  id: string;
  ts: number;
  side: Side;
  symbol: string;
  qty: number;
  price: number;
  quote: number;
  fee: number;
};

export type PaperBot = {
  id: string;
  symbol: string;
  strategy: Strategy;
  size: number;
  on: boolean;
  anchor: number | null;
  bias: "buy" | "sell" | "flat";
  lastAt: number;
};

export type ThinkLog = {
  id: string;
  ts: number;
  symbol: string;
  text: string;
};

type DeskState = {
  cash: number;
  positions: Record<string, Position>;
  trades: Trade[];
  symbol: string;
  bots: PaperBot[];
  logs: ThinkLog[];
  ready: boolean;
  markReady: () => void;
  setSymbol: (symbol: string) => void;
  reset: () => void;
  buy: (symbol: string, quote: number, price: number) => string | null;
  sell: (symbol: string, quote: number, price: number) => string | null;
  addBot: (bot: Omit<PaperBot, "id" | "anchor" | "bias" | "lastAt" | "on">) => void;
  toggleBot: (id: string) => void;
  removeBot: (id: string) => void;
  patchBot: (id: string, patch: Partial<PaperBot>) => void;
  pushLog: (symbol: string, text: string) => void;
};

function id() {
  return Math.random().toString(36).slice(2, 10);
}

function applyBuy(
  state: DeskState,
  symbol: string,
  quote: number,
  price: number,
): { next: Partial<DeskState>; error: string | null } {
  if (!(price > 0) || !(quote > 0)) return { next: {}, error: "Số USDT hoặc giá không hợp lệ." };
  if (quote > state.cash + 1e-8) return { next: {}, error: "Không đủ USDT giấy." };
  const fee = quote * FEE;
  const net = quote - fee;
  const q = net / price;
  const prev = state.positions[symbol];
  const qty = (prev?.qty ?? 0) + q;
  const avg = prev ? (prev.avg * prev.qty + net) / qty : price;
  const trade: Trade = {
    id: id(),
    ts: Date.now(),
    side: "buy",
    symbol,
    qty: q,
    price,
    quote,
    fee,
  };
  return {
    error: null,
    next: {
      cash: state.cash - quote,
      positions: { ...state.positions, [symbol]: { qty, avg } },
      trades: [trade, ...state.trades].slice(0, 80),
    },
  };
}

function applySell(
  state: DeskState,
  symbol: string,
  quote: number,
  price: number,
): { next: Partial<DeskState>; error: string | null } {
  const prev = state.positions[symbol];
  if (!prev || prev.qty <= 0) return { next: {}, error: `Chưa giữ ${symbol}.` };
  if (!(price > 0) || !(quote > 0)) return { next: {}, error: "Số USDT hoặc giá không hợp lệ." };
  const heldValue = prev.qty * price;
  const spend = Math.min(quote, heldValue);
  const q = spend / price;
  const gross = q * price;
  const fee = gross * FEE;
  const qty = prev.qty - q;
  const positions = { ...state.positions };
  if (qty <= 1e-10) delete positions[symbol];
  else positions[symbol] = { qty, avg: prev.avg };
  const trade: Trade = {
    id: id(),
    ts: Date.now(),
    side: "sell",
    symbol,
    qty: q,
    price,
    quote: gross,
    fee,
  };
  return {
    error: null,
    next: {
      cash: state.cash + gross - fee,
      positions,
      trades: [trade, ...state.trades].slice(0, 80),
    },
  };
}

export const useDesk = create<DeskState>()(
  persist(
    (set, get) => ({
      cash: START_CASH,
      positions: {},
      trades: [],
      symbol: "BTC",
      bots: [],
      logs: [],
      ready: false,
      markReady: () => set({ ready: true }),
      setSymbol: (symbol) => set({ symbol }),
      reset: () =>
        set({
          cash: START_CASH,
          positions: {},
          trades: [],
          bots: [],
          logs: [],
        }),
      buy: (symbol, quote, price) => {
        const result = applyBuy(get(), symbol, quote, price);
        if (result.error) return result.error;
        set(result.next);
        return null;
      },
      sell: (symbol, quote, price) => {
        const result = applySell(get(), symbol, quote, price);
        if (result.error) return result.error;
        set(result.next);
        return null;
      },
      addBot: (bot) =>
        set((s) => {
          const next: PaperBot = {
            ...bot,
            id: id(),
            on: false,
            anchor: null,
            bias: "flat",
            lastAt: 0,
          };
          return { bots: [next, ...s.bots].slice(0, 12) };
        }),
      toggleBot: (bid) =>
        set((s) => ({
          bots: s.bots.map((b) => (b.id === bid ? { ...b, on: !b.on } : b)),
        })),
      removeBot: (bid) => set((s) => ({ bots: s.bots.filter((b) => b.id !== bid) })),
      patchBot: (bid, patch) =>
        set((s) => ({
          bots: s.bots.map((b) => (b.id === bid ? { ...b, ...patch } : b)),
        })),
      pushLog: (symbol, text) =>
        set((s) => ({
          logs: [{ id: id(), ts: Date.now(), symbol, text }, ...s.logs].slice(0, 40),
        })),
    }),
    {
      name: "honamduy-desk",
      skipHydration: true,
      partialize: (s) => ({
        cash: s.cash,
        positions: s.positions,
        trades: s.trades,
        symbol: s.symbol,
        bots: s.bots,
        logs: s.logs,
      }),
    },
  ),
);

export function equityOf(
  cash: number,
  positions: Record<string, Position>,
  priceOf: (symbol: string) => number | undefined,
): number {
  let total = cash;
  for (const [symbol, pos] of Object.entries(positions)) {
    const mark = priceOf(symbol) ?? pos.avg;
    total += pos.qty * mark;
  }
  return total;
}
