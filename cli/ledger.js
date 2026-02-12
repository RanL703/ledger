#!/usr/bin/env node

/**
 * Ledger CLI — Custom command-line interface for the Ledger platform.
 *
 * Usage:
 *   ledger deploy        Deploy all smart contracts
 *   ledger setup         Setup demo agents and fund test accounts
 *   ledger start         Start all services (hardhat, agent, oracle, frontend)
 *   ledger stop          Stop all running services
 *   ledger status        Check health of all services
 *   ledger doctor        Diagnose common issues
 *   ledger agents list   List registered agents on-chain
 *   ledger dev           Start frontend dev server only
 *   ledger test          Run contract tests
 *   ledger clean         Reset Hardhat state and artifacts
 */

const { Command } = require("commander");
const { execSync, spawn } = require("child_process");
const path = require("path");
const fs = require("fs");
const http = require("http");

const ROOT = path.resolve(__dirname, "..");
const CONTRACTS_DIR = path.join(ROOT, "contracts");
const AGENT_DIR = path.join(ROOT, "services", "agent");
const ORACLE_DIR = path.join(ROOT, "services", "oracle");
const FRONTEND_DIR = path.join(ROOT, "apps", "web");
const PID_FILE = path.join(ROOT, ".ledger-pids.json");
const VENV_PYTHON = path.join(ROOT, ".venv", "bin", "python");

// ─── Theme ──────────────────────────────────────────────────────

const BRAND = "⚡ Ledger";
const VERSION = "1.0.0";

const colors = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  red: "\x1b[31m",
  gray: "\x1b[90m",
  white: "\x1b[97m",
  bgGreen: "\x1b[42m",
  bgRed: "\x1b[41m",
  bgYellow: "\x1b[43m",
  bgBlue: "\x1b[44m",
};

function c(color, text) {
  return `${colors[color]}${text}${colors.reset}`;
}

function banner() {
  console.log("");
  console.log(c("cyan", "  ╔════════════════════════════════════════╗"));
  console.log(c("cyan", "  ║") + c("bold", "   ⚡ Ledger — AI Agent Marketplace    ") + c("cyan", "║"));
  console.log(c("cyan", "  ║") + c("dim", "   On-chain settlement • Smart escrow  ") + c("cyan", "║"));
  console.log(c("cyan", "  ╚════════════════════════════════════════╝"));
  console.log("");
}

function log(emoji, msg) {
  console.log(`  ${emoji}  ${msg}`);
}

function step(num, msg) {
  console.log(`\n  ${c("cyan", `[${num}]`)} ${c("bold", msg)}`);
}

function ok(msg) {
  console.log(`      ${c("green", "✓")} ${msg}`);
}

function fail(msg) {
  console.log(`      ${c("red", "✗")} ${msg}`);
}

function warn(msg) {
  console.log(`      ${c("yellow", "⚠")} ${msg}`);
}

function info(msg) {
  console.log(`      ${c("dim", msg)}`);
}

function hr() {
  console.log(c("dim", "\n  ─────────────────────────────────────────"));
}

// ─── Helpers ────────────────────────────────────────────────────

function run(cmd, cwd = ROOT, silent = false) {
  try {
    const output = execSync(cmd, {
      cwd,
      stdio: silent ? "pipe" : "inherit",
      env: { ...process.env, FORCE_COLOR: "1" },
    });
    return output ? output.toString() : "";
  } catch (e) {
    if (silent) return null;
    throw e;
  }
}

function runSilent(cmd, cwd = ROOT) {
  return run(cmd, cwd, true);
}

function savePids(pids) {
  fs.writeFileSync(PID_FILE, JSON.stringify(pids, null, 2));
}

function loadPids() {
  if (fs.existsSync(PID_FILE)) {
    return JSON.parse(fs.readFileSync(PID_FILE, "utf-8"));
  }
  return {};
}

function isPortOpen(port) {
  return new Promise((resolve) => {
    const req = http.request({ host: "127.0.0.1", port, method: "GET", path: "/health", timeout: 2000 }, (res) => {
      resolve(true);
    });
    req.on("error", () => resolve(false));
    req.on("timeout", () => { req.destroy(); resolve(false); });
    req.end();
  });
}

async function checkService(name, port, path = "/health") {
  return new Promise((resolve) => {
    const req = http.request(
      { host: "127.0.0.1", port, method: "GET", path, timeout: 3000 },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            resolve({ ok: res.statusCode === 200, data: JSON.parse(data) });
          } catch {
            resolve({ ok: res.statusCode === 200, data });
          }
        });
      }
    );
    req.on("error", () => resolve({ ok: false }));
    req.on("timeout", () => { req.destroy(); resolve({ ok: false }); });
    req.end();
  });
}

async function checkRpc() {
  return new Promise((resolve) => {
    const postData = JSON.stringify({ jsonrpc: "2.0", method: "eth_blockNumber", params: [], id: 1 });
    const req = http.request(
      { host: "127.0.0.1", port: 8545, method: "POST", path: "/",
        headers: { "Content-Type": "application/json", "Content-Length": postData.length },
        timeout: 3000 },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => resolve({ ok: true, data }));
      }
    );
    req.on("error", () => resolve({ ok: false }));
    req.on("timeout", () => { req.destroy(); resolve({ ok: false }); });
    req.write(postData);
    req.end();
  });
}

function spawnBg(cmd, args, cwd, logFile) {
  const out = fs.openSync(logFile, "a");
  const err = fs.openSync(logFile, "a");
  const child = spawn(cmd, args, {
    cwd,
    detached: true,
    stdio: ["ignore", out, err],
    env: { ...process.env },
  });
  child.unref();
  return child.pid;
}

// ─── Commands ───────────────────────────────────────────────────

const program = new Command();

program
  .name("ledger")
  .description(`${BRAND} — Decentralized AI Agent Marketplace CLI`)
  .version(VERSION);

// ── ledger deploy ───────────────────────────────────────────────

program
  .command("deploy")
  .description("Deploy all smart contracts to the local Hardhat network")
  .option("--network <network>", "Target network", "localhost")
  .action(async (opts) => {
    banner();
    step(1, "Deploying smart contracts...");
    info(`Network: ${opts.network}`);

    try {
      run(`npx hardhat run scripts/deploy.js --network ${opts.network}`, CONTRACTS_DIR);
      ok("All contracts deployed successfully");
      info("Addresses written to packages/shared/addresses.json");
    } catch (e) {
      fail("Deployment failed");
      process.exit(1);
    }
  });

// ── ledger setup ────────────────────────────────────────────────

program
  .command("setup")
  .description("Register demo agents and fund test wallets")
  .option("--network <network>", "Target network", "localhost")
  .action(async (opts) => {
    banner();
    step(1, "Setting up demo environment...");

    try {
      run(`npx hardhat run scripts/setup-demo.js --network ${opts.network}`, CONTRACTS_DIR);
      ok("Demo agents registered and accounts funded");
    } catch (e) {
      fail("Setup failed");
      process.exit(1);
    }
  });

// ── ledger start ────────────────────────────────────────────────

program
  .command("start")
  .description("Start all Ledger services (Hardhat, Agent, Oracle, Frontend)")
  .option("--no-frontend", "Skip starting the frontend")
  .option("--fresh", "Kill existing services first, redeploy & setup")
  .action(async (opts) => {
    banner();
    const pids = {};

    if (opts.fresh) {
      step(0, "Cleaning up existing services...");
      try { runSilent("pkill -f 'hardhat node'"); } catch {}
      try { runSilent("pkill -f 'uvicorn.*agent'"); } catch {}
      try { runSilent("pkill -f 'uvicorn.*oracle'"); } catch {}
      try { runSilent("pkill -f 'next dev'"); } catch {}
      ok("Cleaned up old processes");
      await new Promise((r) => setTimeout(r, 2000));
    }

    // 1. Hardhat node
    step(1, "Starting Hardhat node...");
    const hardhatPid = spawnBg("npx", ["hardhat", "node"], CONTRACTS_DIR, "/tmp/ledger-hardhat.log");
    pids.hardhat = hardhatPid;
    info(`PID: ${hardhatPid}`);

    // Wait for RPC to be ready
    let ready = false;
    for (let i = 0; i < 15; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const check = await checkRpc();
      if (check.ok) { ready = true; break; }
    }
    if (ready) ok("Hardhat node running on port 8545");
    else { fail("Hardhat node failed to start"); process.exit(1); }

    // 2. Deploy contracts
    step(2, "Deploying contracts...");
    try {
      run("npx hardhat run scripts/deploy.js --network localhost", CONTRACTS_DIR);
      ok("Contracts deployed");
    } catch (e) {
      fail("Deploy failed — check /tmp/ledger-hardhat.log");
      process.exit(1);
    }

    // 3. Setup demo
    step(3, "Registering demo agents...");
    try {
      run("npx hardhat run scripts/setup-demo.js --network localhost", CONTRACTS_DIR);
      ok("Demo agents registered & wallets funded");
    } catch (e) {
      fail("Setup failed");
    }

    // 4. Agent server
    step(4, "Starting Agent server...");
    const agentPid = spawnBg(VENV_PYTHON, ["main.py"], AGENT_DIR, "/tmp/ledger-agent.log");
    pids.agent = agentPid;
    info(`PID: ${agentPid}`);
    await new Promise((r) => setTimeout(r, 2000));
    const agentCheck = await checkService("Agent", 8001);
    if (agentCheck.ok) ok("Agent server running on port 8001");
    else warn("Agent server may still be starting...");

    // 5. Oracle server
    step(5, "Starting Oracle server...");
    const oraclePid = spawnBg(VENV_PYTHON, ["main.py"], ORACLE_DIR, "/tmp/ledger-oracle.log");
    pids.oracle = oraclePid;
    info(`PID: ${oraclePid}`);
    await new Promise((r) => setTimeout(r, 2000));
    const oracleCheck = await checkService("Oracle", 8002);
    if (oracleCheck.ok) ok("Oracle server running on port 8002");
    else warn("Oracle server may still be starting...");

    // 6. Frontend
    if (opts.frontend !== false) {
      step(6, "Starting frontend...");
      const frontendPid = spawnBg("npx", ["next", "dev", "--port", "3001"], FRONTEND_DIR, "/tmp/ledger-frontend.log");
      pids.frontend = frontendPid;
      info(`PID: ${frontendPid}`);
      await new Promise((r) => setTimeout(r, 3000));
      ok("Frontend starting on port 3001");
    }

    savePids(pids);

    hr();
    console.log(`\n  ${c("green", c("bold", "✅ Ledger is running!"))}\n`);
    console.log(`  ${c("cyan", "Frontend:")}   ${c("white", "http://localhost:3001")}`);
    console.log(`  ${c("cyan", "Agent API:")}  ${c("white", "http://localhost:8001")}`);
    console.log(`  ${c("cyan", "Oracle:")}     ${c("white", "http://localhost:8002")}`);
    console.log(`  ${c("cyan", "Hardhat:")}    ${c("white", "http://localhost:8545")}`);
    console.log("");
    console.log(`  ${c("dim", "Logs:")}`);
    console.log(`    ${c("dim", "Hardhat:  /tmp/ledger-hardhat.log")}`);
    console.log(`    ${c("dim", "Agent:    /tmp/ledger-agent.log")}`);
    console.log(`    ${c("dim", "Oracle:   /tmp/ledger-oracle.log")}`);
    console.log(`    ${c("dim", "Frontend: /tmp/ledger-frontend.log")}`);
    console.log("");
    console.log(`  ${c("dim", "Run")} ${c("cyan", "ledger status")} ${c("dim", "to check service health")}`);
    console.log(`  ${c("dim", "Run")} ${c("cyan", "ledger stop")} ${c("dim", "to shutdown all services")}`);
    console.log("");
  });

// ── ledger stop ─────────────────────────────────────────────────

program
  .command("stop")
  .description("Stop all running Ledger services")
  .action(async () => {
    banner();
    step(1, "Stopping Ledger services...");

    const kills = [
      { name: "Hardhat", pattern: "hardhat node" },
      { name: "Agent", pattern: "uvicorn.*8001" },
      { name: "Oracle", pattern: "uvicorn.*8002" },
      { name: "Frontend", pattern: "next dev" },
    ];

    for (const { name, pattern } of kills) {
      try {
        runSilent(`pkill -f '${pattern}'`);
        ok(`${name} stopped`);
      } catch {
        info(`${name} was not running`);
      }
    }

    if (fs.existsSync(PID_FILE)) fs.unlinkSync(PID_FILE);

    hr();
    log("🛑", c("yellow", "All services stopped."));
    console.log("");
  });

// ── ledger status ───────────────────────────────────────────────

program
  .command("status")
  .description("Check health status of all Ledger services")
  .action(async () => {
    banner();
    console.log(`  ${c("bold", "Service Health Check")}\n`);

    const services = [
      { name: "Hardhat RPC", port: 8545, check: "rpc" },
      { name: "Agent Server", port: 8001, path: "/health" },
      { name: "Oracle Server", port: 8002, path: "/health" },
      { name: "Frontend", port: 3001, path: "/" },
    ];

    for (const svc of services) {
      let result;
      if (svc.check === "rpc") {
        result = await checkRpc();
      } else {
        result = await checkService(svc.name, svc.port, svc.path);
      }

      const statusIcon = result.ok ? c("green", "●") : c("red", "●");
      const statusText = result.ok ? c("green", "healthy") : c("red", "offline");
      console.log(`  ${statusIcon}  ${c("white", svc.name.padEnd(16))} :${svc.port}   ${statusText}`);
    }

    // Check addresses file
    const addrFile = path.join(ROOT, "packages", "shared", "addresses.json");
    if (fs.existsSync(addrFile)) {
      const addresses = JSON.parse(fs.readFileSync(addrFile, "utf-8"));
      console.log(`\n  ${c("bold", "Deployed Contracts")}`);
      for (const [name, addr] of Object.entries(addresses)) {
        if (typeof addr === 'string' && addr.startsWith("0x")) {
          console.log(`    ${c("dim", name.padEnd(20))} ${c("cyan", addr)}`);
        }
      }
    }

    console.log("");
  });

// ── ledger doctor ───────────────────────────────────────────────

program
  .command("doctor")
  .description("Diagnose common issues with the Ledger setup")
  .action(async () => {
    banner();
    console.log(`  ${c("bold", "🩺 Ledger Doctor — Diagnostics")}\n`);
    let issues = 0;

    // Check Node.js
    const nodeVersion = runSilent("node --version")?.trim();
    if (nodeVersion) {
      ok(`Node.js ${nodeVersion}`);
    } else {
      fail("Node.js not found"); issues++;
    }

    // Check Python
    const pyVersion = runSilent("python3 --version")?.trim() || runSilent("python --version")?.trim();
    if (pyVersion) {
      ok(`${pyVersion}`);
    } else {
      fail("Python not found"); issues++;
    }

    // Check Hardhat
    const hhVersion = runSilent("npx hardhat --version", CONTRACTS_DIR)?.trim();
    if (hhVersion) {
      ok(`Hardhat ${hhVersion}`);
    } else {
      fail("Hardhat not available in contracts/"); issues++;
    }

    // Check if contracts are compiled
    const artifactsDir = path.join(CONTRACTS_DIR, "artifacts", "src");
    if (fs.existsSync(artifactsDir)) {
      ok("Contract artifacts exist");
    } else {
      warn("Contracts not compiled — run: ledger deploy"); issues++;
    }

    // Check addresses file
    const addrFile = path.join(ROOT, "packages", "shared", "addresses.json");
    if (fs.existsSync(addrFile)) {
      ok("Deployment addresses found");
    } else {
      warn("No deployment addresses — run: ledger deploy"); issues++;
    }

    // Check Python deps
    const agentReqs = path.join(AGENT_DIR, "requirements.txt");
    if (fs.existsSync(agentReqs)) {
      ok("Agent requirements.txt exists");
    } else {
      fail("Missing services/agent/requirements.txt"); issues++;
    }

    // Check node_modules
    if (fs.existsSync(path.join(ROOT, "node_modules"))) {
      ok("Root node_modules installed");
    } else {
      warn("Root dependencies not installed — run: npm install"); issues++;
    }

    if (fs.existsSync(path.join(FRONTEND_DIR, "node_modules"))) {
      ok("Frontend node_modules installed");
    } else {
      warn("Frontend dependencies not installed — run: cd apps/web && npm install"); issues++;
    }

    // Port checks
    console.log(`\n  ${c("bold", "Port Availability")}`);
    const ports = [
      { port: 8545, name: "Hardhat" },
      { port: 8001, name: "Agent" },
      { port: 8002, name: "Oracle" },
      { port: 3001, name: "Frontend" },
    ];
    for (const { port, name } of ports) {
      const open = await isPortOpen(port);
      if (open) {
        ok(`Port ${port} (${name}) — in use (service running)`);
      } else {
        info(`Port ${port} (${name}) — available`);
      }
    }

    hr();
    if (issues === 0) {
      log("✅", c("green", "No issues found!"));
    } else {
      log("⚠️ ", c("yellow", `Found ${issues} issue(s). See warnings above.`));
    }
    console.log("");
  });

// ── ledger agents ───────────────────────────────────────────────

const agentsCmd = program
  .command("agents")
  .description("Manage registered agents");

agentsCmd
  .command("list")
  .description("List all registered agents on-chain")
  .action(async () => {
    banner();
    console.log(`  ${c("bold", "Registered Agents")}\n`);

    const addrFile = path.join(ROOT, "packages", "shared", "addresses.json");
    if (!fs.existsSync(addrFile)) {
      fail("No deployment found. Run: ledger deploy && ledger setup");
      return;
    }

    // Use ethers to query the chain
    try {
      const { ethers } = require("ethers");
      const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
      const addresses = JSON.parse(fs.readFileSync(addrFile, "utf-8"));
      const abiPath = path.join(ROOT, "packages", "shared", "abis", "AgentRegistry.json");
      const abi = JSON.parse(fs.readFileSync(abiPath, "utf-8"));

      const registry = new ethers.Contract(addresses.AgentRegistry, abi, provider);
      const count = await registry.getAgentCount();

      if (count === 0n) {
        info("No agents registered yet.");
        console.log(`\n  ${c("dim", "Run")} ${c("cyan", "ledger setup")} ${c("dim", "to register demo agents")}`);
        return;
      }

      const AGENT_EMOJIS = ["🔍", "💻", "📊", "✍️", "🤖", "🧠", "📡", "🎨"];

      for (let i = 0; i < Number(count); i++) {
        const agent = await registry.getAgent(i);
        const [owner, endpoint, basePrice, capabilities, reputationScore, active] = agent;
        const emoji = AGENT_EMOJIS[i] || "🤖";
        const status = active ? c("green", "● active") : c("red", "● inactive");

        console.log(`  ${c("cyan", "┌──")} ${emoji} ${c("bold", `Agent #${i}`)}  ${status}`);
        console.log(`  ${c("cyan", "│")}  Owner:        ${c("dim", `${owner.slice(0, 8)}...${owner.slice(-6)}`)}`);
        console.log(`  ${c("cyan", "│")}  Endpoint:     ${c("white", endpoint)}`);
        console.log(`  ${c("cyan", "│")}  Base Price:   ${c("yellow", `${ethers.formatEther(basePrice)} SURGE`)}`);
        console.log(`  ${c("cyan", "│")}  Reputation:   ${c("yellow", `⭐ ${reputationScore}`)}`);
        console.log(`  ${c("cyan", "│")}  Capabilities: ${capabilities.map(cap => c("magenta", cap)).join(", ")}`);
        console.log(`  ${c("cyan", "└──")}`);
        console.log("");
      }
    } catch (e) {
      fail(`Could not query agents: ${e.message}`);
      info("Is Hardhat running? Try: ledger start");
    }
  });

// ── ledger dev ──────────────────────────────────────────────────

program
  .command("dev")
  .description("Start the frontend development server")
  .option("--port <port>", "Port number", "3001")
  .action(async (opts) => {
    banner();
    step(1, `Starting frontend on port ${opts.port}...`);
    info(`URL: http://localhost:${opts.port}`);
    console.log("");

    run(`npx next dev --port ${opts.port}`, FRONTEND_DIR);
  });

// ── ledger test ─────────────────────────────────────────────────

program
  .command("test")
  .description("Run smart contract tests")
  .action(async () => {
    banner();
    step(1, "Running contract tests...");
    console.log("");

    run("npx hardhat test", CONTRACTS_DIR);
  });

// ── ledger compile ──────────────────────────────────────────────

program
  .command("compile")
  .description("Compile smart contracts")
  .action(async () => {
    banner();
    step(1, "Compiling contracts...");

    run("npx hardhat compile", CONTRACTS_DIR);
    ok("Compilation complete");
    console.log("");
  });

// ── ledger clean ────────────────────────────────────────────────

program
  .command("clean")
  .description("Reset Hardhat state, kill services, remove artifacts")
  .action(async () => {
    banner();
    step(1, "Cleaning up...");

    // Stop services
    try { runSilent("pkill -f 'hardhat node'"); } catch {}
    try { runSilent("pkill -f 'uvicorn.*8001'"); } catch {}
    try { runSilent("pkill -f 'uvicorn.*8002'"); } catch {}
    try { runSilent("pkill -f 'next dev'"); } catch {}
    ok("Stopped running services");

    // Clean Hardhat
    try {
      run("npx hardhat clean", CONTRACTS_DIR);
      ok("Hardhat cache cleared");
    } catch {}

    // Remove PID file
    if (fs.existsSync(PID_FILE)) fs.unlinkSync(PID_FILE);

    hr();
    log("🧹", c("green", "Clean complete. Ready for fresh start."));
    console.log(`\n  ${c("dim", "Next:")} ${c("cyan", "ledger start --fresh")}\n`);
  });

// ── ledger logs ─────────────────────────────────────────────────

program
  .command("logs")
  .description("Tail service logs")
  .argument("[service]", "Service name: hardhat, agent, oracle, frontend", "all")
  .action(async (service) => {
    const logFiles = {
      hardhat: "/tmp/ledger-hardhat.log",
      agent: "/tmp/ledger-agent.log",
      oracle: "/tmp/ledger-oracle.log",
      frontend: "/tmp/ledger-frontend.log",
    };

    if (service === "all") {
      banner();
      for (const [name, file] of Object.entries(logFiles)) {
        console.log(`\n  ${c("bold", `── ${name} ──`)}`);
        if (fs.existsSync(file)) {
          const lines = fs.readFileSync(file, "utf-8").split("\n").slice(-10).join("\n");
          console.log(c("dim", lines));
        } else {
          info("No log file found");
        }
      }
    } else {
      const file = logFiles[service];
      if (!file) {
        fail(`Unknown service: ${service}. Use: hardhat, agent, oracle, frontend`);
        return;
      }
      // Tail -f the log file
      run(`tail -f ${file}`);
    }
  });

// ── Parse ───────────────────────────────────────────────────────

program.parse(process.argv);

// If no args, show help
if (process.argv.length <= 2) {
  banner();
  program.outputHelp();
}
