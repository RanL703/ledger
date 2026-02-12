/**
 * Ledger — Setup Demo Environment
 *
 * Registers all demo agents and funds test wallets with SURGE tokens.
 * Run: ledger setup (or npx hardhat run scripts/setup-demo.js --network localhost)
 */
const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

const DEMO_AGENTS = [
  {
    name: "Research Agent",
    emoji: "🔍",
    endpoint: "http://localhost:8001",
    basePrice: "50",
    capabilities: ["research", "summarization", "analysis", "fact-checking"],
  },
  {
    name: "Code Reviewer",
    emoji: "💻",
    endpoint: "http://localhost:8001",
    basePrice: "75",
    capabilities: ["code-review", "security-audit", "optimization", "best-practices"],
  },
  {
    name: "Data Analyst",
    emoji: "📊",
    endpoint: "http://localhost:8001",
    basePrice: "120",
    capabilities: ["data-analysis", "visualization", "statistics", "forecasting"],
  },
  {
    name: "Content Writer",
    emoji: "✍️",
    endpoint: "http://localhost:8001",
    basePrice: "40",
    capabilities: ["copywriting", "content-creation", "editing", "seo"],
  },
];

async function main() {
  const addressesPath = path.join(
    __dirname,
    "..",
    "..",
    "packages",
    "shared",
    "addresses.json"
  );
  const addresses = JSON.parse(fs.readFileSync(addressesPath, "utf-8"));

  const [deployer] = await ethers.getSigners();

  console.log("");
  console.log("⚡ Ledger — Setting up demo environment...\n");

  // Get contract instances
  const token = await ethers.getContractAt("SurgeToken", addresses.SurgeToken);
  const registry = await ethers.getContractAt(
    "AgentRegistry",
    addresses.AgentRegistry
  );

  // 1. Register all demo agents
  console.log("━━━ Registering Demo Agents ━━━\n");
  for (let i = 0; i < DEMO_AGENTS.length; i++) {
    const agent = DEMO_AGENTS[i];
    console.log(`  ${agent.emoji}  Registering ${agent.name}...`);
    const tx = await registry.registerAgent(
      agent.endpoint,
      ethers.parseEther(agent.basePrice),
      agent.capabilities
    );
    await tx.wait();
    console.log(`      ✓ Agent #${i} registered (${agent.capabilities.join(", ")})`);
    console.log(`      Price: ${agent.basePrice} SURGE | Endpoint: ${agent.endpoint}`);
    console.log("");
  }

  // 2. Fund test wallets with SURGE tokens
  console.log("━━━ Funding Test Wallets ━━━\n");
  const testAccounts = await ethers.getSigners();
  for (let i = 3; i < 8; i++) {
    const amount = ethers.parseEther("10000");
    await token.transfer(testAccounts[i].address, amount);
    console.log(
      `  💰 Account #${i}: ${testAccounts[i].address.slice(0, 10)}... → 10,000 SURGE`
    );
  }

  // 3. Print summary
  console.log("\n━━━ Setup Complete ━━━\n");
  console.log("  Agents Registered:");
  for (let i = 0; i < DEMO_AGENTS.length; i++) {
    const agent = DEMO_AGENTS[i];
    console.log(`    ${agent.emoji}  #${i} ${agent.name} (${agent.basePrice} SURGE)`);
  }
  console.log(`\n  Agent Owner: ${deployer.address}`);

  console.log("\n  Funded Wallets:");
  for (let i = 3; i < 8; i++) {
    const bal = await token.balanceOf(testAccounts[i].address);
    console.log(
      `    Account #${i}: ${testAccounts[i].address.slice(0, 10)}... — ${ethers.formatEther(bal)} SURGE`
    );
  }

  console.log("\n  📋 Quick Start:");
  console.log("    1. Import Account #3 into MetaMask");
  console.log("    2. Add Hardhat network: RPC http://127.0.0.1:8545, Chain ID 31337");
  console.log("    3. Add SURGE token:", addresses.SurgeToken);
  console.log("    4. Run: ledger start");
  console.log("    5. Open http://localhost:3001");
  console.log("");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
