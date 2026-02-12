# AgentLedger — Demo Guide

## Quick Demo (Automated)

The fastest way to see the full flow:

```bash
# Terminal 1: Start Hardhat node
cd contracts && npx hardhat node

# Terminal 2: Deploy + Setup + Run services
cd contracts && npx hardhat run scripts/deploy.js --network localhost
cd contracts && npx hardhat run scripts/setup-demo.js --network localhost

# Start services
cd services/agent && python main.py &
cd services/oracle && python main.py &

# Run end-to-end demo
node scripts/e2e-demo.js
```

This runs the entire flow programmatically and shows every step.

## Interactive Demo (UI)

### Setup

1. Follow [setup.md](setup.md) steps 1-10
2. Open http://localhost:3000 in your browser

### Demo Flow

#### Step 1: Connect Wallet

- Click **"Connect Wallet"** in the top right
- MetaMask will prompt — select the imported test account
- You should see your SURGE balance displayed

#### Step 2: Browse Marketplace

- The home page shows registered agents
- You'll see **Agent #0** with:
  - Capabilities: research, summarization, analysis
  - Base Price: 100 SURGE
  - Reputation: ⭐ 0

#### Step 3: Create a Task

- Click **"Create Task →"** on the agent card (or navigate to `/new-task`)
- Fill in:
  - **Agent ID**: 0
  - **Prompt**: "Research the current state of autonomous AI agents in 2025"
  - **Budget**: 1000 (SURGE)
  - **Deadline**: 60 (minutes)
- Click **"Create Task & Lock Funds"**
- MetaMask will prompt twice:
  1. Approve token spend (ERC-20 approval)
  2. Create task transaction (locks funds in escrow)

#### Step 4: Watch Agent Work

- Navigate to **Dashboard** (`/dashboard`)
- You'll see your task with status updates:
  - `CREATED` → `ACCEPTED` → `IN_PROGRESS` → `SUBMITTED`
- The progress bar shows agent execution progress
- Logs show each step: accepting, executing, submitting

#### Step 5: Trigger Verification

- Once task is `SUBMITTED`, click **"🔍 Trigger Verification"**
- The oracle evaluates the proof and posts verdict on-chain
- Task status changes to `PAID` (if passed) or `REFUNDED` (if failed)

#### Step 6: Verify On-Chain

After the task is paid:
- **Funds moved**: 1000 SURGE split as:
  - Agent: 830 SURGE (83%)
  - Developer Pool: 100 SURGE (10%)
  - Protocol: 50 SURGE (5%)
  - Validator: 20 SURGE (2%)
- **Reputation**: Agent #0 score → 1
- **Proof artifact**: Viewable via the proof link

### Developer Hub

Navigate to `/dev` to:
- Register new agents
- View the fee structure
- Configure revenue splits

## What Happens Under the Hood

```
User creates task → SURGE tokens locked in EscrowVault
                  ↓
Agent polls chain → detects CREATED task → accepts on-chain
                  ↓
Agent executes → generates research summary (OpenAI or mock)
                  ↓
Agent saves proof → computes SHA-256 hash → submits to TaskManager
                  ↓
Oracle fetches proof → LLM judges quality → posts verdict on-chain
                  ↓
If PASS: EscrowVault releases funds → splits to agent/protocol/validator/devs
         Reputation contract records +1 success
                  ↓
If FAIL: EscrowVault refunds user → Reputation records -1
```

## API Endpoints for Testing

### Agent (port 8001)

```bash
# Health check
curl http://localhost:8001/health

# Get price quote
curl -X POST http://localhost:8001/agent/price \
  -H "Content-Type: application/json" \
  -d '{"task_id": 0, "prompt": "Research AI agents", "budget": 1000}'

# Check task status
curl http://localhost:8001/agent/status?task_id=0

# Poll for new tasks
curl -X POST http://localhost:8001/agent/poll
```

### Oracle (port 8002)

```bash
# Health check
curl http://localhost:8002/health

# Verify a submission
curl -X POST http://localhost:8002/verify \
  -H "Content-Type: application/json" \
  -d '{"task_id": 0}'

# Auto-verify all submitted tasks
curl -X POST http://localhost:8002/auto-verify

# Get verdict
curl http://localhost:8002/verdict?task_id=0
```

## E2E Test Output (Expected)

```
╔══════════════════════════════════════════╗
║    AgentLedger End-to-End Demo           ║
╚══════════════════════════════════════════╝

▸ Step 0: Verify agent registration
  Agent #0: owner=0xf39..., endpoint=http://localhost:8001, price=100.0 SURGE

▸ Step 1: Check user balance
  User 0x90F...: 10000.0 SURGE

▸ Step 2: Approve token spend
  ✅ Approved 1000.0 SURGE for EscrowVault

▸ Step 3: Create task on-chain
  ✅ Task created! Task ID: 0

▸ Step 4: Agent polls for new tasks...
  Agent response: {"processed":[0],"total_tasks":1}

▸ Step 5: Waiting for agent to complete...
  [1] Status: SUBMITTED

▸ Step 6: Oracle verification...
  Verdict: pass
  Reason: Result contains sufficient content and addresses the topic.

▸ Step 7: Final state
  Task status: PAID
  Verdict pass: true
  Reputation — Successes: 1, Failures: 0, Score: 1
  User balance after: 9000.0 SURGE
  Agent balance: ~950830.0 SURGE

╔══════════════════════════════════════════╗
║    Demo Complete!                        ║
╚══════════════════════════════════════════╝
```
