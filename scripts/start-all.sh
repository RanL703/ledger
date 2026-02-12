#!/bin/bash
# Ledger — Full stack startup script
# Usage: ./scripts/start-all.sh

set -e

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
echo "🚀 Starting Ledger from $ROOT_DIR"

# 1. Start Hardhat node
echo ""
echo "━━━ Step 1: Starting Hardhat node ━━━"
cd "$ROOT_DIR/contracts"
npx hardhat node > /tmp/hardhat.log 2>&1 &
HARDHAT_PID=$!
echo "Hardhat PID: $HARDHAT_PID"
sleep 4

# Check if running
if curl -s -X POST http://127.0.0.1:8545 -H "Content-Type: application/json" \
   -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' > /dev/null 2>&1; then
  echo "✅ Hardhat node running"
else
  echo "❌ Hardhat node failed to start"
  exit 1
fi

# 2. Deploy contracts
echo ""
echo "━━━ Step 2: Deploying contracts ━━━"
npx hardhat run scripts/deploy.js --network localhost

# 3. Setup demo data
echo ""
echo "━━━ Step 3: Setting up demo data ━━━"
npx hardhat run scripts/setup-demo.js --network localhost

# 4. Start Agent server
echo ""
echo "━━━ Step 4: Starting Agent server ━━━"
cd "$ROOT_DIR/services/agent"
python main.py > /tmp/agent.log 2>&1 &
AGENT_PID=$!
echo "Agent PID: $AGENT_PID"
sleep 2

# 5. Start Oracle server
echo ""
echo "━━━ Step 5: Starting Oracle server ━━━"
cd "$ROOT_DIR/services/oracle"
python main.py > /tmp/oracle.log 2>&1 &
ORACLE_PID=$!
echo "Oracle PID: $ORACLE_PID"
sleep 2

# 6. Start Frontend
echo ""
echo "━━━ Step 6: Starting Frontend ━━━"
cd "$ROOT_DIR/apps/web"
npm run dev > /tmp/frontend.log 2>&1 &
FRONTEND_PID=$!
echo "Frontend PID: $FRONTEND_PID"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Ledger is running!"
echo ""
echo "  Frontend:  http://localhost:3000"
echo "  Agent API: http://localhost:8001"
echo "  Oracle:    http://localhost:8002"
echo "  Hardhat:   http://localhost:8545"
echo ""
echo "PIDs:"
echo "  Hardhat:  $HARDHAT_PID"
echo "  Agent:    $AGENT_PID"
echo "  Oracle:   $ORACLE_PID"
echo "  Frontend: $FRONTEND_PID"
echo ""
echo "To stop: kill $HARDHAT_PID $AGENT_PID $ORACLE_PID $FRONTEND_PID"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Wait for any to exit
wait
