# SentinelSniper Bot

A modular trading bot powered by LLM-driven strategy logic.  
Includes dynamic strategy packs, logging, and API endpoints for real-time feedback.

## Features
- Strategy injection via LLM API
- Modular pack system
- Logging for Grafana dashboards
- Flask-based backend endpoint

## Repo Layout
- `strategy/packs/` → JSON strategy definitions
- `modules/strategy_client.py` → LLM logic fetcher
- `backend/api/log_strategy.py` → Logging endpoint
