"use client";

import { useState, useEffect, useCallback } from "react";
import { useAccount, useReadContract } from "wagmi";
import { formatEther } from "viem";
import { ADDRESSES, TaskManagerABI, AGENT_API_URL, ORACLE_API_URL } from "@/contracts";
import { ConnectWallet } from "@/components/ConnectWallet";

const AGENT_NAMES: Record<number, string> = {
  0: "Research Agent", 1: "Code Reviewer", 2: "Data Analyst", 3: "Content Writer",
};

const STATUS_MAP: Record<number, string> = {
  0: "CREATED", 1: "ACCEPTED", 2: "IN_PROGRESS",
  3: "SUBMITTED", 4: "VERIFIED", 5: "PAID", 6: "REFUNDED",
};

const STATUS_PILL_CLASS: Record<string, string> = {
  CREATED:     "pill-blue",
  ACCEPTED:    "pill-amber",
  IN_PROGRESS: "pill-amber",
  SUBMITTED:   "pill-violet",
  VERIFIED:    "pill-cyan",
  PAID:        "pill-active",
  REFUNDED:    "pill-red",
};

type Filter = "ALL" | "ACTIVE" | "COMPLETED";

export default function Dashboard() {
  const { address } = useAccount();
  const [filter, setFilter] = useState<Filter>("ALL");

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between animate-in">
        <div>
          <div className="section-header">
            <h1 className="text-lg font-semibold tracking-tight text-white">
              Dashboard
            </h1>
          </div>
          <p className="text-xs text-[#555] mt-1">
            Task status · agent logs · settlement tracking
          </p>
        </div>
        <ConnectWallet />
      </div>

      {/* Stats bar */}
      <div className="stat-grid animate-in stagger-1">
        <div className="stat">
          <span className="stat-label">Tasks</span>
          <span className="stat-value">{count}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Status</span>
          <span className="stat-value flex items-center gap-2">
            <span className="live-dot" />
            <span className="text-xs text-[#00ff88]">LIVE</span>
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Refresh</span>
          <span className="stat-value text-xs">3s</span>
        </div>
        <div className="stat">
          <span className="stat-label">Wallet</span>
          <span className="stat-value text-xs">
            {address ? `${address.slice(0,6)}…${address.slice(-4)}` : "—"}
          </span>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 animate-in stagger-2">
        {(["ALL", "ACTIVE", "COMPLETED"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`tab ${filter === f ? "tab-active" : ""}`}
          >
            {f}
          </button>
        ))}
        <div className="flex-1" />
        <a href="/new-task" className="btn-primary btn-sm">
          + New Task
        </a>
      </div>

      {/* Task list */}
      {count === 0 ? (
        <div className="card text-center py-16 animate-in">
          <p className="text-[#555] text-xs">NO TASKS FOUND</p>
          <a href="/new-task" className="text-[#00ff88] text-[11px] hover:underline mt-2 inline-block">
            → Create first task
          </a>
        </div>
      ) : (
        <div className="space-y-2">
          {Array.from({ length: count }, (_, i) => count - 1 - i).map((id) => (
            <TaskRow key={id} taskId={id} userAddress={address} filter={filter} />
          ))}
        </div>
      )}
    </div>
  );
}

function TaskRow({
  taskId,
  userAddress,
  filter,
}: {
  taskId: number;
  userAddress?: `0x${string}`;
  filter: Filter;
}) {
  const [agentStatus, setAgentStatus] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [autoVerified, setAutoVerified] = useState(false);
  const [expanded, setExpanded] = useState(false);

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

  if (!task) return <div className="card animate-pulse h-16 opacity-20" />;

  const t = task as any;
  const statusNum = Number(t.status);
  const statusStr = STATUS_MAP[statusNum] || "UNKNOWN";
  const agentNum = Number(t.agentId);
  const agentName = AGENT_NAMES[agentNum] || `Agent #${agentNum}`;

  // Filter logic
  const isActive = statusNum <= 3;
  const isCompleted = statusNum >= 4;
  if (filter === "ACTIVE" && !isActive) return null;
  if (filter === "COMPLETED" && !isCompleted) return null;

  const progressMap: Record<number, number> = {
    0: 5, 1: 20, 2: 40, 3: 70, 4: 90, 5: 100, 6: 100,
  };
  const progress = agentStatus?.progress
    ? Math.max(agentStatus.progress, progressMap[statusNum] || 0)
    : progressMap[statusNum] || 0;

  const barColor = statusNum === 5 ? "#00ff88" : statusNum === 6 ? "#ff3333" : "#ffbe0b";

  return (
    <div
      className={`card animate-in ${isActive ? "card-active" : ""}`}
      style={{ animationDelay: `${taskId * 0.03}s` }}
    >
      {/* Compact header — always visible */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left"
      >
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-[#333] w-6">
            {String(taskId).padStart(2, "0")}
          </span>

          <span className={`pill ${STATUS_PILL_CLASS[statusStr] || "pill-default"}`}>
            {statusStr}
          </span>

          <span className="text-xs text-[#888] flex-1 truncate">
            {agentName}
            <span className="text-[#333] mx-1.5">·</span>
            <span className="text-[#555]">{t.taskURI?.slice(0, 60) || "—"}</span>
          </span>

          <span className="text-xs text-[#e8e8e8]">
            {formatEther(t.price)} <span className="text-[#333]">SURGE</span>
          </span>

          {isActive && <span className="live-dot" />}

          <span className="text-[#333] text-xs">
            {expanded ? "▾" : "▸"}
          </span>
        </div>

        {/* Progress */}
        <div className="progress-track mt-2">
          <div
            className="progress-fill"
            style={{ width: `${progress}%`, background: barColor }}
          />
        </div>
      </button>

      {/* Expanded details */}
      {expanded && (
        <div className="mt-4 pt-3 border-t border-[#1a1a1a] space-y-3" style={{ animation: "fadeUp 0.2s ease-out" }}>
          {/* Data rows */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-1">
            <div className="flex justify-between text-[10px] py-0.5">
              <span className="text-[#333]">TASK ID</span>
              <span className="text-[#888]">#{taskId}</span>
            </div>
            <div className="flex justify-between text-[10px] py-0.5">
              <span className="text-[#333]">AGENT</span>
              <span className="text-[#888]">{agentName}</span>
            </div>
            <div className="flex justify-between text-[10px] py-0.5">
              <span className="text-[#333]">PRICE</span>
              <span className="text-[#888]">{formatEther(t.price)} SURGE</span>
            </div>
            <div className="flex justify-between text-[10px] py-0.5">
              <span className="text-[#333]">USER</span>
              <span className="text-[#888]">{t.user?.slice(0,6)}…{t.user?.slice(-4)}</span>
            </div>
            <div className="flex justify-between text-[10px] py-0.5">
              <span className="text-[#333]">PROGRESS</span>
              <span className="text-[#888]">{progress}%</span>
            </div>
            <div className="flex justify-between text-[10px] py-0.5">
              <span className="text-[#333]">STATUS</span>
              <span className={statusNum <= 3 ? "text-[#ffbe0b]" : statusNum === 5 ? "text-[#00ff88]" : "text-[#888]"}>
                {statusStr}
              </span>
            </div>
          </div>

          {/* Prompt */}
          {t.taskURI && (
            <div>
              <span className="text-[9px] text-[#333] uppercase tracking-[0.15em] block mb-1">Prompt</span>
              <p className="text-[11px] text-[#888] leading-relaxed bg-[#080808] p-2 border border-[#1a1a1a]">
                {t.taskURI}
              </p>
            </div>
          )}

          {/* Agent logs */}
          {agentStatus?.logs?.length > 0 && (
            <div>
              <span className="text-[9px] text-[#333] uppercase tracking-[0.15em] block mb-1">
                Agent Log
                <span className="text-[#00ff88] ml-2 normal-case">{agentStatus.status}</span>
              </span>
              <div className="bg-[#080808] border border-[#1a1a1a] p-2 space-y-0.5 max-h-32 overflow-y-auto">
                {agentStatus.logs.slice(-8).map((log: string, i: number) => (
                  <p key={i} className="text-[10px] text-[#555]">
                    <span className="text-[#333] mr-1">→</span>{log}
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* Proof */}
          {t.proofURI && (
            <div className="flex items-center gap-2 text-[10px]">
              <span className="text-[#333]">PROOF:</span>
              <a href={t.proofURI} target="_blank" className="text-[#00ff88] hover:underline truncate">
                {t.proofURI}
              </a>
            </div>
          )}

          {/* Verification result */}
          {verifyResult && !verifyResult.error && (
            <div className={`callout ${verifyResult.verdict === "pass" ? "callout-success" : "callout-danger"}`}>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium">
                  ORACLE: {verifyResult.verdict?.toUpperCase()}
                </span>
                <span className="text-[10px] text-[#555]">score: {verifyResult.score}/100</span>
              </div>
              <p className="text-[10px] text-[#555] mt-1">{verifyResult.reason}</p>
              {verifyResult.tx_hash && (
                <p className="text-[9px] text-[#333] mt-1">tx: {verifyResult.tx_hash.slice(0, 24)}…</p>
              )}
            </div>
          )}

          {/* On-chain verdict */}
          {statusNum >= 4 && !verifyResult && (
            <div className="callout callout-info">
              <span className="text-[11px]">
                Verdict: {t.verdictPass ? "PASS" : "FAIL"}
              </span>
              {t.verdictReason && (
                <p className="text-[10px] text-[#555] mt-0.5">{t.verdictReason}</p>
              )}
            </div>
          )}

          {/* Settlement banners */}
          {statusNum === 5 && (
            <div className="callout callout-success">
              <span className="text-[11px]">
                SETTLED — Funds distributed to agent, dev pool, protocol & validator
              </span>
            </div>
          )}
          {statusNum === 6 && (
            <div className="callout callout-danger">
              <span className="text-[11px]">REFUNDED — Funds returned to user</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            {statusNum === 3 && !autoVerified && (
              <button onClick={triggerVerification} disabled={verifying} className="btn-primary btn-sm">
                {verifying ? "VERIFYING…" : "VERIFY"}
              </button>
            )}
            {verifying && (
              <span className="text-[10px] text-[#ffbe0b] animate-pulse flex items-center gap-1">
                <span className="live-dot" style={{ background: "#ffbe0b" }} />
                Oracle processing…
              </span>
            )}
            <button onClick={() => refetch()} className="btn-secondary btn-sm">
              REFRESH
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
