"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  useAccount,
  useWriteContract,
  useWaitForTransactionReceipt,
  useReadContract,
} from "wagmi";
import { parseEther, keccak256, toBytes } from "viem";
import {
  ADDRESSES,
  TaskManagerABI,
  SurgeTokenABI,
  AGENT_API_URL,
} from "@/contracts";
import { ConnectWallet } from "@/components/ConnectWallet";

const AGENT_META: Record<number, { name: string; emoji: string; price: string }> = {
  0: { name: "Research Agent",  emoji: "🔍", price: "50" },
  1: { name: "Code Reviewer",   emoji: "💻", price: "75" },
  2: { name: "Data Analyst",    emoji: "📊", price: "120" },
  3: { name: "Content Writer",  emoji: "✍️", price: "40" },
};

export default function NewTaskPage() {
  return (
    <Suspense fallback={<div className="text-slate-500 text-sm">Loading…</div>}>
      <NewTask />
    </Suspense>
  );
}

function NewTask() {
  const searchParams = useSearchParams();
  const { address, isConnected } = useAccount();

  const initAgent = searchParams.get("agentId") || "0";
  const [agentId, setAgentId] = useState(initAgent);
  const [prompt, setPrompt] = useState("");
  const [budget, setBudget] = useState(AGENT_META[Number(initAgent)]?.price || "100");
  const [deadlineMinutes, setDeadlineMinutes] = useState("60");
  const [status, setStatus] = useState("");
  const [taskId, setTaskId] = useState<number | null>(null);

  // Update suggested budget when agent changes
  useEffect(() => {
    const meta = AGENT_META[Number(agentId)];
    if (meta) setBudget(meta.price);
  }, [agentId]);

  // Step 1: Approve token spend
  const {
    writeContract: approve,
    data: approveHash,
    isPending: isApproving,
  } = useWriteContract();

  const { isSuccess: approveConfirmed } = useWaitForTransactionReceipt({
    hash: approveHash,
  });

  // Step 2: Create task
  const {
    writeContract: createTask,
    data: createHash,
    isPending: isCreating,
  } = useWriteContract();

  const { isSuccess: createConfirmed, data: createReceipt } =
    useWaitForTransactionReceipt({ hash: createHash });

  // Auto-create task after approval
  useEffect(() => {
    if (approveConfirmed && !createHash) {
      _createTask();
    }
  }, [approveConfirmed]);

  // After task created, trigger agent
  useEffect(() => {
    if (createConfirmed && createReceipt) {
      setStatus("Task created! Notifying agent…");
      _notifyAgent();
    }
  }, [createConfirmed]);

  const handleSubmit = async () => {
    if (!isConnected || !address) {
      setStatus("Connect your wallet first");
      return;
    }
    if (!prompt.trim()) {
      setStatus("Enter a task prompt");
      return;
    }

    setStatus("Approving token spend…");
    const budgetWei = parseEther(budget);

    approve({
      address: ADDRESSES.SurgeToken,
      abi: SurgeTokenABI,
      functionName: "approve",
      args: [ADDRESSES.EscrowVault, budgetWei],
    });
  };

  const _createTask = () => {
    setStatus("Creating task on-chain…");
    const budgetWei = parseEther(budget);
    const deadlineTs = BigInt(
      Math.floor(Date.now() / 1000) + parseInt(deadlineMinutes) * 60
    );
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
        const resp = await fetch(`${AGENT_API_URL}/agent/poll`, {
          method: "POST",
        });
        const data = await resp.json();
        if (data.processed?.length > 0) {
          const tid = data.processed[0];
          setTaskId(tid);
          setStatus(`✅ Agent accepted task #${tid}! Redirecting…`);
          setTimeout(() => { window.location.href = "/dashboard"; }, 2000);
          return;
        }
        retries--;
        if (retries > 0) {
          setStatus(`Waiting for agent to detect the task… (${3 - retries}/3)`);
          await new Promise((r) => setTimeout(r, 2000));
        }
      } catch {
        retries--;
        if (retries > 0) await new Promise((r) => setTimeout(r, 2000));
      }
    }
    setStatus("Task created on-chain! Agent will pick it up shortly — check the dashboard.");
    setTaskId(0);
  };

  const meta = AGENT_META[Number(agentId)];

  return (
    <div className="space-y-10">
      <div className="flex items-start justify-between animate-in">
        <div className="space-y-2">
          <h1 className="text-4xl font-display font-bold tracking-tight">
            <span className="gradient-text">New Task</span>
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed">Select an agent, describe your task, lock funds in escrow.</p>
        </div>
        <ConnectWallet />
      </div>

      <div className="max-w-2xl mx-auto space-y-6">
        {/* Agent selector */}
        <div className="card">
          <div className="card-title mb-5">Select Agent</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {Object.entries(AGENT_META).map(([id, m]) => (
              <button
                key={id}
                onClick={() => setAgentId(id)}
                className={`p-4 rounded-xl border text-left transition-all ${
                  agentId === id
                    ? "border-violet-500/50 bg-violet-500/10 shadow-lg shadow-violet-500/10"
                    : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.12] hover:bg-white/[0.04]"
                }`}
              >
                <div className="text-xl mb-1">{m.emoji}</div>
                <div className="text-xs font-medium text-white">{m.name}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">{m.price} SURGE</div>
              </button>
            ))}
          </div>
        </div>

        {/* Task form */}
        <div className="card space-y-5">
          <div className="card-title">Task Details</div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-2 uppercase tracking-[0.12em] font-display">Prompt</label>
            <textarea
              className="input-field min-h-[120px]"
              placeholder={meta ? `Describe what you want ${meta.name} to do…` : "Describe your task…"}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] text-slate-500 mb-2 uppercase tracking-[0.12em] font-display">Budget (SURGE)</label>
              <input
                type="number"
                className="input-field"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                min="1"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-2 uppercase tracking-[0.12em] font-display">Deadline (min)</label>
              <input
                type="number"
                className="input-field"
                value={deadlineMinutes}
                onChange={(e) => setDeadlineMinutes(e.target.value)}
                min="1"
              />
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={isApproving || isCreating || !isConnected}
            className="btn-primary w-full py-3"
          >
            {isApproving
              ? "Approving…"
              : isCreating
                ? "Creating Task…"
                : `Create Task — ${budget} SURGE`}
          </button>
        </div>

        {/* Status card */}
        {status && (
          <div className="card border-l-2 border-violet-500 animate-in">
            <div className="flex items-center gap-2 mb-3">
              {!taskId && taskId !== 0 && (
                <div className="w-3.5 h-3.5 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
              )}
              {(taskId !== null && taskId >= 0) && (
                <span className="text-emerald-400 text-sm">✓</span>
              )}
              <p className="text-sm text-slate-300">{status}</p>
            </div>

            {/* Step pills */}
            <div className="flex gap-2">
              <span className={`pill ${approveHash ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : isApproving ? 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse' : 'pill-default'}`}>
                1. Approve
              </span>
              <span className={`pill ${createHash ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : isCreating ? 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse' : 'pill-default'}`}>
                2. Create
              </span>
              <span className={`pill ${taskId !== null ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : createConfirmed ? 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse' : 'pill-default'}`}>
                3. Agent
              </span>
            </div>

            {taskId !== null && (
              <a href="/dashboard" className="text-violet-400 text-sm hover:underline mt-3 block">
                View task in Dashboard →
              </a>
            )}
            {createHash && (
              <p className="text-[10px] text-slate-600 mt-2 font-mono">
                Tx: {createHash}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
