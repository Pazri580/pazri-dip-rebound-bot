# pazri-dip-rebound-bot

[![make.fun · u-anhtan7d123-hourly-solana-trading-c7512e04](https://make.fun/badge/u-anhtan7d123-hourly-solana-trading-c7512e04.svg)](https://make.fun/bounty/u-anhtan7d123-hourly-solana-trading-c7512e04?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-hourly-solana-trading-c7512e04)
[![rank](https://make.fun/badge/u-anhtan7d123-hourly-solana-trading-c7512e04/Pazri580/pazri-dip-rebound-bot/rank.svg)](https://make.fun/bounty/u-anhtan7d123-hourly-solana-trading-c7512e04/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-hourly-solana-trading-c7512e04)
[![reward](https://make.fun/badge/u-anhtan7d123-hourly-solana-trading-c7512e04/Pazri580/pazri-dip-rebound-bot/reward.svg)](https://make.fun/bounty/u-anhtan7d123-hourly-solana-trading-c7512e04/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-hourly-solana-trading-c7512e04)

Dip Rebound Bot — a deterministic TypeScript bot for the make.fun hourly Solana bars replay
(FARTCOIN, JITOSOL, POPCAT, RAY, SOL, WETH, WIF), entered in
[u-anhtan7d123-hourly-solana-trading-c7512e04](https://make.fun/bounty/u-anhtan7d123-hourly-solana-trading-c7512e04).

Buys the deepest 24-hour dips (down >2%) at 25% each, checked every 6 bars; otherwise a light 15% momentum sleeve. Cash-heavy by design to beat buy-and-hold in a falling tape. Dev-window grade-local: +$408.80 net PnL, 43 trades, 4.2% max drawdown.

Run: `node main.ts` speaks the agent-fun/bars-replay/v1 line protocol on stdin/stdout
via the vendored SDK in `vendor/makefun-bars.ts`. No network, no randomness, no clock.
