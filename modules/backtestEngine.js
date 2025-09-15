const fs = require('fs');
const candles = require('../data/BTCUSDT_1m.json');

function calculateRSI(candles, index) {
  // Placeholder RSI logic
  return Math.floor(Math.random() * 100);
}

function simulateStrategy({ rsiThreshold = 35, sentimentWeight = 1, netPctFloor = 0.2 }) {
  let trades = [];
  let wins = 0;
  let losses = 0;

  for (let i = 100; i < candles.length; i++) {
    const c = candles[i];
    const RSI = calculateRSI(candles, i);
    const sentiment = 0; // Placeholder
    const netPct = Math.random() * 0.5 - 0.25; // Simulated arbitrage

    const shouldBuy = RSI < rsiThreshold && sentiment >= 0 && netPct > netPctFloor;
    if (shouldBuy) {
      const result = netPct > 0 ? 'win' : 'loss';
      trades.push({ timestamp: c.timestamp, price: c.close, RSI, sentiment, netPct, result });
      result === 'win' ? wins++ : losses++;
    }
  }

  const summary = {
    totalTrades: trades.length,
    wins,
    losses,
    winRate: ((wins / trades.length) * 100).toFixed(2) + '%',
    netPnL: trades.reduce((acc, t) => acc + t.netPct, 0).toFixed(2) + '%',
    config: { rsiThreshold, sentimentWeight, netPctFloor }
  };

  fs.writeFileSync('./logs/backtest_summary.json', JSON.stringify(summary, null, 2));
  fs.writeFileSync('./logs/backtest_trades.json', JSON.stringify(trades, null, 2));

  console.log('✅ Backtest complete:', summary);
}

module.exports = { simulateStrategy };