<<<<<<< HEAD
const { fetchBinanceData } = require('./binance');
const { calculateRSI } = require('./indicators');
const fetchRedditSentiment = require('./redditSentiment');

module.exports = async function getUnifiedMarketSnapshot() {
  try {
    console.log('📡 Fetching Binance data...');
    const binance = await Promise.race([
      fetchBinanceData('BTCUSDT', '1m', 20),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Binance timeout')), 3000))
    ]);
    console.log('✅ Binance data received');

    const lastCandle = binance?.[binance.length - 1];
    if (!lastCandle || !lastCandle.close) throw new Error('Invalid Binance candle');

    console.log('📈 Calculating RSI...');
    const rsi = calculateRSI(binance, 14);
    console.log('✅ RSI:', rsi);

    console.log('🧠 Fetching Reddit sentiment...');
    const reddit = await Promise.race([
      fetchRedditSentiment(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Reddit timeout')), 3000))
    ]);
    console.log('✅ Reddit sentiment:', reddit.sentiment);

    return {
      price: Number(lastCandle.close),
      RSI: typeof rsi === 'number' ? rsi : 0,
      Sentiment: typeof reddit.sentiment === 'number' ? reddit.sentiment : 0
    };
  } catch (err) {
    console.error('❌ Snapshot error:', err.message);
    return {
      price: null,
      RSI: 0,
      Sentiment: 0
    };
  }
};
=======
const { fetchBinanceData } = require('./binance');
const { calculateRSI } = require('./indicators');
const { fetchRedditSentiment } = require('./redditSentiment');

async function getUnifiedMarketSnapshot() {
  try {
    const binance = await fetchBinanceData('BTCUSDT', '1m', 20);
    const lastCandle = binance[binance.length - 1];

    const rsi = calculateRSI(binance, 14);
    const reddit = await fetchRedditSentiment();

    return {
      price: Number(lastCandle.close),
      RSI: typeof rsi === 'number' ? rsi : 0,
      Sentiment: typeof reddit.sentiment === 'number' ? reddit.sentiment : 0
    };
  } catch (err) {
    console.error('Snapshot error:', err.message);
    return {
      price: null,
      RSI: 0,
      Sentiment: 0
    };
  }
}

module.exports = { getUnifiedMarketSnapshot };
>>>>>>> 2e924de90e3fbd26633bb9d1c25e7477b9ab36e6
