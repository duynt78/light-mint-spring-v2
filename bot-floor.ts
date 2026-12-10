import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useDesk } from "@/lib/desk";
import { priceOf, useQuotes } from "@/lib/quotes";

export const BOT_PROMPT = `Bạn là bot giấy Honamduy. Chạy liên tục khi trang đang mở, kể cả khi người dùng sang tab khác.
Chỉ giao dịch các đồng đã được bật. Đồng không chọn thì không đụng tới.
Có thể bật nhiều đồng cùng lúc. Mỗi đồng là một bot riêng.
Với từng đồng đang bật, tối thiểu 8 giây một lệnh:
chưa có lệnh thì mua 80 USDT giấy;
giá thấp hơn giá vốn thì mua thêm;
giá cao hơn giá vốn hoặc vị thế trên 480 USDT thì bán bớt;
hết USDT giấy thì chỉ bán.
Giá lấy từ thị trường. Không ví, không lệnh tiền thật.`;

const STABLE = /^(USDT|USDC|DAI|FDUSD|TUSD|USDE|USD1)$/;
const SIZE = 80;
const GAP = 8_000;

export type FloorLine = { id: string; tag: "FILL" | "EXEC" | "SCAN" | "RISK" | "WARN"; text: string; tone: "up" | "down" | "flat" };
type Tape = { id: string; symbol: string; side: "buy" | "sell"; text: string };
export type Pulse = { side: "buy" | "sell"; at: number };

type FloorState = {
  running: boolean;
  startedAt: number;
  cycle: number;
  pid: number;
  wins: number;
  losses: number;
  equity: number[];
  lines: FloorLine[];
  comms: string;
  active: string;
  selected: string[];
  pulses: Record<string, Pulse>;
  tape: Tape[];
  setRunning: (running: boolean) => void;
  toggleCoin: (symbol: string) => void;
};

export const useFloor = create<FloorState>()(
  persist(
    (set) => ({
      running: true,
      startedAt: Date.now(),
      cycle: 0,
      pid: 10000 + Math.floor(Math.random() * 90000),
      wins: 0,
      losses: 0,
      equity: [],
      lines: [],
      comms: "Chọn một hoặc nhiều đồng. Bot chỉ chạy đúng các đồng đó.",
      active: "",
      selected: [],
      pulses: {},
      tape: [],
      setRunning: (running) => set({ running }),
      toggleCoin: (symbol) =>
        set((state) => ({
          selected: state.selected.includes(symbol) ? state.selected.filter((item) => item !== symbol) : [...state.selected, symbol],
        })),
    }),
    { name: "honamduy-bot-coins", partialize: (state) => ({ selected: state.selected }) },
  ),
);

let started = false;
let step = 0;
const lastTrade: Record<string, number> = {};

function equityNow(): number {
  const { cash, positions } = useDesk.getState();
  const quotes = useQuotes.getState().quotes;
  let total = cash;
  for (const [symbol, pos] of Object.entries(positions)) {
    total += pos.qty * (priceOf(quotes, symbol) ?? pos.avg);
  }
  return total;
}

function pushLine(line: Omit<FloorLine, "id">) {
  useFloor.setState((state) => ({ lines: [{ ...line, id: Math.random().toString(36).slice(2, 10) }, ...state.lines].slice(0, 28) }));
}

export function startBotFloor() {
  if (started || typeof window === "undefined") return;
  started = true;
  window.setInterval(tick, 1300);
}

function tick() {
  const state = useFloor.getState();
  if (!state.running) return;
  const selected = state.selected.filter((symbol) => !STABLE.test(symbol));
  useFloor.setState({ cycle: state.cycle + 1, equity: [...state.equity, equityNow()].slice(-72) });
  if (selected.length === 0) return;
  const quotes = useQuotes.getState().quotes;
  const symbol = selected[step % selected.length] ?? selected[0];
  step += 1;
  if (!symbol) return;
  const price = priceOf(quotes, symbol);
  useFloor.setState({ active: symbol });
  if (!price) {
    pushLine({ tag: "WARN", text: `${symbol} chưa có giá.`, tone: "flat" });
    return;
  }
  const desk = useDesk.getState();
  const held = desk.positions[symbol];
  const heldValue = held ? held.qty * price : 0;
  const wait = Date.now() - (lastTrade[symbol] ?? 0);
  if (wait < GAP) {
    if (step % selected.length === 0) {
      pushLine({ tag: "SCAN", text: `${symbol} ${price.toLocaleString("en-US")} · còn ${Math.ceil((GAP - wait) / 1000)} giây`, tone: "flat" });
    }
    return;
  }
  let side: "buy" | "sell" | null = null;
  let reason = "";
  if (!held) {
    side = "buy";
    reason = `mở bot ${symbol}`;
  } else if (heldValue > SIZE * 6 || price > held.avg * 1.0015) {
    side = "sell";
    reason = price > held.avg ? `bán ${symbol} vì giá trên giá vốn` : `bán bớt ${symbol} vì vị thế lớn`;
  } else if (price < held.avg * 0.9985) {
    side = "buy";
    reason = `mua thêm ${symbol} vì giá dưới giá vốn`;
  } else {
    pushLine({ tag: "SCAN", text: `${symbol} ${price.toLocaleString("en-US")} · đứng giá, chờ`, tone: "flat" });
    useFloor.setState({ comms: `${symbol} đang chờ lệch giá.` });
    return;
  }
  if (side === "buy" && desk.cash < SIZE) {
    if (!held) {
      pushLine({ tag: "RISK", text: `Hết USDT giấy, không mở ${symbol}.`, tone: "down" });
      return;
    }
    side = "sell";
    reason = `hết USDT giấy, bán bớt ${symbol}`;
  }
  const notion = side === "sell" ? Math.min(SIZE, heldValue) : SIZE;
  const error = side === "buy" ? desk.buy(symbol, notion, price) : desk.sell(symbol, notion, price);
  if (error) {
    pushLine({ tag: "RISK", text: `${symbol} ${error}`, tone: "down" });
    return;
  }
  lastTrade[symbol] = Date.now();
  const pnl = side === "sell" && held ? ((price - held.avg) * notion) / price : 0;
  if (side === "sell") {
    useFloor.setState((current) => ({ wins: current.wins + (pnl >= 0 ? 1 : 0), losses: current.losses + (pnl < 0 ? 1 : 0) }));
  }
  pushLine({ tag: "EXEC", text: `${side === "buy" ? "MUA" : "BÁN"} ${notion.toFixed(0)} USDT ${symbol} @ ${price.toLocaleString("en-US")}`, tone: "flat" });
  pushLine({
    tag: "FILL",
    text: `${side === "buy" ? "MUA" : "BÁN"} ${symbol}${side === "sell" ? ` ${pnl >= 0 ? "+" : ""}${pnl.toFixed(2)}` : ""}`,
    tone: side === "sell" ? (pnl >= 0 ? "up" : "down") : "up",
  });
  useFloor.setState((current) => ({
    comms: reason,
    pulses: { ...current.pulses, [symbol]: { side, at: Date.now() } },
    tape: [{ id: Math.random().toString(36).slice(2, 8), symbol, side, text: `${side === "buy" ? "MUA" : "BÁN"} ${symbol}` }, ...current.tape].slice(0, 18),
  }));
}
