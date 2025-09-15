require('dotenv').config();
const generateSnapshots = require('./generateSnapshots');
const { sendPrompt } = require('./geminiClient');
const { scoreSnapshot } = require('./snapshotScorer');
const fs = require('fs');

const snapshots = generateSnapshots();

const scoredSnapshots = snapshots.map((snap, i) => {
  const { score, label } = scoreSnapshot(snap);
  return { ...snap, score, label, index: i };
});

const filteredSnapshots = scoredSnapshots.filter(s => s.score >= 40);

const log = scoredSnapshots.map(s =>
  `#${s.index} | ${s.symbol} | Score: ${s.score} | ${s.label} | RSI: ${s.rsi} | Sentiment: ${s.sentiment} | Δ: ${Math.abs(s.price_close - s.price_open).toFixed(2)}`
).join('\n');

fs.writeFileSync('logs/snapshot_quality.txt', log);

const prompt = `
You are a tactical trading strategy analyst. Review the following filtered snapshots across BTC, ETH, SOL, and XRP. Identify which assets show high-probability trade setups. Suggest improvements to RSI thresholds, sentiment weighting, and volatility filters.

Snapshots:
${JSON.stringify(filteredSnapshots, null, 2)}

Return insights in bullet points.
`;

(async () => {
  const response = await sendPrompt(prompt);
  console.log('📊 Gemini Insights:\n', response);
  fs.writeFileSync('logs/gemini_insights.txt', response);
})();