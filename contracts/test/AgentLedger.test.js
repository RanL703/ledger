const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("AgentLedger End-to-End", function () {
  let token, registry, splitter, escrow, reputation, taskManager;
  let deployer, agentOwner, user, oracleWallet, protocolTreasury, extDev;

  beforeEach(async function () {
    [deployer, agentOwner, user, oracleWallet, protocolTreasury, extDev] =
      await ethers.getSigners();

    // Deploy all contracts
    const SurgeToken = await ethers.getContractFactory("SurgeToken");
    token = await SurgeToken.deploy(ethers.parseEther("1000000"));

    const AgentRegistry = await ethers.getContractFactory("AgentRegistry");
    registry = await AgentRegistry.deploy();

    const RevenueSplitter = await ethers.getContractFactory("RevenueSplitter");
    splitter = await RevenueSplitter.deploy(await token.getAddress());

    const EscrowVault = await ethers.getContractFactory("EscrowVault");
    escrow = await EscrowVault.deploy(
      await token.getAddress(),
      protocolTreasury.address,
      await splitter.getAddress()
    );

    const Reputation = await ethers.getContractFactory("Reputation");
    reputation = await Reputation.deploy(await registry.getAddress());

    const TaskManager = await ethers.getContractFactory("TaskManager");
    taskManager = await TaskManager.deploy(
      await registry.getAddress(),
      await escrow.getAddress(),
      await reputation.getAddress()
    );

    // Wire permissions
    await escrow.transferOwnership(await taskManager.getAddress());
    await reputation.transferOwnership(await taskManager.getAddress());
    await taskManager.setOracle(oracleWallet.address);

    // Give user some tokens
    await token.transfer(user.address, ethers.parseEther("10000"));
  });

  describe("Agent Registration", function () {
    it("should register an agent", async function () {
      const tx = await registry
        .connect(agentOwner)
        .registerAgent("http://localhost:8001", ethers.parseEther("100"), [
          "research",
          "summarization",
        ]);
      await tx.wait();

      const [owner, endpoint, basePrice, capabilities, rep, active] =
        await registry.getAgent(0);
      expect(owner).to.equal(agentOwner.address);
      expect(endpoint).to.equal("http://localhost:8001");
      expect(basePrice).to.equal(ethers.parseEther("100"));
      expect(capabilities).to.deep.equal(["research", "summarization"]);
      expect(active).to.be.true;
    });
  });

  describe("Full Task Lifecycle", function () {
    let taskPrice;

    beforeEach(async function () {
      // Register agent
      await registry
        .connect(agentOwner)
        .registerAgent("http://localhost:8001", ethers.parseEther("100"), [
          "research",
        ]);

      taskPrice = ethers.parseEther("1000");

      // User approves escrow
      await token
        .connect(user)
        .approve(await escrow.getAddress(), taskPrice);
    });

    it("should complete full lifecycle: create → accept → submit → verify → pay", async function () {
      const deadline =
        (await ethers.provider.getBlock("latest")).timestamp + 3600;
      const taskHash = ethers.keccak256(ethers.toUtf8Bytes("Research AI agents"));

      // Create task
      await expect(
        taskManager
          .connect(user)
          .createTask(0, taskPrice, deadline, "ipfs://task-meta", taskHash)
      )
        .to.emit(taskManager, "TaskCreated")
        .withArgs(0, user.address, 0, taskPrice);

      // Check escrow locked
      const escrowData = await escrow.escrows(0);
      expect(escrowData.amount).to.equal(taskPrice);
      expect(escrowData.user).to.equal(user.address);

      // Agent accepts
      await expect(taskManager.connect(agentOwner).acceptTask(0))
        .to.emit(taskManager, "TaskAccepted")
        .withArgs(0, agentOwner.address);

      // Agent submits proof
      const proofHash = ethers.keccak256(ethers.toUtf8Bytes("proof content"));
      await expect(
        taskManager
          .connect(agentOwner)
          .submitProof(0, "ipfs://proof-uri", proofHash)
      )
        .to.emit(taskManager, "TaskSubmitted")
        .withArgs(0, "ipfs://proof-uri", proofHash);

      // Record balances before verification
      const agentBalBefore = await token.balanceOf(agentOwner.address);
      const treasuryBalBefore = await token.balanceOf(protocolTreasury.address);
      const oracleBalBefore = await token.balanceOf(oracleWallet.address);

      // Oracle verifies (pass)
      await expect(
        taskManager
          .connect(oracleWallet)
          .verify(0, true, "Output satisfies requirements")
      )
        .to.emit(taskManager, "TaskVerified")
        .to.emit(taskManager, "TaskPaid");

      // Check revenue splits
      const protocolFee = (taskPrice * 500n) / 10000n; // 5%
      const validatorFee = (taskPrice * 200n) / 10000n; // 2%
      const devPool = (taskPrice * 1000n) / 10000n; // 10%
      const agentPay =
        taskPrice - protocolFee - validatorFee - devPool; // 83%

      expect(await token.balanceOf(protocolTreasury.address)).to.equal(
        treasuryBalBefore + protocolFee
      );
      expect(await token.balanceOf(oracleWallet.address)).to.equal(
        oracleBalBefore + validatorFee
      );
      expect(await token.balanceOf(agentOwner.address)).to.equal(
        agentBalBefore + agentPay
      );

      // Check task status
      const task = await taskManager.getTask(0);
      expect(task.status).to.equal(5); // PAID

      // Check reputation
      const [successes, failures, score] = await reputation.getFullScore(0);
      expect(successes).to.equal(1);
      expect(score).to.equal(1);
    });

    it("should refund on verification failure", async function () {
      const deadline =
        (await ethers.provider.getBlock("latest")).timestamp + 3600;
      const taskHash = ethers.keccak256(ethers.toUtf8Bytes("task"));

      await taskManager
        .connect(user)
        .createTask(0, taskPrice, deadline, "ipfs://task", taskHash);
      await taskManager.connect(agentOwner).acceptTask(0);

      const proofHash = ethers.keccak256(ethers.toUtf8Bytes("bad proof"));
      await taskManager
        .connect(agentOwner)
        .submitProof(0, "ipfs://bad-proof", proofHash);

      const userBalBefore = await token.balanceOf(user.address);

      await taskManager
        .connect(oracleWallet)
        .verify(0, false, "Output does not satisfy requirements");

      // User gets full refund
      expect(await token.balanceOf(user.address)).to.equal(
        userBalBefore + taskPrice
      );

      const task = await taskManager.getTask(0);
      expect(task.status).to.equal(6); // REFUNDED

      const [, failures, score] = await reputation.getFullScore(0);
      expect(failures).to.equal(1);
      expect(score).to.equal(-1);
    });

    it("should allow refund after deadline", async function () {
      const deadline =
        (await ethers.provider.getBlock("latest")).timestamp + 60;
      const taskHash = ethers.keccak256(ethers.toUtf8Bytes("task"));

      await taskManager
        .connect(user)
        .createTask(0, taskPrice, deadline, "ipfs://task", taskHash);

      // Advance time past deadline
      await ethers.provider.send("evm_increaseTime", [120]);
      await ethers.provider.send("evm_mine");

      const userBalBefore = await token.balanceOf(user.address);
      await taskManager.connect(user).claimRefund(0);

      expect(await token.balanceOf(user.address)).to.equal(
        userBalBefore + taskPrice
      );
    });
  });
});
