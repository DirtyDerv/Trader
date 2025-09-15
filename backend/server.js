const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const compression = require('compression');
const getUnifiedMarketSnapshot = require('./services/getUnifiedMarketSnapshot');
const { scanArbitrage } = require('./services/arbitrageScanner');

const app = express();
app.use(cors());
app.use(express.json());
app.use(compression());

// Serve static dashboard at /dashboard
const DASH_DIR = path.join(__dirname, 'dashboard');
if (!fs.existsSync(DASH_DIR)) fs.mkdirSync(DASH_DIR, { recursive: true });
app.use('/dashboard', express.static(DASH_DIR));

const BOOT_TS = new Date().toISOString();
const LIVE_DIR = path.join(__dirname, '..', 'live');
const LIVE_STATUS_PATH = path.join(LIVE_DIR, 'liveStatus.json');
const LIVE_TRADES_PATH = path.join(LIVE_DIR, 'liveTrades.json');
if (!fs.existsSync(LIVE_DIR)) fs.mkdirSync(LIVE_DIR, { recursive: true });

function isoStamp() {
  return new Date().toISOString();
}

const liveState = {
  running: false,
  intervalMs: 15000,
  startingCash: 50,
  balance: 50,
  position: 0,
  entryPrice: null,
  lastAction: 'idle',
  lastError: null,
  lastRun: null,
  cycles: 0,
  tradesToday: 0,
  pnlToday: 0,
  maxDailyLoss: 5,
  maxPosition: 50,
  cooldownMs: 0,
  nextAllowedTs: 0,
  arb: { enabled: true, last: null },
  arbConfig: {
    enabled: true,
    symbol: 'BTC',
    quote: 'USDT',
    minNetSpreadPct: 0.25,
    notional: 25
  }
};

let liveTimer = null;

function saveLiveStatus(extra = {}) {
  const out = { ...liveState, ...extra, timestamp: isoStamp() };
  fs.writeFileSync(LIVE_STATUS_PATH, JSON.stringify(out, null, 2));
  console.log('💾 Status saved at', out.timestamp);
}

function appendLiveTrade(trade) {
  let trades = [];
  if (fs.existsSync(LIVE_TRADES_PATH)) {
    try {
      trades = JSON.parse(fs.readFileSync(LIVE_TRADES_PATH, 'utf8'));
    } catch {}
  }
  trades.push(trade);
  fs.writeFileSync(LIVE_TRADES_PATH, JSON.stringify(trades, null, 2));
}

async function runLiveCycle() {
  const now = Date.now();
  if (!liveState.running) {
    console.log('⛔ Skipped: liveState.running is false');
    return;
  }
  if (liveState.cooldownMs && now < liveState.nextAllowedTs) {
    console.log('⏳ Skipped: cooldown active');
    return;
  }

  try {
    console.log('🔁 Live cycle triggered at', isoStamp());

    let snapshot;
    try {
      snapshot = await Promise.race([
        getUnifiedMarketSnapshot(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Snapshot timeout')), 3000))
      ]);
      console.log('📊 Snapshot received:', snapshot);
    } catch (err) {
      console.error('❌ Snapshot error:', err.message);
      liveState.lastError = 'Snapshot failed';
      liveState.lastAction = 'error';
      liveState.lastRun = isoStamp();
      saveLiveStatus();
      return;
    }

    const price = Number(snapshot?.price);
    if (!price || Number.isNaN(price)) throw new Error('Snapshot price not available');

    liveState.lastRun = isoStamp();
    liveState.cycles += 1;
    liveState.lastError = null;

    // 🛑 Risk checks
    if (liveState.pnlToday < -liveState.maxDailyLoss) {
      console.log(`🛑 Max daily loss exceeded: ${liveState.pnlToday}`);
      liveState.running = false;
      liveState.lastAction = 'halted';
      saveLiveStatus();
      return;
    }

    if (liveState.position > liveState.maxPosition) {
      console.log(`🛑 Max position exceeded: ${liveState.position}`);
      liveState.running = false;
      liveState.lastAction = 'halted';
      saveLiveStatus();
      return;
    }

    let action = 'hold';
    let arbResult = null;

    if (snapshot.RSI < 70 || snapshot.Sentiment <= 0) {
      action = 'buy';
    }

    if (liveState.arbConfig.enabled) {
      try {
        arbResult = await scanArbitrage(liveState.arbConfig);
        console.log('📈 Arbitrage scan:', arbResult.best);

        if (arbResult.best && arbResult.best.netPct > liveState.arbConfig.minNetSpreadPct) {
          action = 'arbitrage';
          liveState.arb.last = isoStamp();
        }
      } catch (err) {
        console.error('❌ Arbitrage scan failed:', err.message);
      }
    }

    liveState.lastAction = action;

    if (action !== 'hold') {
      const notional = liveState.arbConfig.notional;
      const feeRate = 0.001;
      let pnl = 0;

      if (action === 'buy') {
        liveState.position += notional;
        liveState.entryPrice = price;
        liveState.balance -= notional;
      }

      if (action === 'arbitrage') {
        const sellValue = notional * price;
        const fees = sellValue * feeRate;
        pnl = sellValue - notional - fees;
        liveState.balance += sellValue - fees;
        liveState.pnlToday += pnl;
      }

      const trade = {
        timestamp: isoStamp(),
        type: action,
        price,
        notional,
        pnl: Number(pnl.toFixed(2)),
        balance: Number(liveState.balance.toFixed(2)),
        position: liveState.position,
        indicators: snapshot,
        arbitrage: arbResult?.best || null
      };

      appendLiveTrade(trade);
      liveState.tradesToday += 1;

      if (liveState.cooldownMs > 0) {
        liveState.nextAllowedTs = Date.now() + liveState.cooldownMs;
        console.log(`⏳ Cooldown activated for ${liveState.cooldownMs}ms`);
      }
    }

    saveLiveStatus({ price, indicators: snapshot, action });
    console.log('✅ Status saved');
  } catch (err) {
    liveState.lastError = err.message;
    liveState.lastAction = 'error';
    liveState.lastRun = isoStamp();
    saveLiveStatus();
    console.error('❌ Live cycle error:', err.message);
  }
}

app.post('/api/live-start', async (req, res) => {
  const { intervalMs, startingCash, maxDailyLoss, maxPosition, cooldownMs } = req.body || {};
  if (liveState.running) return res.status(400).json({ error: 'Live already running' });

  liveState.intervalMs = Number(intervalMs || liveState.intervalMs);
  liveState.startingCash = Number(startingCash || liveState.startingCash);
  liveState.balance = liveState.startingCash;
  liveState.position = 0;
  liveState.entryPrice = null;
  liveState.lastAction = 'idle';
  liveState.lastError = null;
  liveState.lastRun = null;
  liveState.cycles = 0;
  liveState.tradesToday = 0;
  liveState.pnlToday = 0;
  liveState.maxDailyLoss = Number(maxDailyLoss ?? liveState.maxDailyLoss);
  liveState.maxPosition = Number(maxPosition ?? liveState.maxPosition);
  liveState.cooldownMs = Number(cooldownMs || 0);
  liveState.nextAllowedTs = Date.now();

  if (liveTimer) clearInterval(liveTimer);
  liveState.running = true;

  try {
    console.log('🚀 Starting live mode...');
    await Promise.race([
      runLiveCycle(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Cycle timeout')), 5000))
    ]);
    console.log('✅ First cycle complete');
  } catch (err) {
    console.error('❌ Error during first cycle:', err.message);
    liveState.lastError = err.message;
  }

  liveTimer = setInterval(runLiveCycle, liveState.intervalMs);
  saveLiveStatus();
  res.json({ ok: true, live: liveState });
});

app.post('/api/live-stop', (req, res) => {
  if (liveTimer) clearInterval(liveTimer);
  liveTimer = null;
  liveState.running = false;
  liveState.lastAction = 'stopped';
  saveLiveStatus();
  res.json({ ok: true, live: liveState });
});

app.get('/api/live-status', (req, res) => {
  try {
    if (fs.existsSync(LIVE_STATUS_PATH)) {
      return res.json(JSON.parse(fs.readFileSync(LIVE_STATUS_PATH, 'utf8')));
    }
  } catch {}
  res.json({ ...liveState, timestamp: isoStamp() });
});

app.get('/api/live-trades', (req, res) => {
  try {
    if (fs.existsSync(LIVE_TRADES_PATH)) {
      return res.json(JSON.parse(fs.readFileSync(LIVE_TRADES_PATH, 'utf8')));
    }
    res.json([]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load live trades' });
  }
});

app.get('/insights', (req, res) => {
  try {
    const summaryPath = path.join(__dirname, '../logs/backtest_summary.json');
    const tradesPath = path.join(__dirname, '../logs/backtest_trades.json');

    const summary = JSON.parse(fs.readFileSync(summaryPath));
    const trades = JSON.parse(fs.readFileSync(tradesPath));

    res.json({ summary, trades });
  } catch (err) {
    console.error('❌ Failed to load insights:', err.message);
    res.status(500).json({ error: 'Insights not available' });
  }
});

app.get('/gemini-feedback', (req, res) => {
  try {
    const feedbackPath = path.join(__dirname, '../logs/gemini_insights.txt');
    const feedback = fs.readFileSync(feedbackPath, 'utf-8');
    res.type('text/plain').send(feedback);
  } catch (err) {
    console.error('❌ Failed to load Gemini feedback:', err.message);
    res.status(500).send('Gemini feedback not available');
  }
});

app.post('/api/arbitrage-config', (req, res) => {
  const { minNetSpreadPct, notional } = req.body || {};
  liveState.arbConfig.minNetSpreadPct = Number(minNetSpreadPct || liveState.arbConfig.minNetSpreadPct);
  liveState.arbConfig.notional = Number(notional || liveState.arbConfig.notional);
  saveLiveStatus();
  res.json(liveState.arbConfig);
});

app.post('/api/live-ping', async (req, res) => {
  await runLiveCycle();
  res.json({ ok: true, cycles: liveState.cycles, lastRun: liveState.lastRun });
});

app.get('/api/version', (req, res) => {
  res.json({ boot: BOOT_TS });
});

app.listen(4000, () => {
  console.log(`SentinelSniper backend running on port 4000 | boot=${BOOT_TS}`);
});