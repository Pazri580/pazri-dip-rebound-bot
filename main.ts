// Dip rebound bot for hourly Solana bars.
//
// Idea: sharp 24-hour sell-offs in this universe tend to bounce over the
// following day, while steady uptrends are better left to a small momentum
// sleeve than chased at full size. Every six bars the bot ranks symbols by
// their trailing 24-bar return. Symbols down more than 2% over that window
// are dip candidates; up to three of the deepest get a quarter of equity
// each. When nothing has dipped enough, the two strongest 12-bar risers
// (only if actually rising) get a smaller 15% sleeve instead, so the bot
// still participates in a broad rally without paying full size for it.
// Everything else stays in cash, which is what lets it beat buy-and-hold
// in a falling tape: the baseline is fully invested from bar one.
//
// Rebalances sell first and buy on the next bar, because a sell's proceeds
// cannot fund a buy in the same reply. Positions already held and still
// wanted are left untouched to avoid paying fees for churn.

import { runBars, type OrderInput } from './vendor/makefun-bars.ts';

const DIP_LOOKBACK = 24;
const DIP_THRESHOLD = -0.02;
const DIP_SLOTS = 3;
const DIP_WEIGHT_BPS = 2500n;
const MOM_LOOKBACK = 12;
const MOM_SLOTS = 2;
const MOM_WEIGHT_BPS = 1500n;
const EVAL_EVERY = 6;
// 250bp tolerance: hourly bars rarely gap more, and a tighter bound
// refuses fills that would pay the modelled impact twice over.
const SLIPPAGE = 250;

const closes = new Map<string, number[]>();
let nextEval = DIP_LOOKBACK;
let pendingBuys: { symbol: string; weightBps: bigint }[] | null = null;

function trailingReturn(symbol: string, bars: number): number | null {
  const series = closes.get(symbol);
  if (!series || series.length <= bars) return null;
  const then = series[series.length - 1 - bars];
  const now = series[series.length - 1];
  if (!then || !now) return null;
  return now / then - 1;
}

await runBars({
  onBatch(state, batch) {
    for (const { symbol } of state.hello.symbols) {
      const series = closes.get(symbol) ?? [];
      const close = state.close(symbol);
      series.push(close === null ? NaN : Number(close));
      closes.set(symbol, series);
    }
    if (state.warmingUp) return [];

    if (pendingBuys !== null) {
      const wanted = pendingBuys;
      pendingBuys = null;
      const orders: OrderInput[] = [];
      let cashLeft = state.cash;
      for (const { symbol, weightBps } of wanted) {
        if (state.positions.has(symbol)) continue;
        let notional = (state.equity * weightBps) / 10000n;
        if (notional > cashLeft) notional = cashLeft;
        if (notional < BigInt(state.hello.fees.min_notional_quote_units)) continue;
        cashLeft -= notional;
        orders.push({ side: 'buy', symbol, notional_quote_units: notional, max_slippage_bps: SLIPPAGE });
      }
      return orders;
    }

    if (batch.seq < nextEval) return [];
    nextEval = batch.seq + EVAL_EVERY;

    const ranked = state.hello.symbols
      .map(({ symbol }) => ({ symbol, dip: trailingReturn(symbol, DIP_LOOKBACK), mom: trailingReturn(symbol, MOM_LOOKBACK) }))
      .filter((x) => x.dip !== null) as { symbol: string; dip: number; mom: number | null }[];

    const dips = ranked
      .filter((x) => x.dip < DIP_THRESHOLD)
      .sort((a, b) => a.dip - b.dip)
      .slice(0, DIP_SLOTS)
      .map((x) => ({ symbol: x.symbol, weightBps: DIP_WEIGHT_BPS }));

    const target = dips.length > 0
      ? dips
      : ranked
          .filter((x) => x.mom !== null && x.mom > 0)
          .sort((a, b) => (b.mom as number) - (a.mom as number))
          .slice(0, MOM_SLOTS)
          .map((x) => ({ symbol: x.symbol, weightBps: MOM_WEIGHT_BPS }));

    const targetSymbols = new Set(target.map((x) => x.symbol));
    const sells: OrderInput[] = [...state.positions]
      .filter(([symbol]) => !targetSymbols.has(symbol))
      .map(([symbol, position]) => ({ side: 'sell' as const, symbol, qty: position.qty, max_slippage_bps: SLIPPAGE }));

    if (sells.length > 0) {
      pendingBuys = target;
      return sells;
    }
    pendingBuys = target;
    // No sells to wait for: fall through by reusing the pending path next
    // bar is wasteful, so buy immediately with the same sizing rules.
    const wanted = pendingBuys;
    pendingBuys = null;
    const orders: OrderInput[] = [];
    let cashLeft = state.cash;
    for (const { symbol, weightBps } of wanted) {
      if (state.positions.has(symbol)) continue;
      let notional = (state.equity * weightBps) / 10000n;
      if (notional > cashLeft) notional = cashLeft;
      if (notional < BigInt(state.hello.fees.min_notional_quote_units)) continue;
      cashLeft -= notional;
      orders.push({ side: 'buy', symbol, notional_quote_units: notional, max_slippage_bps: SLIPPAGE });
    }
    return orders;
  },
});
