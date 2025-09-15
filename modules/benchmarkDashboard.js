const fs = require('fs');

const logPath = 'logs/llm_latency.txt';
if (!fs.existsSync(logPath)) {
  console.log('No benchmark data found.');
  process.exit(0);
}

const lines = fs.readFileSync(logPath, 'utf-8').trim().split('\n');
const stats = {};

for (const line of lines) {
  const [, model, time] = line.split('|').map(s => s.trim());
  if (!stats[model]) stats[model] = [];
  stats[model].push(parseFloat(time.replace('s', '')));
}

console.log('📊 LLM Benchmark Summary:\n');
for (const model in stats) {
  const times = stats[model];
  const avg = (times.reduce((a, b) => a + b, 0) / times.length).toFixed(2);
  const max = Math.max(...times).toFixed(2);
  const min = Math.min(...times).toFixed(2);
  console.log(`🔧 ${model}: Avg ${avg}s | Min ${min}s | Max ${max}s | Samples: ${times.length}`);
}