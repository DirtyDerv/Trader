require('dotenv').config();
const mode = process.argv[2] || 'audit'; // 'live' or 'audit'
const generateSnapshots = require('./generateSnapshots');
const { sendPrompt } = require('./geminiClient');
const fs = require('fs');

// 🧠 Auto-switch model stack based on mode
let modelStack = [];

if (mode === 'live') {
  modelStack = [
    { name: 'phi3:latest', max_latency: 40 }
  ];
} else {
  modelStack = [
    { name: 'phi3.5:latest', max_latency: 70 },
    { name: 'llama3:latest', max_latency: 80 }
  ];
}

const llmRegistry = {
  models: modelStack,
  host: 'http://192.168.0.14:11434',
  stream: false
};

// 🧠 Generate and score snapshots
const snapshots = generateSnapshots();

const scoredSnapshots = snapshots.map(s => ({
  ...s,
  confidence: s.llm_match ? 1 : 0
}));

const filteredSnapshots = scoredSnapshots
  .filter(s => s.confidence === 1)
  .slice(0, 10); // Limit to top 10 matches for prompt efficiency

const compressedSnapshots = filteredSnapshots.map(s => ({
  symbol: s.symbol,
  rsi: s.rsi,
  sentiment: s.sentiment,
  profit: s.profit
}));

// 🧠 Tactical prompt
const prompt = `
You are a tactical trading analyst. Review the following compressed backtest results across BTC, ETH, SOL, and XRP. Identify profitable patterns and suggest improvements to RSI, sentiment, and volatility filters.

Snapshots:
${JSON.stringify(compressedSnapshots, null, 2)}

Return insights in 3–5 bullet points, grouped by asset.
`;

(async () => {
  const response = await sendPrompt(prompt, llmRegistry); // Pass dynamic registry
  console.log('📊 Backtest AI Insights:\n', response);
  fs.writeFileSync('logs/backtest_ai_insights.txt', response);
})();
