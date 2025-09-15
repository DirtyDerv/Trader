const axios = require('axios');
const { performance } = require('perf_hooks');

const prompt = `
You are a tactical trading analyst. Analyze the following snapshot:
{
  "symbol": "ETH",
  "rsi": 28.3,
  "sentiment": 0.6,
  "price_open": 1823.45,
  "price_close": 1842.12,
  "trade_executed": true,
  "profit": 1.02
}
Return insights in bullet points.
`;

(async () => {
  const start = performance.now();

  try {
    const res = await axios.post('http://192.168.0.14:11434/api/generate', {
      model: 'phi3:mini',
      prompt,
      stream: false
    });

    const end = performance.now();
    const duration = ((end - start) / 1000).toFixed(2);

    console.log(`🧪 Response Time: ${duration}s`);
    console.log('📊 Response:\n', res.data.response.trim());
  } catch (err) {
    console.error('❌ Benchmark failed:', err.message);
  }
})();
