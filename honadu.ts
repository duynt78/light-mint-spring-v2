export const FIRE_BELOW = 0.4;
export const COOLDOWN_H = 6;
export const FEE = 0.001;
export const MAX_FRAC = 0.15;
export const MAX_OPEN = 3;
export const MAX_PER_HOUR = 6;
export const START_USD = 10_000;

const DESKS = [
  { desk: "RADAR", names: ["SCOUT", "FEED", "SIGNAL"] },
  { desk: "RESEARCH", names: ["MEMORY", "MEMORY-2"] },
  { desk: "EXECUTION", names: ["EXEC", "SNIPER", "ROUTER", "AGENT 01", "AGENT 02", "AGENT 03", "AGENT 04", "AGENT 05", "AGENT 06", "AGENT 07"] },
  { desk: "RISK", names: ["RISK"] },
  { desk: "AUDIT", names: ["HEDGE", "AUDIT-2"] },
  { desk: "TREASURY", names: ["VAULT"] },
] as const;

export type Seat = { name: string; desk: string; score: number; budget: number; rev: number; loose: boolean; pnl: number };
export type PaperPos = { symbol: string; usd: number; qty: number; entry: number; agent: string; hour: number; loose: boolean };
export type PaperTrade = { symbol: string; agent: string; usd: number; pnl: number; hour: number };
export type HonaduState = {
  hour: number;
  rng: number;
  wallet: number;
  fees: number;
  agents: Seat[];
  open: PaperPos[];
  trades: PaperTrade[];
  log: string[];
  lastFireHour: number;
  fired: string[];
  pass: number;
  blocks: number;
  entries: number;
  frozen: boolean;
};

export function createHonadu(seed = 42): HonaduState {
  const agents: Seat[] = DESKS.flatMap((group) =>
    group.names.map((name) => ({
      name,
      desk: group.desk,
      score: name === "MEMORY-2" ? 0.32 : name === "FEED" ? 0.45 : 0.62,
      budget: 1,
      rev: 1,
      loose: name === "MEMORY-2",
      pnl: 0,
    })),
  );
  return {
    hour: 0,
    rng: seed >>> 0,
    wallet: START_USD,
    fees: 0,
    agents,
    open: [],
    trades: [],
    log: ["Vốn cố định 10.000 USD. Chỉ vào các đồng đã chọn. Giá là giá đóng nến 1 giờ."],
    lastFireHour: -99,
    fired: [],
    pass: 0.62,
    blocks: 0,
    entries: 0,
    frozen: false,
  };
}

function nextRng(seed: number): [number, number] {
  let t = (seed + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, t >>> 0];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function stepHonadu(prev: HonaduState, prices: Record<string, number>, symbols: string[]): HonaduState {
  const book = symbols.filter((symbol) => (prices[symbol] ?? 0) > 0);
  if (book.length === 0) return prev;
  const state: HonaduState = {
    ...prev,
    hour: prev.hour + 1,
    agents: prev.agents.map((seat) => ({ ...seat })),
    open: prev.open.map((pos) => ({ ...pos })),
    trades: prev.trades.slice(0, 12),
    log: prev.log.slice(0, 16),
    fired: [...prev.fired],
    entries: 0,
  };
  const pull = () => {
    const [roll, rng] = nextRng(state.rng);
    state.rng = rng;
    return roll;
  };
  const seat = (name: string) => state.agents.find((item) => item.name === name);
  const take = Math.min(3, book.length);

  for (let i = 0; i < take; i += 1) {
    const symbol = book[(state.hour + i) % book.length] ?? book[0];
    const price = prices[symbol] ?? 0;
    if (!symbol || !(price > 0)) continue;
    if (state.open.some((pos) => pos.symbol === symbol)) continue;
    const reviewer = state.agents.filter((item) => item.desk === "RESEARCH")[i % 2];
    const passed = reviewer ? pull() > (reviewer.loose ? 0.72 : state.pass - 0.2) : false;
    if (!passed || !reviewer) continue;
    const traders = state.agents.filter((item) => item.desk === "EXECUTION");
    const trader = traders[Math.floor(pull() * traders.length)] ?? seat("EXEC");
    if (!trader) continue;
    const usd = Math.min(state.wallet * MAX_FRAC, 1000 * trader.budget);
    const fee = usd * FEE;
    let deny = "";
    if (state.frozen) deny = "RISK đóng băng ví";
    else if (state.open.length >= MAX_OPEN) deny = "RISK chặn lệnh thứ 4";
    else if (state.entries >= MAX_PER_HOUR) deny = "RISK chặn quá 6 lệnh/giờ";
    else if (!(usd > 1) || usd + fee > state.wallet) deny = "RISK chặn size vượt 15% ví";
    if (deny) {
      state.blocks += 1;
      state.log.unshift(`h${String(state.hour).padStart(2, "0")}  ${deny} · ${symbol}`);
      continue;
    }
    state.wallet -= usd + fee;
    state.fees += fee;
    state.entries += 1;
    state.open.push({ symbol, usd, qty: usd / price, entry: price, agent: trader.name, hour: state.hour, loose: reviewer.loose });
  }

  state.open = state.open.filter((pos) => {
    const exit = prices[pos.symbol] ?? 0;
    if (state.hour - pos.hour < 2 || !(exit > 0)) return true;
    const proceeds = pos.qty * exit;
    const fee = proceeds * FEE;
    const pnl = Math.round((proceeds - fee - (pos.usd + pos.usd * FEE)) * 100) / 100;
    state.wallet += proceeds - fee;
    state.fees += fee;
    const owner = seat(pos.agent);
    if (owner) {
      owner.pnl = Math.round((owner.pnl + pnl) * 100) / 100;
      owner.score = clamp(owner.score + pnl / Math.max(pos.usd, 1) * 0.8, 0.05, 0.95);
    }
    if (pnl / Math.max(pos.usd, 1) <= -0.02) {
      state.pass = Math.min(0.8, state.pass + 0.01);
      state.log.unshift(`h${String(state.hour).padStart(2, "0")}  AUDIT siết ngưỡng sau lệnh lỗ ${pos.symbol}`);
    }
    state.trades.unshift({ symbol: pos.symbol, agent: pos.agent, usd: pos.usd, pnl, hour: state.hour });
    return false;
  });

  if (state.wallet < START_USD * 0.5) state.frozen = true;
  const roster = state.agents.filter((item) => item.desk !== "TREASURY");
  const best = roster.reduce((top, item) => (item.score > top.score ? item : top), roster[0]);
  if (best) best.budget = Math.round(Math.min(2, best.budget + 0.2) * 100) / 100;
  if (state.hour - state.lastFireHour >= COOLDOWN_H) {
    const pool = roster.filter((item) => !state.fired.includes(item.name));
    const worst = pool.reduce((low, item) => (item.score < low.score ? item : low), pool[0]);
    if (worst && worst.score < FIRE_BELOW) {
      worst.rev += 1;
      worst.loose = false;
      worst.score = 0.6;
      worst.budget = 1;
      state.fired.push(worst.name);
      state.lastFireHour = state.hour;
      state.log.unshift(`h${String(state.hour).padStart(2, "0")}  fired ${worst.name}  điểm dưới 0.40 · AUDIT viết lại bản ${worst.rev}`);
    }
  }
  state.trades = state.trades.slice(0, 8);
  state.log = state.log.slice(0, 14);
  return state;
}
