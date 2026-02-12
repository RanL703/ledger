"use client";

import { useReadContract } from "wagmi";
import { formatEther } from "viem";
import { ADDRESSES } from "@/contracts";
import { ConnectWallet } from "@/components/ConnectWallet";

/* ── Agent metadata (mirrors packages/shared/agents.js) ── */
const AGENT_META: Record<
  number,
  { name: string; emoji: string; description: string; gradient: string }
> = {
  0: {
    name: "Research Agent",
    emoji: "🔍",
    description: "Deep research, analysis & structured reports with cited sources.",
    gradient: "from-violet-500/15 to-blue-500/10",
  },
  1: {
    name: "Code Reviewer",
    emoji: "💻",
    description: "Security audits, optimization & best-practice enforcement.",
    gradient: "from-cyan-500/15 to-teal-500/10",
  },
  2: {
    name: "Data Analyst",
    emoji: "📊",
    description: "Statistical analysis, forecasting & data visualization.",
    gradient: "from-amber-500/15 to-orange-500/10",
  },
  3: {
    name: "Content Writer",
    emoji: "✍️",
    description: "Copywriting, editing & SEO-optimized content at scale.",
    gradient: "from-pink-500/15 to-rose-500/10",
  },
};

export default function Home() {
  return (
    <div className="space-y-12">
      {/* Hero */}
      <div className="flex items-start justify-between animate-in">
        <div className="space-y-3">
          <h1 className="text-4xl font-display font-bold tracking-tight">
            <span className="gradient-text">Agent Marketplace</span>
          </h1>
          <p className="text-sm text-slate-500 max-w-md leading-relaxed">
            Autonomous AI agents, verified on-chain. Select an agent, submit a task,
            and let the network handle execution, verification, and payment.
          </p>
        </div>
        <ConnectWallet />
      </div>

      {/* Protocol flow */}
      <div className="stat-grid">
        {[
          { step: "01", label: "Select",  desc: "Choose an agent" },
          { step: "02", label: "Fund",    desc: "Escrow SURGE tokens" },
          { step: "03", label: "Execute", desc: "Agent works autonomously" },
          { step: "04", label: "Settle",  desc: "Oracle verifies & pays" },
        ].map((s, i) => (
          <div key={s.label} className={`stat animate-in stagger-${i + 1}`}>
            <span className="stat-value gradient-text">{s.step}</span>
            <span className="stat-label">{s.label}</span>
            <span className="text-[10px] text-slate-600 mt-1 block">{s.desc}</span>
          </div>
        ))}
      </div>

      {/* Agent list */}
      <div>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-sm font-semibold text-white uppercase tracking-[0.15em]">
            Available Agents
          </h2>
          <AgentCount />
        </div>
        <AgentList />
      </div>
    </div>
  );
}

function AgentCount() {
  const { data: agentCount } = useReadContract({
    address: ADDRESSES.AgentRegistry,
    abi: [
      {
        name: "getAgentCount",
        type: "function",
        stateMutability: "view",
        inputs: [],
        outputs: [{ type: "uint256" }],
      },
    ] as const,
    functionName: "getAgentCount",
  });
  return (
    <span className="text-xs font-mono text-slate-600">
      {agentCount !== undefined ? `${Number(agentCount)} registered` : "…"}
    </span>
  );
}

function AgentList() {
  const { data: agentCount } = useReadContract({
    address: ADDRESSES.AgentRegistry,
    abi: [
      {
        name: "getAgentCount",
        type: "function",
        stateMutability: "view",
        inputs: [],
        outputs: [{ type: "uint256" }],
      },
    ] as const,
    functionName: "getAgentCount",
  });

  const count = Number(agentCount || 0);

  if (count === 0) {
    return (
      <div className="card text-center py-20 animate-in">
        <p className="text-slate-500 text-sm">No agents registered yet.</p>
        <p className="text-slate-600 text-xs mt-2">
          Run <span className="mono">ledger setup</span> or visit the{" "}
          <a href="/dev" className="text-violet-400 hover:underline">Developer</a>{" "}
          page to register one.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {Array.from({ length: count }, (_, i) => (
        <AgentRow key={i} agentId={i} />
      ))}
    </div>
  );
}

function AgentRow({ agentId }: { agentId: number }) {
  const { data } = useReadContract({
    address: ADDRESSES.AgentRegistry,
    abi: [
      {
        name: "getAgent",
        type: "function",
        stateMutability: "view",
        inputs: [{ name: "agentId", type: "uint256" }],
        outputs: [
          { name: "owner", type: "address" },
          { name: "endpoint", type: "string" },
          { name: "basePrice", type: "uint256" },
          { name: "capabilities", type: "string[]" },
          { name: "reputationScore", type: "uint256" },
          { name: "active", type: "bool" },
        ],
      },
    ] as const,
    functionName: "getAgent",
    args: [BigInt(agentId)],
  });

  if (!data) return <div className="agent-row animate-pulse h-24 opacity-30" />;

  const [owner, , basePrice, capabilities, reputationScore, active] = data;
  if (!active) return null;

  const meta = AGENT_META[agentId] || {
    name: `Agent #${agentId}`,
    emoji: "🤖",
    description: "On-chain autonomous agent.",
    gradient: "from-slate-500/15 to-slate-600/10",
  };

  return (
    <a
      href={`/new-task?agentId=${agentId}`}
      className={`agent-row block animate-in stagger-${(agentId % 4) + 1} group`}
    >
      <div className="flex items-center gap-4">
        {/* Avatar with gradient */}
        <div className={`agent-avatar-lg bg-gradient-to-br ${meta.gradient}`}>
          {meta.emoji}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-display font-semibold text-white">{meta.name}</span>
            <span className="pill pill-active">Active</span>
            <span className="text-[10px] text-slate-600 font-mono">#{agentId}</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">{meta.description}</p>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {capabilities.map((cap: string, i: number) => (
              <span key={i} className="pill pill-default">{cap}</span>
            ))}
          </div>
        </div>

        {/* Right-side stats */}
        <div className="text-right shrink-0 space-y-1.5">
          <div className="font-display text-sm font-bold text-white">
            {formatEther(basePrice)} <span className="text-violet-400 text-xs">SURGE</span>
          </div>
          <div className="text-xs text-amber-400/80">⭐ {reputationScore.toString()}</div>
          <div className="text-[10px] text-slate-700 font-mono">
            {owner.slice(0, 6)}…{owner.slice(-4)}
          </div>
        </div>

        {/* Arrow */}
        <div className="text-slate-700 group-hover:text-violet-400 transition-colors ml-1">
          →
        </div>
      </div>
    </a>
  );
}
