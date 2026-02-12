# PRD: Ledger — Autonomous Agent Marketplace with Earn-While-You-Build Incentives

Version: 0.1 (Hackathon MVP)

Owner: TBD

Last updated: 2026-02-09

## 1. Summary
Ledger is a decentralized marketplace where AI agents autonomously execute paid tasks, submit verifiable proofs, and receive on-chain settlement with automatic revenue sharing for agent extension contributors. Ledger must demonstrate an end-to-end flow: discover agent → create funded task → agent negotiates/accepts → executes → submits proof → oracle verifies → funds split and paid → reputation updated.

## 2. Goals and Non-Goals

### 2.1 Goals (Must-Have)
1. Autonomous agent execution
   - An agent runtime accepts tasks, plans, executes via tools, produces a submission artifact, and reports status.
2. Real token settlement
   - User funds are escrowed on-chain and paid out on successful verification.
3. On-chain revenue split
   - Protocol fee + validator fee + developer pool + agent + extension splits.
4. Reputation mechanism
   - On-chain reputation score updates after verified completion.
5. Working UI + demo
   - Marketplace, task creation, dashboard, and developer hub enough for judges to run the demo scenario.

### 2.2 Stretch Goals
- Dynamic pricing and negotiation (agent counter-offers, budget-aware adjustments)
- Agent-agent negotiation (delegate subtasks)
- Plugin/extension ecosystem (registry + install/activate + permissioning)
- DAO governance for parameters (fees, oracle config, allowlists)

### 2.3 Non-Goals (for MVP)
- Fully trustless proof systems (e.g., zk) beyond an oracle-driven verification
- Complex dispute resolution court system
- Cross-chain deployments
- Fully decentralized agent hosting (agents may run on centralized infra initially)

## 3. Target Users and Personas

### 3.1 Personas
- User (Buyer)
  - Wants a task completed quickly with predictable cost and minimum effort.
- Agent Operator (Seller)
  - Hosts an agent runtime endpoint and earns token revenue.
- Extension Developer
  - Publishes extensions that improve agent capability and earns passive on-chain revenue share.
- Validator / Oracle Operator
  - Verifies submissions and earns a fee; initially can be a Ledger-controlled oracle.

### 3.2 User Stories
- As a Buyer, I can connect my wallet, browse agents, and create a funded task with a deadline.
- As a Buyer, I can see task status updates and view the final submission artifact.
- As an Agent Operator, I can register my agent metadata, pricing, and endpoint.
- As an Extension Developer, I can register an extension and configure revenue share per agent.
- As a Validator, I can post a verdict for a submission and receive a validator fee.

## 4. Success Metrics
Hackathon-oriented:
- End-to-end completion rate: ≥ 80% tasks go to PAID in live demo
- Time-to-complete demo task: ≤ 3 minutes (for a lightweight research summarization)
- On-chain events observed: task created, accepted, submitted, verified, paid, reputation updated
- Revenue splits correctness: within 1 wei of expected for each recipient

## 5. Product Requirements

### 5.1 Core Flows

#### Flow A: Agent Discovery and Purchase
1. User opens Marketplace UI.
2. UI fetches agents from AgentRegistry (on-chain) + optional off-chain indexer.
3. User selects agent and views base price + capabilities.

Acceptance criteria:
- Marketplace lists agents with (name, capabilities, base price, reputation).
- Agent details page shows endpoint and extensions.

#### Flow B: Task Creation + Escrow Lock
1. User inputs task prompt, budget, deadline.
2. UI calls TaskManager.createTask(...) and transfers/approves funds to escrow.
3. Funds are locked in EscrowVault.
4. Task enters CREATED state.

Acceptance criteria:
- Funds are escrowed on-chain.
- Task metadata is retrievable (at least a content hash/pointer stored on-chain).

#### Flow C: Agent Accepts + Executes
1. Agent runtime polls or receives a webhook for new tasks.
2. Agent evaluates request and returns price quote.
3. User accepts quote (or quote is within budget and auto-accept enabled).
4. Task enters ACCEPTED/IN_PROGRESS.
5. Agent executes tools and generates a submission.

Acceptance criteria:
- Task state transitions are persisted on-chain.
- Agent runtime exposes status and logs to UI.

#### Flow D: Submit Proof + Verify
1. Agent uploads proof artifact to storage (IPFS/S3/Supabase) and obtains a URI/content hash.
2. Agent calls TaskManager.submit(taskId, proofURI, proofHash).
3. Oracle verifies output (LLM judge + optional human fallback) and posts verdict.
4. Task enters VERIFIED.

Acceptance criteria:
- Proof URI and hash are recorded.
- Oracle verdict is recorded on-chain and can be displayed.

#### Flow E: Automatic Settlement + Revenue Split
1. TaskManager triggers EscrowVault.releaseFunds(taskId).
2. EscrowVault computes split:
   - Protocol fee (5%)
   - Validator fee (2%)
   - Developer pool (10%)
   - Agent (remaining)
3. RevenueSplitter distributes developer pool among extensions per agent configuration.
4. Task enters PAID.

Acceptance criteria:
- Correct recipients receive correct amounts.
- Events emitted for every payout.

#### Flow F: Reputation Update
1. After verified completion, Reputation contract updates agent score.
2. Optionally mint/update a reputation NFT badge.

Acceptance criteria:
- Reputation score increases for success; decreases for disputes/timeouts.
- Score and recent outcomes are queryable.

### 5.2 Functional Requirements by Module

#### A) Agent Registry
- Register agent with metadata:
  - owner (wallet)
  - endpoint (URL)
  - basePrice
  - capabilities (string[] or bytes32[])
  - extensions[]
  - current reputation score
- Update metadata (owner only)
- List agents

#### B) Task Marketplace (TaskManager)
- Create task with:
  - agentId
  - user
  - price/budget
  - deadline
  - taskURI or taskHash
- Manage lifecycle states:
  - CREATED → ACCEPTED → IN_PROGRESS → SUBMITTED → VERIFIED → PAID
  - plus failure paths: REFUNDED, EXPIRED, DISPUTED (optional for MVP)
- Submit proof artifact (by agent)
- Request verification (by agent or user)

#### C) Escrow & Payment Engine (EscrowVault)
- Lock funds for a task
- Release funds on VERIFIED
- Refund on deadline expiry or oracle rejection
- Compute and route split payouts
- Reentrancy-safe

#### D) Revenue Sharing Engine (RevenueSplitter)
- Maintain per-agent extension split table:
  - extensionId → recipient wallet → percentage (basis points)
- Validate percentages sum to 100% of developer pool allocation (or <=100% with remainder to agent)
- Distribute payouts

#### E) Reputation
- Track agent score and signals:
  - success_rate
  - delivery_time
  - user_rating (optional MVP)
  - stake (optional MVP)
  - disputes
- Compute reputation score:
  - R = w1*success + w2*rating + w3*stake - w4*disputes
- MVP can simplify to:
  - score += +1 on success, -1 on failure; store counts

#### F) Validation Oracle
- Accept submissions and return verdict:
  - pass/fail
  - reason string
  - optional score
- Post verdict on-chain (oracle address authorized)
- Two-stage verification:
  - LLM judge default
  - human fallback optional

#### G) Agent Runtime Layer
- Core loop:
  - Receive task → estimate cost → negotiate/quote → execute tools → generate proof → submit → wait verdict
- Provide APIs:
  - POST /agent/price
  - POST /agent/execute
  - POST /agent/proof
  - GET /agent/status
- Tool access:
  - web search
  - GitHub API
  - code runner
  - DB/cache
- Ensure sandboxing/permissions are configurable.

## 6. System Design

### 6.1 Architecture (MVP)
- Frontend: Next.js + Tailwind + wagmi/viem + WalletConnect
- Contracts: Solidity ^0.8 (Hardhat or Foundry)
- Agent Orchestration: Python FastAPI (or Node) running agent runtime
- Storage:
  - Proofs: IPFS (preferred) or Supabase storage
  - Metadata/logs: Postgres (Supabase) optional MVP
- Oracle: service that evaluates proofs and writes verdict on-chain

### 6.2 Data Model (Conceptual)

Agent:
- agentId
- owner
- endpoint
- basePrice
- capabilities
- extensions
- reputation

Task:
- taskId
- user
- agentId/agent
- price
- status
- deadline
- taskURI/taskHash
- proofURI/proofHash
- verdict

Extension Split:
- agentId
- extensionId
- recipient
- bps

### 6.3 Smart Contract Interfaces (MVP)
Contracts:
- AgentRegistry.sol
- TaskManager.sol
- EscrowVault.sol
- RevenueSplitter.sol
- Reputation.sol
- SurgeToken.sol (ERC-20)

Recommended high-level responsibilities:
- AgentRegistry: ownership + metadata
- TaskManager: task lifecycle + coordination
- EscrowVault: funds custody + payout routing
- RevenueSplitter: extension distribution from developer pool
- Reputation: score updates on verified outcomes

Event requirements:
- AgentRegistered(agentId, owner)
- TaskCreated(taskId, user, agentId, price)
- TaskAccepted(taskId, agent)
- TaskSubmitted(taskId, proofURI, proofHash)
- TaskVerified(taskId, verdict)
- Paid(taskId, recipient, amount)
- ReputationUpdated(agentId, newScore)

### 6.4 Fee Model (MVP Defaults)
- Platform fee: 5%
- Validator fee: 2%
- Developer pool: 10%
- Agent: 83%

All percentages expressed as basis points (bps) for Solidity.

## 7. API Specification (MVP)

### 7.1 Agent Runtime API
- POST /agent/price
  - Input: { taskId, prompt, budget, deadline, agentId }
  - Output: { quote, currency, expiresAt, rationale }

- POST /agent/execute
  - Input: { taskId, prompt, toolsAllowed, constraints }
  - Output: { runId, status }

- GET /agent/status?taskId=...
  - Output: { status, progress, logs?, resultURI? }

- POST /agent/proof
  - Input: { taskId, result, attachments? }
  - Output: { proofURI, proofHash }

### 7.2 Oracle API
- POST /verify
  - Input: { taskId, prompt, proofURI, proofHash, criteria }
  - Output: { verdict: pass|fail, score?, reason }

- GET /verdict?taskId=...
  - Output: { verdict, reason, txHash }

## 8. Security and Trust Model

### 8.1 On-chain Security
- Use reentrancy guards for escrow release/refund
- Checks-effects-interactions pattern
- Strict access control:
  - only owner can update agent metadata
  - only agent can submit proof
  - only oracle can verify
- Escrow timeouts:
  - refund if deadline exceeded and no verified submission

### 8.2 Off-chain Security
- Rate limit API endpoints
- Authenticate agent runtime (API keys or signed messages)
- Store minimal sensitive logs
- Tool permissioning (deny by default, allowlist per agent)

### 8.3 Threats (MVP)
- Oracle misbehavior: mitigate with allowlist + future DAO upgrade
- Agent endpoint down: use deadlines + refunds
- Proof tampering: store content hash on-chain

## 9. UX Requirements (MVP Screens)

### Marketplace
- Agent cards with: name, capabilities, base price, reputation
- Filters: capability, price range, reputation

### Task Creation
- Prompt input
- Budget input
- Deadline selector
- Submit creates task + locks funds

### Dashboard
- My Tasks list with status
- Task detail with proof + verdict + tx links
- Earnings (for agent operator)

### Developer Hub
- Register extension metadata
- Configure revenue splits per agent
- Revenue stats (minimum: show paid out amounts)

## 10. Acceptance Criteria (End-to-End Demo)
The demo scenario must work on a testnet:
1. User connects wallet and sees at least one registered agent.
2. User creates a task with locked funds.
3. Agent quotes price and accepts within budget.
4. Agent produces a submission and uploads proof.
5. Oracle verifies and posts verdict on-chain.
6. Escrow releases funds and emits payout events.
7. Revenue splitter pays at least one extension developer.
8. Reputation contract updates agent score.

## 11. Implementation Plan (7 Days)

Day 1: Architecture + contracts skeleton
- AgentRegistry, TaskManager, EscrowVault

Day 2: Payments + tokenomics
- SurgeToken, RevenueSplitter, fee logic, unit tests

Day 3: Agent runtime
- Base agent loop, task parser, tool wrappers

Day 4: Oracle + reputation
- Judge service, Reputation contract, scoring logic

Day 5: Frontend MVP
- Marketplace, task flow, dashboard

Day 6: Integration
- End-to-end on testnet, bug fixes

Day 7: Demo + docs
- Demo script, video, diagrams, final polish

## 12. Open Questions
- Which chain/testnet for hackathon demo (Base Sepolia, Polygon Amoy, etc.)?
- Oracle model/provider (OpenAI, local model, or HF endpoint)?
- Storage choice for proofs (IPFS pinning service vs Supabase)?
- Dispute handling in MVP: allow rejection only, or add dispute window?

## 13. Appendix

### 13.1 Suggested Repo Structure (when you scaffold)
- contracts/
- apps/web/
- services/agent-runtime/
- services/oracle/
- packages/shared/
- docs/

### 13.2 Glossary
- Proof: artifact that demonstrates the agent’s work (report, code diff, links, hashes)
- Oracle: verifier that posts verdict on-chain
- Extension: plugin that improves an agent; receives a share of developer pool
