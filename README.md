# Solana Token Due-Diligence Agent

Built for **Long Tail: AI Agents with Coingecko Data** (CoinGecko API × Superteam), build window 1–15 Dec 2026.

Paste a Solana mint address. The agent gathers live CoinGecko market, pool, holder and security data plus read-only Solana RPC facts, scores the risk signals deterministically, and writes a short memo where every figure traces to a named source. **No trading, no wallet, no funds moved.**

![Agent UI](docs/screenshots/01-agent-ui.png)
![Sample report](docs/screenshots/02-sample-report.png)
![Memo output](docs/screenshots/03-memo.png)

## Setup

Requires Node.js 20+. No dependencies to install.

```bash
cp .env.example .env
# Put your hackathon Analyst key in .env as COINGECKO_API_KEY (never commit .env)
npm start
# open http://localhost:4173
```

CLI:

```bash
npm run agent -- So11111111111111111111111111111111111111112
npm run agent -- --sample So11111111111111111111111111111111111111112  # offline UI fixture, clearly labeled
npm test
```

## How Coingecko API is used

CoinGecko data is the core of the product. Live mode calls, server-side only (key never reaches the browser):

- `GET /onchain/networks/solana/tokens/{address}/info` — name, GT Score, holders, mint/freeze authority
- `GET /onchain/networks/solana/tokens/{address}?include=top_pools` — price, market cap/FDV, pool liquidity, 24h volume
- `GET /onchain/simple/networks/solana/token_price/{address}` — price cross-check
- `GET /onchain/networks/solana/tokens/{address}/top_holders` — holder concentration (Analyst plan)

Failed sections are reported as data gaps instead of being invented. Attribution “Data by CoinGecko API” is shown in the UI and memo. The 0–100 score and verdict are computed by this agent, not CoinGecko fields, and the UI says so.

## How Solana is used

Solana onchain data via read-only JSON-RPC (`getAccountInfo`, `getTokenSupply`, `getTokenLargestAccounts`) verifies mint/freeze authority, decimals, supply and largest-account concentration directly from chain. No signing, no transactions.

## What the agent checks

Mint/freeze authority still active, liquidity depth, 24h volume vs liquidity (churn risk), top-10 holder concentration, GT Score, and pool age. Unknown data lowers the score and is called out — the agent is designed to say “unknown” rather than hallucinate.

## Demo

See `DEMO-SCRIPT.md` (≤3 minutes). Sample mode exists only so judges can review the UI without a key; it is labeled as fixture data everywhere and is never presented as live results.

Research only. Not financial advice.
