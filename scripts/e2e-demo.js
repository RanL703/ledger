/**
 * End-to-End Demo Script
 *
 * Runs the complete AgentLedger flow:
 *   1. User creates a task with escrowed funds
 *   2. Agent polls, accepts, executes, submits proof
 *   3. Oracle verifies and posts verdict
 *   4. Escrow pays out with revenue splits
 *   5. Reputation updates
 *
 * Prerequisites:
 *   - Hardhat node running
 *   - Contracts deployed (deploy.js + setup-demo.js)
 *   - Agent server running on :8001
 *   - Oracle server running on :8002
 *
 * Usage: node scripts/e2e-demo.js
 */
const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

const SHARED = path.join(__dirname, "..", "packages", "shared");
const addresses = JSON.parse(
  fs.readFileSync(path.join(SHARED, "addresses.json"), "utf-8")
);
const loadABI = (name) =>
  JSON.parse(
    fs.readFileSync(path.join(SHARED, "abis", `${name}.json`), "utf-8")
  );

const RPC = "http://127.0.0.1:8545";
const AGENT_URL = "http://localhost:8001";
const ORACLE_URL = "http://localhost:8002";

// Hardhat test accounts
// Account #0 = deployer = agent owner
const AGENT_KEY =
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
// Account #3 = user (funded with SURGE)
const USER_KEY =
  "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6";

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const provider = new ethers.JsonRpcProvider(RPC);
  const userWallet = new ethers.Wallet(USER_KEY, provider);
  const agentWallet = new ethers.Wallet(AGENT_KEY, provider);

  const token = new ethers.Contract(
    addresses.SurgeToken,
    loadABI("SurgeToken"),
    userWallet
  );
  const taskManager = new ethers.Contract(
    addresses.TaskManager,
    loadABI("TaskManager"),
    userWallet
  );
  const registry = new ethers.Contract(
    addresses.AgentRegistry,
    loadABI("AgentRegistry"),
    provider
  );
  const reputation = new ethers.Contract(
    addresses.Reputation,
    loadABI("Reputation"),
    provider
  );

  console.log("╔══════════════════════════════════════════╗");
  console.log("║    AgentLedger End-to-End Demo           ║");
  console.log("╚══════════════════════════════════════════╝\n");

  // Step 0: Check agent is registered
  console.log("▸ Step 0: Verify agent registration");
  const agent = await registry.getAgent(0);
  console.log(`  Agent #0: owner=${agent[0]}, endpoint=${agent[1]}, price=${ethers.formatEther(agent[2])} SURGE`);
  console.log(`  Capabilities: ${agent[3].join(", ")}`);
  console.log(`  Reputation: ${agent[4].toString()}\n`);

  // Step 1: Check user balance
  console.log("▸ Step 1: Check user balance");
  const balance = await token.balanceOf(userWallet.address);
  console.log(`  User ${userWallet.address}: ${ethers.formatEther(balance)} SURGE\n`);

  // Step 2: Approve + Create Task
  const taskPrice = ethers.parseEther("1000");
  const prompt =
    "Research the current state of autonomous AI agents in 2025. Cover key players, architectures, and market trends.";
  const deadline = Math.floor(Date.now() / 1000) + 3600;
  const taskHash = ethers.keccak256(ethers.toUtf8Bytes(prompt));

  console.log("▸ Step 2: Approve token spend");
  const approveTx = await token.approve(addresses.EscrowVault, taskPrice);
  const approveReceipt = await approveTx.wait(1);
  console.log(`  ✅ Approved ${ethers.formatEther(taskPrice)} SURGE for EscrowVault (block ${approveReceipt.blockNumber})\n`);

  // Small delay to let the node process the nonce update
  await sleep(1000);

  console.log("▸ Step 3: Create task on-chain");
  const createTx = await taskManager.createTask(
    0,
    taskPrice,
    deadline,
    prompt,
    taskHash
  );
  const receipt = await createTx.wait(1);
  console.log(`  ✅ Task created! Tx: ${receipt.hash}`);

  // Find task ID from event
  const taskCount = await taskManager.getTaskCount();
  const taskId = Number(taskCount) - 1;
  console.log(`  Task ID: ${taskId}\n`);

  // Step 3: Agent polls and processes
  console.log("▸ Step 4: Agent polls for new tasks...");
  try {
    const pollResp = await fetch(`${AGENT_URL}/agent/poll`, {
      method: "POST",
    });
    const pollData = await pollResp.json();
    console.log(`  Agent response:`, JSON.stringify(pollData));
  } catch (e) {
    console.log(`  ⚠ Agent not running. Using direct execution...`);
    // Execute directly via agent API
    try {
      const execResp = await fetch(`${AGENT_URL}/agent/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task_id: taskId, prompt }),
      });
      const execData = await execResp.json();
      console.log(`  Agent execution started:`, execData);
    } catch (e2) {
      console.log(
        `  ❌ Agent not available. Simulating agent actions on-chain...`
      );
      // Simulate agent accepting and submitting
      const tmAgent = new ethers.Contract(
        addresses.TaskManager,
        loadABI("TaskManager"),
        agentWallet
      );
      await (await tmAgent.acceptTask(taskId)).wait();
      console.log("  ✅ Task accepted (simulated)");
      await (await tmAgent.startTask(taskId)).wait();
      console.log("  ✅ Task in progress (simulated)");

      const proofHash = ethers.keccak256(
        ethers.toUtf8Bytes("simulated proof for demo")
      );
      await (
        await tmAgent.submitProof(taskId, "http://localhost:8001/proofs/proof_0.json", proofHash)
      ).wait();
      console.log("  ✅ Proof submitted (simulated)\n");
    }
  }

  // Wait for agent to finish
  console.log("\n▸ Step 5: Waiting for agent to complete...");
  let taskStatus;
  for (let i = 0; i < 30; i++) {
    await sleep(2000);
    const task = await taskManager.getTask(taskId);
    taskStatus = Number(task.status);
    const statusNames = [
      "CREATED",
      "ACCEPTED",
      "IN_PROGRESS",
      "SUBMITTED",
      "VERIFIED",
      "PAID",
      "REFUNDED",
    ];
    console.log(`  [${i + 1}] Status: ${statusNames[taskStatus]}`);

    if (taskStatus >= 3) break; // SUBMITTED or beyond
  }

  if (taskStatus < 3) {
    console.log("  ⚠ Task not submitted yet after waiting. Check agent logs.\n");
  }

  // Step 6: Oracle verification
  if (taskStatus === 3) {
    console.log("\n▸ Step 6: Oracle verification...");
    try {
      const verifyResp = await fetch(`${ORACLE_URL}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task_id: taskId }),
      });
      const verdict = await verifyResp.json();
      console.log(`  Verdict: ${verdict.verdict}`);
      console.log(`  Reason: ${verdict.reason}`);
      console.log(`  Tx: ${verdict.tx_hash}\n`);
    } catch (e) {
      console.log(`  ❌ Oracle not available: ${e.message}\n`);
    }
  }

  // Step 7: Check final state
  console.log("▸ Step 7: Final state");
  const finalTask = await taskManager.getTask(taskId);
  const statusNames = [
    "CREATED",
    "ACCEPTED",
    "IN_PROGRESS",
    "SUBMITTED",
    "VERIFIED",
    "PAID",
    "REFUNDED",
  ];
  console.log(`  Task status: ${statusNames[Number(finalTask.status)]}`);
  console.log(`  Verdict pass: ${finalTask.verdictPass}`);
  console.log(`  Verdict reason: ${finalTask.verdictReason}`);
  console.log(`  Proof URI: ${finalTask.proofURI}`);

  // Check reputation
  const rep = await reputation.getFullScore(0);
  console.log(`\n  Reputation — Successes: ${rep[0]}, Failures: ${rep[1]}, Score: ${rep[2]}`);

  // Check balances
  const userBalAfter = await token.balanceOf(userWallet.address);
  const agentBal = await token.balanceOf(agentWallet.address);
  console.log(`\n  User balance after: ${ethers.formatEther(userBalAfter)} SURGE`);
  console.log(`  Agent balance: ${ethers.formatEther(agentBal)} SURGE`);

  console.log("\n╔══════════════════════════════════════════╗");
  console.log("║    Demo Complete!                        ║");
  console.log("╚══════════════════════════════════════════╝");
}

main().catch(console.error);
