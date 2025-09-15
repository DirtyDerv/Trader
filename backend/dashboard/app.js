const qs = (sel) => document.querySelector(sel);
const qsa = (sel) => Array.from(document.querySelectorAll(sel));

const state = {
  priceSeries: [],
  rsiSeries: [],
  sentSeries: [],
  timeSeries: [],
  pollingMs: 5000,
  sseEnabled: true,
};

const priceCtx = document.getElementById('priceChart').getContext('2d');
const sentimentCtx = document.getElementById('sentimentChart').getContext('2d');

const priceChart = new Chart(priceCtx, {
  type: 'line',
  data: {
    labels: [],
    datasets: [
      { label: 'Price', data: [], borderColor: '#5ac8fa', tension: 0.25, yAxisID: 'y' },
      { label: 'RSI', data: [], borderColor: '#efcd56', borderDash: [6,3], tension: 0.25, yAxisID: 'y1' },
    ],
  },
  options: {
    responsive: true,
    plugins: { legend: { labels: { color: '#e6edf3' } } },
    scales: {
      x: { ticks: { color: '#7d8b99' } },
      y: { position: 'left', ticks: { color: '#7d8b99' } },
      y1: { position: 'right', ticks: { color: '#7d8b99' }, min: 0, max: 100, grid: { drawOnChartArea: false } },
    }
  }
});

const sentimentChart = new Chart(sentimentCtx, {
  type: 'line',
  data: {
    labels: [],
    datasets: [
      { label: 'Sentiment', data: [], borderColor: '#66bb6a', tension: 0.25 },
    ],
  },
  options: {
    responsive: true,
    plugins: { legend: { labels: { color: '#e6edf3' } } },
    scales: { x: { ticks: { color: '#7d8b99' } }, y: { ticks: { color: '#7d8b99' } } }
  }
});

function fmt(n, d = 2) {
  if (n === null || n === undefined) return '-';
  return Number(n).toFixed(d);
}

async function fetchJSON(url, opts) {
  const r = await fetch(url, opts);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

async function loadStatus() {
  const data = await fetchJSON('/api/live-status');
  renderStatus(data);
}

async function loadTrades() {
  const trades = await fetchJSON('/api/live-trades');
  renderTrades(trades);
}

async function loadArbConfig() {
  const status = await fetchJSON('/api/live-status');
  const cfg = status.arbConfig || {};
  qs('#arbSymbol').textContent = `${cfg.symbol || 'BTC'}/${cfg.quote || 'USDT'}`;
  qs('#arbMin').textContent = fmt(cfg.minNetSpreadPct, 2);
  qs('#arbNotional').textContent = fmt(cfg.notional, 2);
}

function renderStatus(data) {
  qs('#runState').textContent = data.running ? 'running' : 'stopped';
  qs('#lastRun').textContent = data.lastRun ? `Last run: ${data.lastRun}` : '';
  qs('#balance').textContent = fmt(data.balance);
  qs('#pnlToday').textContent = fmt(data.pnlToday);
  qs('#tradesToday').textContent = data.tradesToday ?? 0;
  qs('#cycles').textContent = data.cycles ?? 0;
  qs('#lastAction').textContent = data.lastAction || '-';

  const action = data.lastAction || 'hold';
  qs('#runState').style.background = action === 'arbitrage' ? '#1c3a2a' : (data.running ? '#1c2833' : '#3a1c1c');

  // Append to charts if indicators available
  if (data.indicators && typeof data.indicators.price === 'number') {
    const ts = new Date().toLocaleTimeString();
    state.timeSeries.push(ts);
    state.priceSeries.push(Number(data.indicators.price));
    state.rsiSeries.push(Number(data.indicators.RSI || 0));
    state.sentSeries.push(Number(data.indicators.Sentiment || 0));

    if (state.timeSeries.length > 120) {
      state.timeSeries.shift(); state.priceSeries.shift(); state.rsiSeries.shift(); state.sentSeries.shift();
    }

    priceChart.data.labels = state.timeSeries;
    priceChart.data.datasets[0].data = state.priceSeries;
    priceChart.data.datasets[1].data = state.rsiSeries;
    priceChart.update();

    sentimentChart.data.labels = state.timeSeries;
    sentimentChart.data.datasets[0].data = state.sentSeries;
    sentimentChart.update();
  }

  // Cooldown text
  const now = Date.now();
  if (data.cooldownMs && data.nextAllowedTs && now < data.nextAllowedTs) {
    const remain = Math.max(0, data.nextAllowedTs - now);
    qs('#cooldownText').textContent = `Cooldown: ${Math.ceil(remain / 1000)}s`;
  } else {
    qs('#cooldownText').textContent = '';
  }
}

function renderTrades(trades) {
  const tbody = qs('#tradesTable tbody');
  tbody.innerHTML = '';

  trades.slice(-200).reverse().forEach(t => {
    const tr = document.createElement('tr');
    const path = t.arbitrage?.path ? `${t.arbitrage.path.buy}→${t.arbitrage.path.sell}` : '';
    const net = t.arbitrage?.netPct ?? null;
    tr.innerHTML = `
      <td>${t.timestamp}</td>
      <td>${t.type}</td>
      <td>${fmt(t.price)}</td>
      <td>${fmt(t.notional, 2)}</td>
      <td>${fmt(t.pnl ?? 0, 2)}</td>
      <td>${fmt(t.balance ?? 0, 2)}</td>
      <td>${fmt(t.position ?? 0, 2)}</td>
      <td>${path}</td>
      <td>${net !== null ? fmt(net, 4) : ''}</td>
    `;
    tbody.appendChild(tr);
  });
}

async function refreshArbTable() {
  // Pull status for indicators that include arbitrage info on last trade if needed
  const trades = await fetchJSON('/api/live-trades');
  const lastArbs = trades.filter(t => t.arbitrage).slice(-10).reverse();

  const tbody = qs('#arbTable tbody');
  tbody.innerHTML = '';
  lastArbs.forEach(a => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${a.arbitrage.path.buy}</td>
      <td>${a.arbitrage.path.sell}</td>
      <td>${fmt(a.arbitrage.grossPct, 4)}</td>
      <td>${fmt(a.arbitrage.estFeesPct, 4)}</td>
      <td>${fmt(a.arbitrage.netPct, 4)}</td>
    `;
    tbody.appendChild(row);
  });
}

function wireControls() {
  qs('#startBtn').addEventListener('click', async () => {
    const payload = {
      intervalMs: Number(qs('#intervalMs').value || 15000),
      startingCash: Number(qs('#startingCash').value || 50),
      cooldownMs: Number(qs('#cooldownMs').value || 0),
      maxDailyLoss: Number(qs('#maxDailyLoss').value || 5),
      maxPosition: Number(qs('#maxPosition').value || 50),
    };
    await fetchJSON('/api/live-start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    loadStatus();
  });

  qs('#stopBtn').addEventListener('click', async () => {
    await fetchJSON('/api/live-stop', { method: 'POST' });
    loadStatus();
  });

  qs('#pingBtn').addEventListener('click', async () => {
    await fetchJSON('/api/live-ping', { method: 'POST' });
    await loadStatus();
    await loadTrades();
  });

  // Update arb config
  const updateArb = async () => {
    const payload = {
      minNetSpreadPct: Number(qs('#minNetSpreadPct').value || 0.25),
      notional: Number(qs('#notional').value || 25),
    };
    await fetchJSON('/api/arbitrage-config', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    await loadArbConfig();
  };
  qs('#minNetSpreadPct').addEventListener('change', updateArb);
  qs('#notional').addEventListener('change', updateArb);
}

function startPolling() {
  // Initial load
  Promise.all([loadStatus(), loadTrades(), loadArbConfig(), refreshArbTable()]).catch(console.error);

  // Polling fallback even if SSE is enabled
  setInterval(() => {
    loadStatus().catch(console.error);
    loadTrades().then(refreshArbTable).catch(console.error);
  }, state.pollingMs);

  // Optional SSE for faster UI updates
  try {
    const evt = new EventSource('/api/stream');
    evt.addEventListener('status', (e) => {
      const data = JSON.parse(e.data);
      if (data && data.live) {
        renderStatus({ ...data.live, indicators: {} });
      }
    });
  } catch (e) {
    console.warn('SSE disabled/fallback to polling only');
  }
}
async function loadStrategyInsights() {
  try {
    const res = await fetch('/insights');
    const { summary, trades } = await res.json();

    qs('#backtestSummary').textContent = JSON.stringify(summary, null, 2);

    const tbody = qs('#backtestTable tbody');
    tbody.innerHTML = '';
    trades.slice(0, 50).forEach(t => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${new Date(t.timestamp).toLocaleString()}</td>
        <td>${fmt(t.price)}</td>
        <td>${fmt(t.RSI)}</td>
        <td>${fmt(t.sentiment)}</td>
        <td>${fmt(t.netPct, 4)}</td>
        <td>${t.result}</td>
      `;
      tbody.appendChild(row);
    });
  } catch (err) {
    qs('#backtestSummary').textContent = '❌ Failed to load insights';
  }

  try {
    const feedback = await fetch('/gemini-feedback').then(r => r.text());
    qs('#geminiFeedback').textContent = feedback;
  } catch (err) {
    qs('#geminiFeedback').textContent = '❌ Failed to load Gemini feedback';
  }
}

window.addEventListener('DOMContentLoaded', () => {
  wireControls();
  startPolling();
  loadStrategyInsights();
});

