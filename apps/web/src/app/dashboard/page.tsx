"use client";

import { useState, useEffect, useCallback } from "react";
import { useAccount, useReadContract } from "wagmi";
import { formatEther } from "viem";
import { ADDRESSES, TaskManagerABI, AGENT_API_URL, ORACLE_API_URL } from "@/contracts";
import { ConnectWallet } from "@/components/ConnectWallet";

const AGENT_META: Record<number, { name: string; emoji: string }> = {
  0: { name: "Research Agent",  emoji: "🔍" },
  1: { name: "Code Reviewer",   emoji: "💻" },
  2: { name: "Data Analyst",    emoji: "📊" },
  3: { name: "Content Writer",  emoji: "✍️" },
};

const STATUS_MAP: Record<number, string> = {
  0: "CREATED", 1: "ACCEPTED", 2: "IN_PROGRESS",
  3: "SUBMITTED", 4: "VERIFIED", 5: "PAID", 6: "REFUNDED",
};

const STATUS_PILL: Record<string, string> = {
  CREATED:     "bg-blue-500/10 text-blue-400 border-blue-500/20",
  ACCEPTED:    "bg-amber-500/10 text-amber-400 border-amber-500/20",
  IN_PROGRESS: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  SUBMITTED:   "bg-violet-500/10 text-violet-400 border-violet-500/20",
  VERIFIED:    "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
  PAID:        "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  REFUNDED:    "bg-red-500/10 text-red-400 border-red-500/20",
};

export default function Dashboard() {
  const { address } = useAccount();

  const { data: taskCount, refetch: refetchCount } = useReadContract({
    address: ADDRESSES.TaskManager,
    abi: TaskManagerABI,
    functionName: "getTaskCount",
  });

  useEffect(() => {
    const interval = setInterval(() => refetchCount(), 3000);
    return () => clearInterval(interval);
  }, [refetchCount]);

  const count = Number(taskCount || 0);

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between animate-in">
        <div className="space-y-2">
          <h1 className="text-4xl font-display font-bold tracking-tight">
            <span className="gradient-text">Dashboard</span>
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed">Track tasks, agent progress & settlements.</p>
        </div>
        <ConnectWallet />
      </div>

      {/* Quick stats */}
      <div className="stat-grid">
        <div className="stat">
          <span className="stat-value gradient-text">{count}</span>
          <span className="stat-label">Total Tasks</span>
        </div>
        <div className="stat">
          <span className="stat-value text-violet-400">●</span>
          <span className="stat-label">Auto-refresh 3s</span>
        </div>
      </div>

      {count === 0 ? (
        <div className="card text-center py-20 animate-in">
          <p className="text-slate-500 text-sm">No tasks yet.</p>
          <a href="/new-task" className="text-violet-400 text-sm hover:underline mt-2 inline-block">
            Create your first task →
          </a>
        </div>
      ) : (
        <div className="space-y-3">
          {Array.from({ length: count }, (_, i) => (
            <TaskRow key={i} taskId={i} userAddress={address} />
          ))}
        </div>
      )}
    </div>
  );
}

function TaskRow({
  taskId,
  userAddress,
}: {
  taskId: number;
  userAddress?: `0x${string}`;
}) {
  const [agentStatus, setAgentStatus] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [autoVerified, setAutoVerified] = useState(false);

  const { data: task, refetch } = useReadContract({
    address: ADDRESSES.TaskManager,
    abi: TaskManagerABI,
    functionName: "getTask",
    args: [BigInt(taskId)],
  });

  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
      fetchAgentStatus();
    }, 3000);
    return () => clearInterval(interval);
  }, [taskId]);

  const fetchAgentStatus = useCallback(async () => {
    try {
      const resp = await fetch(`${AGENT_API_URL}/agent/status?task_id=${taskId}`);
      if (resp.ok) setAgentStatus(await resp.json());
    } catch {}
  }, [taskId]);

  useEffect(() => { fetchAgentStatus(); }, [fetchAgentStatus]);

  // Auto-verify on SUBMITTED
  useEffect(() => {
    if (task && !autoVerified) {
      const t = task as any;
      if (Number(t.status) === 3) {
        setAutoVerified(true);
        setTimeout(() => triggerVerification(), 2000);
      }
    }
  }, [task, autoVerified]);

  const triggerVerification = async () => {
    setVerifying(true);
    try {
      const resp = await fetch(`${ORACLE_API_URL}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task_id: taskId }),
      });
      const data = await resp.json();
      setVerifyResult(data);
      refetch();
    } catch (e: any) {
      setVerifyResult({ error: e.message });
    } finally {
      setVerifying(false);
    }
  };

  if (!task) return <div className="card animate-pulse h-20" />;

  const t = task as any;
  const statusNum = Number(t.status);
  const statusStr = STATUS_MAP[statusNum] || "UNKNOWN";
  const agentNum = Number(t.agentId);
  const meta = AGENT_META[agentNum] || { name: `Agent #${agentNum}`, emoji: "🤖" };

  const progressFromStatus: Record<number, number> = {
    0: 5, 1: 20, 2: 40, 3: 75, 4: 90, 5: 100, 6: 100,
  };
  const overallProgress = agentStatus?.progress
    ? Math.max(agentStatus.progress, progressFromStatus[statusNum] || 0)
    : progressFromStatus[statusNum] || 0;

  const barColor = statusNum === 5 ? "#00d47e" : statusNum === 6 ? "#ef4444" : "#7c3aed";

  return (
    <div className="card">
      {/* Header row */}
      <div className="flex items-center gap-3">
        <div className="agent-avatar">{meta.emoji}</div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-display font-semibold text-white">#{taskId}</span>
            <span className={`pill ${STATUS_PILL[statusStr] || "pill-default"}`}>
              {statusStr}
            </span>
            <span className="text-xs text-slate-500">{meta.name}</span>
            {statusNum <= 3 && (
              <span className="text-[10px] text-violet-400 animate-pulse">● live</span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5 truncate max-w-lg">{t.taskURI}</p>
        </div>

        <div className="text-right shrink-0">
          <div className="text-sm font-semibold text-white">{formatEther(t.price)} SURGE</div>
          <div className="text-[10px] text-slate-600 font-mono">
            {t.user?.slice(0, 6)}…{t.user?.slice(-4)}
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] text-slate-600 uppercase tracking-wider">Progress</span>
          <span className="text-[10px] text-slate-600">{overallProgress}%</span>
        </div>
        <div className="w-full bg-white/[0.04] rounded-full h-1.5">
          <div
            className="h-1.5 rounded-full transition-all duration-500"
            style={{ width: `${overallProgress}%`, backgroundColor: barColor }}
          />
        </div>
      </div>

      {/* Agent logs */}
      {agentStatus && agentStatus.logs?.length > 0 && (
        <div className="mt-3 p-3 bg-black/30 rounded-xl border border-white/[0.06]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] text-slate-600 uppercase tracking-wider">Agent Logs</span>
            <span className="text-[10px] text-violet-400">{agentStatus.status}</span>
          </div>
          <div className="space-y-0.5 font-mono">
            {agentStatus.logs.slice(-5).map((log: string, i: number) => (
              <p key={i} className="text-[10px] text-slate-600">→ {log}</p>
            ))}
          </div>
        </div>
      )}

      {/* Proof */}
      {t.proofURI && (
        <div className="mt-2 flex items-center gap-2">
          <span className="text-[10px] text-slate-600">📄 Proof:</span>
          <a href={t.proofURI} target="_blank" className="text-[10px] text-violet-400 hover:underline truncate">
            {t.proofURI}
          </a>
        </div>
      )}

      {/* Verification result */}
      {verifyResult && !verifyResult.error && (
        <div className={`callout mt-3 ${verifyResult.verdict === "pass" ? "callout-success" : "callout-danger"}`}>
          <div className="flex items-center gap-2">
            <span className="text-sm">{verifyResult.verdict === "pass" ? "✅" : "❌"}</span>
            <span className="text-xs font-medium text-white">
              Oracle: {verifyResult.verdict?.toUpperCase()}
            </span>
            <span className="text-[10px] text-slate-500">score: {verifyResult.score}/100</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">{verifyResult.reason}</p>
          {verifyResult.tx_hash && (
            <p className="text-[10px] text-slate-600 mt-1 font-mono">Tx: {verifyResult.tx_hash.slice(0, 20)}…</p>
          )}
        </div>
      )}

      {/* On-chain verdict */}
      {statusNum >= 4 && !verifyResult && (
        <div className="callout callout-info mt-3">
          <p className="text-xs text-slate-300">
            Verdict: {t.verdictPass ? "✅ PASS" : "❌ FAIL"}
          </p>
          {t.verdictReason && <p className="text-[10px] text-slate-500 mt-1">{t.verdictReason}</p>}
        </div>
      )}

      {/* Payment / Refund banners */}
      {statusNum === 5 && (
        <div className="callout callout-success mt-3">
          <p className="text-xs font-medium">
            💰 Payment released — funds distributed to agent, dev pool, protocol & validator.
          </p>
        </div>
      )}
      {statusNum === 6 && (
        <div className="callout callout-danger mt-3">
          <p className="text-xs font-medium">🔄 Refunded — funds returned to user.</p>
        </div>
      )}

      {/* Actions */}
      <div className="mt-3 flex gap-2">
        {statusNum === 3 && !autoVerified && (
          <button onClick={triggerVerification} disabled={verifying} className="btn-sm btn-primary">
            {verifying ? "⏳ Verifying…" : "🔍 Verify"}
          </button>
        )}
        {verifying && (
          <span className="text-[10px] text-violet-400 animate-pulse flex items-center">
            ⏳ Oracle verifying…
          </span>
        )}
        <button onClick={() => refetch()} className="btn-sm btn-secondary">
          🔄 Refresh
        </button>
      </div>
    </div>
  );
}
