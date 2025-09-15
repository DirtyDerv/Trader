const llmRegistry = require('../config/llm_registry.json');
const activeModel = llmRegistry.models[0]?.name || 'phi3:mini';

const snapshotCount = activeModel.includes('mini') ? 3 :
                      activeModel.includes('phi3.5') ? 5 :
                      activeModel.includes('mistral') ? 7 :
                      activeModel.includes('llama3') ? 10 : 4;

const assets = ['BTC', 'ETH', 'SOL', 'XRP'];

// 🧠 Tactical filter logic from LLM insights
function applyLLMFilters(snapshot) {
  const rsiTrigger = snapshot.rsi < 15 || snapshot.rsi > 75;
  const sentimentTrigger = snapshot.sentiment > 0.5 || snapshot.sentiment < -0.7;
  return rsiTrigger && sentimentTrigger;
}

function simulateTrade(snapshot) {
  const { rsi, sentiment, price_open, price_close } = snapshot;

  // Basic trade logic: trigger if RSI < 30 and sentiment > 0.2
  const trade_executed = rsi < 30 && sentiment > 0.2;

  let profit = 0;
  if (trade_executed) {
    profit = ((price_close - price_open) / price_open) * 100;
  }

  return { trade_executed, profit: parseFloat(profit.toFixed(2)) };
}

function generateSnapshots() {
  const snapshots = [];

  for (const symbol of assets) {
    for (let i = 0; i < snapshotCount; i++) {
      const rsi = parseFloat((Math.random() * 100).toFixed(2));
      const sentiment = parseFloat((Math.random() * 2 - 1).toFixed(2));
      const price_open = parseFloat((100 + Math.random() * 1000).toFixed(2));
      const price_close = parseFloat((price_open + (Math.random() * 100 - 50)).toFixed(2));

      const base = {
        symbol,
        rsi,
        sentiment,
        price_open,
        price_close,
        timestamp: Date.now() - i * 60000
      };

      const { trade_executed, profit } = simulateTrade(base);
      const llm_match = applyLLMFilters(base);

      snapshots.push({ ...base, trade_executed, profit, llm_match });
    }
  }

  return snapshots;
}

module.exports = generateSnapshots;