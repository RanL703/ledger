# AgentLedger — Setup Guide

## Prerequisites

- **Node.js** ≥ 18
- **Python** ≥ 3.10
- **MetaMask** browser extension (for frontend interaction)

## Repository Structure

```
/contracts          — Solidity smart contracts (Hardhat)
/apps/web           — Next.js frontend
/services/agent     — Python FastAPI agent runtime
/services/oracle    — Python FastAPI oracle/verifier
/packages/shared    — Shared ABIs and addresses (auto-generated)
/scripts            — Startup and demo scripts
/docs               — Documentation
```

## Step-by-Step Setup

### 1. Install Contract Dependencies

```bash
cd contracts
npm install
```

### 2. Install Frontend Dependencies

```bash
cd apps/web
npm install
```

### 3. Install Python Dependencies

```bash
pip install -r services/agent/requirements.txt
pip install -r services/oracle/requirements.txt
```

Or if using a virtual environment:
```bash
python -m venv .venv
source .venv/bin/activate
pip install -r services/agent/requirements.txt
```

### 4. Start Hardhat Local Node

```bash
cd contracts
npx hardhat node
```

Keep this running in a separate terminal. It provides:
- Local Ethereum network at `http://127.0.0.1:8545`
- 20 funded test accounts with known private keys
- Chain ID: `31337`

### 5. Deploy Contracts

In a new terminal:
```bash
cd contracts
npx hardhat run scripts/deploy.js --network localhost
```

This will:
- Deploy all 6 contracts (SurgeToken, AgentRegistry, EscrowVault, RevenueSplitter, Reputation, TaskManager)
- Wire up permissions (EscrowVault & Reputation owned by TaskManager)
- Set oracle wallet
- Write addresses to `packages/shared/addresses.json`
- Write ABIs to `packages/shared/abis/`

### 6. Setup Demo Data

```bash
cd contracts
npx hardhat run scripts/setup-demo.js --network localhost
```

This will:
- Register a demo Research Agent (Agent #0)
- Fund test accounts #3-#7 with 10,000 SURGE each

### 7. Configure Services

The agent and oracle services load configuration from `.env` files and the shared addresses file.

**Agent** (`services/agent/.env`):
```
RPC_URL=http://127.0.0.1:8545
CHAIN_ID=31337
AGENT_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
AGENT_ID=0
AGENT_PORT=8001
OPENAI_API_KEY=        # Optional: leave blank for mock mode
```

**Oracle** (`services/oracle/.env`):
```
RPC_URL=http://127.0.0.1:8545
CHAIN_ID=31337
ORACLE_PRIVATE_KEY=0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
ORACLE_PORT=8002
OPENAI_API_KEY=        # Optional: leave blank for mock mode
```

### 8. Start Agent Server

```bash
cd services/agent
python main.py
```

Agent API will be available at `http://localhost:8001`.

### 9. Start Oracle Server

```bash
cd services/oracle
python main.py
```

Oracle API will be available at `http://localhost:8002`.

### 10. Start Frontend

```bash
cd apps/web
npm run dev
```

Frontend will be at `http://localhost:3000`.

### 11. Configure MetaMask

1. Add Hardhat Network:
   - Network Name: `Hardhat Local`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency: `ETH`

2. Import a test account (Account #3 has SURGE tokens):
   - Private Key: `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6`

3. Add SURGE Token:
   - Token Address: (see `packages/shared/addresses.json` → SurgeToken)

## OpenAI Configuration (Optional)

If you set `OPENAI_API_KEY` in the agent and oracle `.env` files, the services will use real LLM calls:
- Agent uses GPT to generate research summaries
- Oracle uses GPT to judge result quality

Without the API key, both services use mock mode:
- Agent generates a template research report
- Oracle passes submissions that have sufficient content

## Contract Tests

```bash
cd contracts
npx hardhat test
```

## Ports Summary

| Service  | Port | URL                    |
|----------|------|------------------------|
| Hardhat  | 8545 | http://127.0.0.1:8545  |
| Agent    | 8001 | http://localhost:8001   |
| Oracle   | 8002 | http://localhost:8002   |
| Frontend | 3000 | http://localhost:3000   |
