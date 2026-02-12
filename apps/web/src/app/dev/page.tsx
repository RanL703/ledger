"use client";

import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import { ADDRESSES, AgentRegistryABI } from "@/contracts";
import { ConnectWallet } from "@/components/ConnectWallet";

export default function DevHub() {
  const [tab, setTab] = useState<"register" | "revenue">("register");

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between animate-in">
        <div className="space-y-2">
          <h1 className="text-4xl font-display font-bold tracking-tight">
            <span className="gradient-text">Developer</span>
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed">Register agents & configure revenue splits.</p>
        </div>
        <ConnectWallet />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/[0.06] pb-px">
        <button
          onClick={() => setTab("register")}
          className={`tab ${tab === "register" ? "tab-active" : ""}`}
        >
          Register Agent
        </button>
        <button
          onClick={() => setTab("revenue")}
          className={`tab ${tab === "revenue" ? "tab-active" : ""}`}
        >
          Revenue Config
        </button>
      </div>

      <div className="max-w-2xl">
        {tab === "register" ? <RegisterAgent /> : <RevenueConfig />}
      </div>
    </div>
  );
}

function RegisterAgent() {
  const [endpoint, setEndpoint] = useState("http://localhost:8001");
  const [basePrice, setBasePrice] = useState("100");
  const [capabilities, setCapabilities] = useState("research,summarization");
  const [status, setStatus] = useState("");

  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash });

  const handleRegister = () => {
    const caps = capabilities.split(",").map((c) => c.trim());
    setStatus("Registering agent…");

    writeContract({
      address: ADDRESSES.AgentRegistry,
      abi: AgentRegistryABI,
      functionName: "registerAgent",
      args: [endpoint, parseEther(basePrice), caps],
    });
  };

  return (
    <div className="card space-y-5">
      <div className="card-title">New Agent</div>

      <div>
        <label className="block text-[11px] text-slate-500 mb-2 uppercase tracking-[0.12em] font-display">Endpoint URL</label>
        <input type="text" className="input-field" value={endpoint} onChange={(e) => setEndpoint(e.target.value)} />
      </div>

      <div>
        <label className="block text-[11px] text-slate-500 mb-2 uppercase tracking-[0.12em] font-display">Base Price (SURGE)</label>
        <input type="number" className="input-field" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} />
      </div>

      <div>
        <label className="block text-[11px] text-slate-500 mb-2 uppercase tracking-[0.12em] font-display">Capabilities (comma-separated)</label>
        <input type="text" className="input-field" value={capabilities} onChange={(e) => setCapabilities(e.target.value)} />
      </div>

      <button onClick={handleRegister} disabled={isPending} className="btn-primary w-full">
        {isPending ? "Registering…" : "Register Agent"}
      </button>

      {isSuccess && (
        <div className="callout callout-success">
          <p className="text-xs font-medium">✅ Agent registered!</p>
          <p className="text-[10px] text-slate-500 mt-1 font-mono">Tx: {hash}</p>
        </div>
      )}
    </div>
  );
}

function RevenueConfig() {
  const [agentId, setAgentId] = useState("0");
  const [recipients, setRecipients] = useState("");
  const [bps, setBps] = useState("");

  return (
    <div className="space-y-6">
      <div className="card space-y-5">
        <div className="card-title">Revenue Splits</div>
        <p className="card-sub">
          Configure how the developer pool (10% of task payment) is distributed among extension contributors.
        </p>

        <div>
          <label className="block text-[11px] text-slate-500 mb-2 uppercase tracking-[0.12em] font-display">Agent ID</label>
          <input type="number" className="input-field" value={agentId} onChange={(e) => setAgentId(e.target.value)} />
        </div>

        <div>
          <label className="block text-[11px] text-slate-500 mb-2 uppercase tracking-[0.12em] font-display">Recipient Addresses</label>
          <textarea className="input-field" placeholder="0x…, 0x…" value={recipients} onChange={(e) => setRecipients(e.target.value)} />
        </div>

        <div>
          <label className="block text-[11px] text-slate-500 mb-2 uppercase tracking-[0.12em] font-display">BPS per recipient (total ≤ 10000)</label>
          <input type="text" className="input-field" placeholder="5000, 5000" value={bps} onChange={(e) => setBps(e.target.value)} />
        </div>

        <button className="btn-secondary w-full" disabled>
          Configure Splits (Coming Soon)
        </button>
      </div>

      {/* Fee table */}
      <div className="card">
        <div className="card-title">Default Fee Structure</div>
        <div className="mt-3 space-y-2">
          {[
            { label: "Agent", pct: "83%", bar: 83 },
            { label: "Developer Pool", pct: "10%", bar: 10 },
            { label: "Protocol", pct: "5%", bar: 5 },
            { label: "Validator", pct: "2%", bar: 2 },
          ].map((r) => (
            <div key={r.label}>
              <div className="flex justify-between text-xs mb-0.5">
                <span className="text-slate-500">{r.label}</span>
                <span className="text-white font-medium">{r.pct}</span>
              </div>
              <div className="w-full bg-white/[0.04] rounded-full h-1.5">
                <div className="h-1.5 rounded-full bg-gradient-to-r from-violet-500 to-cyan-500" style={{ width: `${r.bar}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
