const { ethers } = require("hardhat");

async function main() {
  const [deployer, oracleWallet, protocolTreasury] = await ethers.getSigners();

  console.log("Deploying contracts with:", deployer.address);
  console.log("Oracle wallet:", oracleWallet.address);
  console.log("Protocol treasury:", protocolTreasury.address);

  // 1. Deploy SurgeToken (1 million tokens)
  const initialSupply = ethers.parseEther("1000000");
  const SurgeToken = await ethers.getContractFactory("SurgeToken");
  const token = await SurgeToken.deploy(initialSupply);
  await token.waitForDeployment();
  console.log("SurgeToken deployed to:", await token.getAddress());

  // 2. Deploy AgentRegistry
  const AgentRegistry = await ethers.getContractFactory("AgentRegistry");
  const registry = await AgentRegistry.deploy();
  await registry.waitForDeployment();
  console.log("AgentRegistry deployed to:", await registry.getAddress());

  // 3. Deploy RevenueSplitter
  const RevenueSplitter = await ethers.getContractFactory("RevenueSplitter");
  const splitter = await RevenueSplitter.deploy(await token.getAddress());
  await splitter.waitForDeployment();
  console.log("RevenueSplitter deployed to:", await splitter.getAddress());

  // 4. Deploy EscrowVault
  const EscrowVault = await ethers.getContractFactory("EscrowVault");
  const escrow = await EscrowVault.deploy(
    await token.getAddress(),
    protocolTreasury.address,
    await splitter.getAddress()
  );
  await escrow.waitForDeployment();
  console.log("EscrowVault deployed to:", await escrow.getAddress());

  // 5. Deploy Reputation
  const Reputation = await ethers.getContractFactory("Reputation");
  const reputation = await Reputation.deploy(await registry.getAddress());
  await reputation.waitForDeployment();
  console.log("Reputation deployed to:", await reputation.getAddress());

  // 6. Deploy TaskManager
  const TaskManager = await ethers.getContractFactory("TaskManager");
  const taskManager = await TaskManager.deploy(
    await registry.getAddress(),
    await escrow.getAddress(),
    await reputation.getAddress()
  );
  await taskManager.waitForDeployment();
  console.log("TaskManager deployed to:", await taskManager.getAddress());

  // --- Wire up permissions ---

  // EscrowVault.owner = TaskManager (so TaskManager can release/refund)
  await escrow.transferOwnership(await taskManager.getAddress());
  console.log("EscrowVault ownership transferred to TaskManager");

  // Reputation.owner = TaskManager (so TaskManager can record success/failure)
  await reputation.transferOwnership(await taskManager.getAddress());
  console.log("Reputation ownership transferred to TaskManager");

  // TaskManager.setOracle
  await taskManager.setOracle(oracleWallet.address);
  console.log("Oracle set to:", oracleWallet.address);

  // --- Output deployment addresses as JSON ---
  const addresses = {
    SurgeToken: await token.getAddress(),
    AgentRegistry: await registry.getAddress(),
    RevenueSplitter: await splitter.getAddress(),
    EscrowVault: await escrow.getAddress(),
    Reputation: await reputation.getAddress(),
    TaskManager: await taskManager.getAddress(),
    Oracle: oracleWallet.address,
    ProtocolTreasury: protocolTreasury.address,
    Deployer: deployer.address,
  };

  console.log("\n=== DEPLOYMENT ADDRESSES ===");
  console.log(JSON.stringify(addresses, null, 2));

  // Write addresses to a shared file
  const fs = require("fs");
  const path = require("path");
  const outDir = path.join(__dirname, "..", "..", "packages", "shared");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "addresses.json"),
    JSON.stringify(addresses, null, 2)
  );
  console.log("\nAddresses written to packages/shared/addresses.json");

  // Also write ABIs
  const abiDir = path.join(outDir, "abis");
  fs.mkdirSync(abiDir, { recursive: true });
  const contractNames = [
    "SurgeToken",
    "AgentRegistry",
    "EscrowVault",
    "RevenueSplitter",
    "Reputation",
    "TaskManager",
  ];
  for (const name of contractNames) {
    const artifact = await artifacts.readArtifact(name);
    fs.writeFileSync(
      path.join(abiDir, `${name}.json`),
      JSON.stringify(artifact.abi, null, 2)
    );
  }
  console.log("ABIs written to packages/shared/abis/");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
