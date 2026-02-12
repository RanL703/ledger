"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  useAccount,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { parseEther, keccak256, toBytes } from "viem";
import {
  ADDRESSES,
  TaskManagerABI,
  SurgeTokenABI,
  AGENT_API_URL,
} from "@/contracts";
import { ConnectWallet } from "@/components/ConnectWallet";

const AGENTS = [
  { id: 0, name: "Research Agent",  tag: "RSH", price: "50",  desc: "Deep research & structured reports" },
  { id: 1, name: "Code Reviewer",   tag: "CRV", price: "75",  desc: "Security audits & code optimization" },
  { id: 2, name: "Data Analyst",    tag: "DTA", price: "120", desc: "Statistical analysis & forecasting" },
  { id: 3, name: "Content Writer",  tag: "CTW", price: "40",  desc: "Copywriting & SEO content" },
];

export default function NewTaskPage() {
  return (
    <Suspense fallback={<div className="text-[#333] text-xs">Loading…</div>}>
      <NewTask />
    </Suspense>
  );
}

function NewTask() {
  const searchParams = useSearchParams();
  const { address, isConnected } = useAccount();

  const initAgent = Number(searchParams.get("agentId") || "0");
  const [agentId, setAgentId] = useState(initAgent);
  const [prompt, setPrompt] = useState("");
  const [budget, setBudget] = useState(AGENTS[initAgent]?.price || "100");
  const [deadlineMinutes, setDeadlineMinutes] = useState("60");
  const [status, setStatus] = useState("");
  const [step, setStep] = useState(0); // 0=idle, 1=approving, 2=creating, 3=notifying, 4=done
  const [taskId, setTaskId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const agent = AGENTS[agentId] || AGENTS[0];

  useEffect(() => {
    setBudget(AGENTS[agentId]?.price || "100");
  }, [agentId]);

  // Fee breakdown
  const budgetNum = parseFloat(budget) || 0;
  const fees = {
    agent: (budgetNum * 0.83).toFixed(1),
    devPool: (budgetNum * 0.10).toFixed(1),
    protocol: (budgetNum * 0.05).toFixed(1),
    validator: (budgetNum * 0.02).toFixed(1),
  };

  // Step 1: Approve
  const { writeContract: approve, data: approveHash, isPending: isApproving, error: approveError } = useWriteContract();
  const { isSuccess: approveConfirmed } = useWaitForTransactionReceipt({ hash: approveHash });

  // Step 2: Create
  const { writeContract: createTask, data: createHash, isPending: isCreating, error: createError } = useWriteContract();
  const { isSuccess: createConfirmed, data: createReceipt } = useWaitForTransactionReceipt({ hash: createHash });

  // Handle errors
  useEffect(() => {
    if (approveError) {
      setError(approveError.message.split("\n")[0]);
      setStep(0);
    }
    if (createError) {
      setError(createError.message.split("\n")[0]);
      setStep(0);
    }
  }, [approveError, createError]);

  // Auto-create after approval
  useEffect(() => {
    if (approveConfirmed && !createHash) {
      _createTask();
    }
  }, [approveConfirmed]);

  // After task created, notify agent
  useEffect(() => {
    if (createConfirmed && createReceipt) {
      setStep(3);
      setStatus("Task created on-chain. Notifying agent…");
      _notifyAgent();
    }
  }, [createConfirmed]);

  const handleSubmit = async () => {
    setError("");
    if (!isConnected || !address) { setError("Connect wallet first"); return; }
    if (!prompt.trim()) { setError("Enter a task prompt"); return; }

    setStep(1);
    setStatus("Approving SURGE spend…");
    const budgetWei = parseEther(budget);

    approve({
      address: ADDRESSES.SurgeToken,
      abi: SurgeTokenABI,
      functionName: "approve",
      args: [ADDRESSES.EscrowVault, budgetWei],
    });
  };

  const _createTask = () => {
    setStep(2);
    setStatus("Creating task on-chain…");
    const budgetWei = parseEther(budget);
    const deadlineTs = BigInt(Math.floor(Date.now() / 1000) + parseInt(deadlineMinutes) * 60);
    const taskHash = keccak256(toBytes(prompt));

    createTask({
      address: ADDRESSES.TaskManager,
      abi: TaskManagerABI,
      functionName: "createTask",
      args: [BigInt(agentId), budgetWei, deadlineTs, prompt, taskHash],
    });
  };

  const _notifyAgent = async () => {
    let retries = 3;
    while (retries > 0) {
      try {
        const resp = await fetch(`${AGENT_API_URL}/agent/poll`, { method: "POST" });
        const data = await resp.json();
        if (data.processed?.length > 0) {
          const tid = data.processed[0];
          setTaskId(tid);
          setStep(4);
          setStatus(`Agent accepted task #${tid}`);
          setTimeout(() => { window.location.href = "/dashboard"; }, 2000);
          return;
        }
        retries--;
        if (retries > 0) {
          setStatus(`Waiting for agent… (attempt ${3 - retries + 1}/3)`);
          await new Promise((r) => setTimeout(r, 2000));
        }
      } catch {
        retries--;
        if (retries > 0) await new Promise((r) => setTimeout(r, 2000));
      }
    }
    setStep(4);
    setStatus("Task created. Agent will pick it up shortly.");
    setTaskId(0);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between animate-in">
        <div>
          <div className="section-header">
            <h1 className="text-lg font-semibold tracking-tight text-white">
              New Task
            </h1>
          </div>
          <p className="text-xs text-[#555] mt-1">
            Select agent → describe task → lock funds in escrow
          </p>
        </div>
        <ConnectWallet />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        {/* Left: Form */}
        <div className="space-y-4">
          {/* Agent selector */}
          <div className="card">
            <div className="card-title mb-4">Select Agent</div>
            <div className="space-y-px">
              {AGENTS.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setAgentId(a.id)}
                  className={`w-full text-left px-3 py-2.5 flex items-center gap-3 transition-all text-xs ${
                    agentId === a.id
                      ? "bg-[#00ff88]/[0.04] border-l-2 border-[#00ff88]"
                      : "border-l-2 border-transparent hover:bg-white/[0.02]"
                  }`}
                >
                  <span className={`text-[10px] font-medium ${agentId === a.id ? "text-[#00ff88]" : "text-[#333]"}`}>
                    {a.tag}
                  </span>
                  <div className="flex-1 min-w-0">
                    <span className={agentId === a.id ? "text-white" : "text-[#888]"}>
                      {a.name}
                    </span>
                    <span className="text-[#333] ml-2 text-[10px]">{a.desc}</span>
                  </div>
                  <span className={agentId === a.id ? "text-[#00ff88]" : "text-[#333]"}>
                    {a.price} SURGE
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Task form */}
          <div className="card space-y-4">
            <div className="card-title">Task Details</div>

            <div>
              <label className="block text-[9px] text-[#555] mb-1.5 uppercase tracking-[0.15em]">
                Prompt
              </label>
              <textarea
                className="input-field min-h-[140px]"
                placeholder={`Describe what ${agent.name} should do…`}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
              <div className="text-[9px] text-[#333] mt-1 text-right">
                {prompt.length} chars
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[9px] text-[#555] mb-1.5 uppercase tracking-[0.15em]">
                  Budget (SURGE)
                </label>
                <input
                  type="number"
                  className="input-field"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  min="1"
                />
              </div>
              <div>
                <label className="block text-[9px] text-[#555] mb-1.5 uppercase tracking-[0.15em]">
                  Deadline (min)
                </label>
                <input
                  type="number"
                  className="input-field"
                  value={deadlineMinutes}
                  onChange={(e) => setDeadlineMinutes(e.target.value)}
                  min="1"
                />
              </div>
            </div>

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={step > 0 || !isConnected}
              className="btn-primary w-full"
            >
              {step === 0 && `EXECUTE — ${budget} SURGE`}
              {step === 1 && "APPROVING…"}
              {step === 2 && "CREATING…"}
              {step >= 3 && "PROCESSING…"}
            </button>
          </div>
        </div>

        {/* Right: Sidebar */}
        <div className="space-y-4">
          {/* Cost breakdown */}
          <div className="card">
            <div className="card-title mb-3">Fee Breakdown</div>
            <div className="space-y-0">
              {[
                { label: "Agent payout", value: fees.agent, pct: "83%" },
                { label: "Developer pool", value: fees.devPool, pct: "10%" },
                { label: "Protocol fee", value: fees.protocol, pct: "5%" },
                { label: "Validator fee", value: fees.validator, pct: "2%" },
              ].map((r) => (
                <div key={r.label} className="flex justify-between py-1.5 border-b border-[#1a1a1a] last:border-0 text-[11px]">
                  <span className="text-[#555]">{r.label} <span className="text-[#333]">({r.pct})</span></span>
                  <span className="text-[#e8e8e8]">{r.value} <span className="text-[#333]">SURGE</span></span>
                </div>
              ))}
              <div className="flex justify-between pt-2 mt-1 border-t border-[#2a2a2a] text-xs">
                <span className="text-[#888]">Total</span>
                <span className="text-[#00ff88] font-medium">{budget} SURGE</span>
              </div>
            </div>
          </div>

          {/* Transaction status */}
          {(status || error) && (
            <div className={`card ${error ? "card-active border-[#ff3333]/20" : step === 4 ? "card-active" : ""}`}>
              <div className="card-title mb-3">Transaction</div>

              {error && (
                <div className="callout callout-danger mb-3">
                  <p className="text-[11px]">{error}</p>
                </div>
              )}

              {status && !error && (
                <div className="flex items-start gap-2 mb-3">
                  {step < 4 && (
                    <span className="live-dot mt-1 shrink-0" />
                  )}
                  {step === 4 && (
                    <span className="text-[#00ff88] text-xs shrink-0">✓</span>
                  )}
                  <p className="text-[11px] text-[#888]">{status}</p>
                </div>
              )}

              {/* Step indicators */}
              <div className="space-y-1">
                {["Approve", "Create", "Notify"].map((s, i) => {
                  const stepNum = i + 1;
                  const isDone = step > stepNum || (step === 4);
                  const isActive = step === stepNum;
                  return (
                    <div key={s} className="flex items-center gap-2 text-[10px]">
                      <span className={
                        isDone ? "text-[#00ff88]" :
                        isActive ? "text-[#ffbe0b]" : "text-[#333]"
                      }>
                        {isDone ? "✓" : isActive ? "▸" : "·"}
                      </span>
                      <span className={
                        isDone ? "text-[#555]" :
                        isActive ? "text-[#e8e8e8]" : "text-[#333]"
                      }>
                        {s}
                      </span>
                      {isActive && <span className="text-[#ffbe0b] animate-pulse">…</span>}
                    </div>
                  );
                })}
              </div>

              {taskId !== null && (
                <a href="/dashboard" className="text-[#00ff88] text-[11px] hover:underline mt-3 block">
                  → View in Dashboard
                </a>
              )}

              {createHash && (
                <p className="text-[9px] text-[#333] mt-2 truncate">
                  tx: {createHash}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
