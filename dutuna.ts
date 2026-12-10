export const START_USD = 10_000;
export const ORDER_USD = 100;
export const BID_SPREAD = 0.001;
export const ASK_SPREAD = 0.001;
export const MIN_PROFIT = 0.003;
export const FEE = 0.001;
export const MAX_BASE_USD = 1_000;

export type Book = { bid: number; ask: number };
export type Resting = { symbol: string; bid: number; ask: number };
export type DutunaFill = { id: string; symbol: string; side: "buy" | "sell" | "hedge"; text: string; pnl: number };

export function midOf(book: Book): number {
  return (book.bid + book.ask) / 2;
}

export function quoteAround(mid: number, baseUsd: number): { bid: number; ask: number } {
  const skew = Math.min(1, Math.max(0, baseUsd / MAX_BASE_USD)) * BID_SPREAD;
  return { bid: mid * (1 - BID_SPREAD - skew), ask: mid * (1 + Math.max(0.0002, ASK_SPREAD - skew)) };
}

export function takeMake(input: { cash: number; qty: number; resting: Resting | null; book: Book; symbol: string }): {
  cash: number;
  qty: number;
  resting: Resting;
  fill: DutunaFill | null;
} {
  const mid = midOf(input.book);
  let { cash, qty } = input;
  let fill: DutunaFill | null = null;
  const resting = input.resting?.symbol === input.symbol ? input.resting : null;
  if (resting && input.book.ask <= resting.bid && cash >= ORDER_USD && qty * mid < MAX_BASE_USD) {
    const fee = ORDER_USD * FEE;
    qty += (ORDER_USD - fee) / resting.bid;
    cash -= ORDER_USD;
    fill = { id: Math.random().toString(36).slice(2, 9), symbol: input.symbol, side: "buy", text: `MUA giấy ${input.symbol} @ ${resting.bid.toPrecision(6)}`, pnl: -fee };
  } else if (resting && input.book.bid >= resting.ask && qty * resting.ask >= ORDER_USD) {
    const sold = ORDER_USD / resting.ask;
    const fee = ORDER_USD * FEE;
    qty -= sold;
    cash += ORDER_USD - fee;
    fill = { id: Math.random().toString(36).slice(2, 9), symbol: input.symbol, side: "sell", text: `BÁN giấy ${input.symbol} @ ${resting.ask.toPrecision(6)}`, pnl: -fee };
  }
  const next = quoteAround(mid, qty * mid);
  return { cash, qty, resting: { symbol: input.symbol, ...next }, fill };
}

export function crossHedge(input: { cash: number; okx: Book; kucoin: Book; symbol: string }): { cash: number; fill: DutunaFill | null; gap: number } {
  const buyOkx = (input.kucoin.bid - input.okx.ask) / input.okx.ask;
  const sellOkx = (input.okx.bid - input.kucoin.ask) / input.kucoin.ask;
  const gap = Math.max(buyOkx, sellOkx, 0);
  if (gap < MIN_PROFIT + FEE * 2 || input.cash < ORDER_USD) return { cash: input.cash, fill: null, gap };
  const fee = ORDER_USD * FEE * 2;
  const pnl = ORDER_USD * gap - fee;
  const buy = buyOkx >= sellOkx;
  return {
    cash: input.cash + pnl,
    gap,
    fill: {
      id: Math.random().toString(36).slice(2, 9),
      symbol: input.symbol,
      side: "hedge",
      text: buy ? `Mua OKX, bán KuCoin ${input.symbol}` : `Bán OKX, mua KuCoin ${input.symbol}`,
      pnl,
    },
  };
}
