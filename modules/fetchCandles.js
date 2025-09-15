const axios = require('axios');
const fs = require('fs');

const symbol = 'BTCUSDT';
const interval = '1m';
const now = Date.now();
const oneDay = 24 * 60 * 60 * 1000;
const startTime = now - (60 * oneDay); // 60 days ago

async function fetchCandles(start, end) {
  const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&startTime=${start}&endTime=${end}&limit=1000`;
  const { data } = await axios.get(url);
  return data.map(c => ({
    timestamp: c[0],
    open: parseFloat(c[1]),
    high: parseFloat(c[2]),
    low: parseFloat(c[3]),
    close: parseFloat(c[4]),
    volume: parseFloat(c[5])
  }));
}

(async () => {
  let allCandles = [];
  for (let t = startTime; t < now; t += oneDay) {
    const chunk = await fetchCandles(t, t + oneDay);
    allCandles.push(...chunk);
    console.log(`Fetched ${chunk.length} candles for ${new Date(t).toISOString()}`);
  }
  fs.writeFileSync(`data/BTCUSDT_1m.json`, JSON.stringify(allCandles, null, 2));
})();