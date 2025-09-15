const fs = require('fs');

const logPath = 'logs/llm_insight_scores.txt';
if (!fs.existsSync(logPath)) {
  console.log('No insight data found.');
  process.exit(0);
}

const lines = fs.readFileSync(logPath, 'utf-8').trim().split('\n');
const stats = {};

for (const line of lines) {
  const [, model, scoreLine] = line.split('|').map(s => s.trim());
  const score = parseInt(scoreLine.split(':')[1]);
  if (!stats[model]) stats[model] = [];
  stats[model].push(score);
}

console.log('📊 Insight Quality Summary:\n');
for (const model in stats) {
  const scores = stats[model];
  const avg = (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2);
  const max = Math.max(...scores);
  const min = Math.min(...scores);
  console.log(`🔧 ${model}: Avg ${avg}/30 | Min ${min} | Max ${max} | Samples: ${scores.length}`);
}