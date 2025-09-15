import requests
import json

def fetch_strategy(llm_url, strategy_name):
    response = requests.post(llm_url, json={"strategy": strategy_name})
    return response.json()

def log_strategy(strategy_name, trades_executed, pnl):
    with open("logs/strategy.log", "a") as f:
        f.write(f"{strategy_name} | Trades: {trades_executed} | PnL: {pnl}\n")
