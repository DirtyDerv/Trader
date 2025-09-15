#!/bin/bash

# === CONFIG ===
REPO_NAME="Trader"
GITHUB_USER="DirtyDerv"
REMOTE_SSH="git@github.com:$GITHUB_USER/$REPO_NAME.git"
BRANCH="main"

echo "🔧 Initializing Git repo..."
git init
git remote add origin "$REMOTE_SSH"

echo "📁 Creating modular structure..."
mkdir -p strategy/packs
mkdir -p modules
mkdir -p backend/api
mkdir -p logs

# === Strategy Pack Template ===
cat <<EOF > strategy/packs/SentinelSniper.json
{
  "name": "SentinelSniper",
  "indicators": ["RSI", "EMA", "Sentiment"],
  "entryLogic": "If RSI < 30 and sentiment is bullish, enter long",
  "exitLogic": "If RSI > 70 or sentiment turns bearish, exit",
  "risk": {
    "maxDrawdown": 0.05,
    "stopLoss": 0.02
  }
}
EOF

# === Strategy Client ===
cat <<EOF > modules/strategy_client.py
import requests
import json

def fetch_strategy(llm_url, strategy_name):
    response = requests.post(llm_url, json={"strategy": strategy_name})
    return response.json()

def log_strategy(strategy_name, trades_executed, pnl):
    with open("logs/strategy.log", "a") as f:
        f.write(f"{strategy_name} | Trades: {trades_executed} | PnL: {pnl}\\n")
EOF

# === Backend Logging Endpoint ===
cat <<EOF > backend/api/log_strategy.py
from flask import Flask, request

app = Flask(__name__)

@app.route('/log_strategy', methods=['POST'])
def log_strategy():
    data = request.json
    print(f"Logging strategy: {data}")
    return {"status": "ok"}, 200

if __name__ == "__main__":
    app.run(port=5000)
EOF

# === README ===
cat <<EOF > README.md
# SentinelSniper Bot

Modular trading bot powered by LLM-driven strategy logic.  
Includes dynamic strategy packs, logging, and API endpoints for real-time feedback.

## Features
- Strategy injection via LLM API
- Modular pack system
- Logging for Grafana dashboards
- Flask-based backend endpoint

## Repo Layout
- \`strategy/packs/\` → JSON strategy definitions
- \`modules/strategy_client.py\` → LLM logic fetcher
- \`backend/api/log_strategy.py\` → Logging endpoint
EOF

echo "📦 Committing and pushing..."
git add .
git commit -m "Initial commit: Modular bot structure with LLM client and logging"
git branch -M "$BRANCH"
git push -u origin "$BRANCH"

echo "✅ Repo pushed and optimized: $REMOTE_SSH"