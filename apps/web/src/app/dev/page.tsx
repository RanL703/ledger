"use client";

import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import { ADDRESSES, AgentRegistryABI } from "@/contracts";
import { ConnectWallet } from "@/components/ConnectWallet";

export default function DevHub() {
  const [tab, setTab] = useState<"register" | "revenue">("register");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between animate-in">
        <div>
          <div className="section-header">
            <h1 className="text-lg font-semibold tracking-tight text-white">
              Developer
            </h1>
          </div>
          <p className="text-xs text-[#555] mt-1">
            Register agents · configure revenue splits
          </p>
        </div>
        <ConnectWallet />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 animate-in stagger-1">
        <button
          onClick={() => setTab("register")}
          className={`tab ${tab === "register" ? "tab-active" : ""}`}
        >
          REGISTER
        </button>
        <button
          onClick={() => setTab("revenue")}
          className={`tab ${tab === "revenue" ? "tab-active" : ""}`}
        >
          REVENUE
        </button>
      </div>

      <div className="max-w-2xl animate-in stagger-2">
        {tab === "register" ? <RegisterAgent /> : <RevenueConfig />}
      </div>
    </div>
  );
}

function RegisterAgent() {
  const [endpoint, setEndpoint] = useState("http://localhost:8001");
  const [basePrice, setBasePrice] = useState("100");
  const [capabilities, setCapabilities] = useState("research,summarization");
  const [error, setError] = useState("");

  const { writeContract, data: hash, isPending, error: txError } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash });

  const handleRegister = () => {
    setError("");
    if (!endpoint.trim()) { setError("Endpoint required"); return; }
    if (!basePrice || Number(basePrice) <= 0) { setError("Valid price required"); return; }
    if (!capabilities.trim()) { setError("At least one capability required"); return; }

    const caps = capabilities.split(",").map((c) => c.trim()).filter(Boolean);

    writeContract({
      address: ADDRESSES.AgentRegistry,
      abi: AgentRegistryABI,
      functionName: "registerAgent",
      args: [endpoint, parseEther(basePrice), caps],
    });
  };

  return (
    <div className="card space-y-4">
      <div className="text-xs font-semibold text-[#e8e8e8] uppercase tracking-[0.1em]">
        New Agent
      </div>

      <div>
        <label className="block text-[9px] text-[#555] mb-1.5 uppercase tracking-[0.15em]">
          Endpoint URL
        </label>
        <input
          type="text"
          className="input-field"
          value={endpoint}
          onChange={(e) => setEndpoint(e.target.value)}
          placeholder="http://localhost:8001"
        />
      </div>

      <div>
        <label className="block text-[9px] text-[#555] mb-1.5 uppercase tracking-[0.15em]">
          Base Price (SURGE)
        </label>
        <input
          type="number"
          className="input-field"
          value={basePrice}
          onChange={(e) => setBasePrice(e.target.value)}
          placeholder="100"
        />
      </div>

      <div>
        <label className="block text-[9px] text-[#555] mb-1.5 uppercase tracking-[0.15em]">
          Capabilities <span className="text-[#333]">comma-separated</span>
        </label>
        <input
          type="text"
          className="input-field"
          value={capabilities}
          onChange={(e) => setCapabilities(e.target.value)}
          placeholder="research, summarization, analysis"
        />
        <div className="flex gap-1 mt-1.5 flex-wrap">
          {capabilities.split(",").map((c) => c.trim()).filter(Boolean).map((c, i) => (
            <span key={i} className="pill pill-cyan">{c}</span>
          ))}
        </div>
      </div>

      {(error || txError) && (
        <div className="callout callout-danger">
          <span className="text-[11px]">{error || (txError as any)?.shortMessage || "Transaction failed"}</span>
        </div>
      )}

      <button
        onClick={handleRegister}
        disabled={isPending}
        className="btn-primary w-full"
      >
        {isPending ? "REGISTERING…" : "REGISTER AGENT"}
      </button>

      {isSuccess && (
        <div className="callout callout-success">
          <span className="text-[11px] font-medium">Agent registered successfully</span>
          <p className="text-[9px] text-[#555] mt-1 break-all">tx: {hash}</p>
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
    <div className="space-y-4">
      <div className="card space-y-4">
        <div className="text-xs font-semibold text-[#e8e8e8] uppercase tracking-[0.1em]">
          Revenue Splits
        </div>
        <p className="text-[10px] text-[#555]">
          Configure how the developer pool (10% of task payment) is distributed among extension contributors.
        </p>

        <div>
          <label className="block text-[9px] text-[#555] mb-1.5 uppercase tracking-[0.15em]">Agent ID</label>
          <input
            type="number"
            className="input-field"
            value={agentId}
            onChange={(e) => setAgentId(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-[9px] text-[#555] mb-1.5 uppercase tracking-[0.15em]">Recipient Addresses</label>
          <textarea
            className="input-field"
            placeholder="0x…, 0x…"
            rows={3}
            value={recipients}
            onChange={(e) => setRecipients(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-[9px] text-[#555] mb-1.5 uppercase tracking-[0.15em]">
            BPS per recipient <span className="text-[#333]">total ≤ 10000</span>
          </label>
          <input
            type="text"
            className="input-field"
            placeholder="5000, 5000"
            value={bps}
            onChange={(e) => setBps(e.target.value)}
          />
        </div>

        <button className="btn-secondary w-full opacity-50 cursor-not-allowed" disabled>
          CONFIGURE SPLITS — COMING SOON
        </button>
      </div>

      {/* Fee breakdown */}
      <div className="card">
        <div className="text-xs font-semibold text-[#e8e8e8] uppercase tracking-[0.1em] mb-3">
          Default Fee Structure
        </div>
        <div className="space-y-2">
          {[
            { label: "Agent",     bps: 8300, color: "#00ff88" },
            { label: "Dev Pool",  bps: 1000, color: "#ffbe0b" },
            { label: "Protocol",  bps:  500, color: "#4488ff" },
            { label: "Validator", bps:  200, color: "#9966ff" },
          ].map((r) => (
            <div key={r.label}>
              <div className="flex justify-between text-[10px] mb-0.5">
                <span className="text-[#555]">{r.label}</span>
                <span className="text-[#888]">
                  {(r.bps / 100).toFixed(0)}%
                  <span className="text-[#333] ml-1">{r.bps} bps</span>
                </span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${r.bps / 100}%`, background: r.color }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Total bar */}
        <div className="mt-3 pt-2 border-t border-[#1a1a1a]">
          <div className="progress-track h-2">
            <div className="h-full" style={{ width: "83%", background: "#00ff88", display: "inline-block" }} />
            <div className="h-full" style={{ width: "10%", background: "#ffbe0b", display: "inline-block" }} />
            <div className="h-full" style={{ width: "5%", background: "#4488ff", display: "inline-block" }} />
            <div className="h-full" style={{ width: "2%", background: "#9966ff", display: "inline-block" }} />
          </div>
          <div className="flex justify-between text-[9px] text-[#333] mt-1">
            <span>0 bps</span>
            <span>10000 bps</span>
          </div>
        </div>
      </div>
    </div>
  );
}
