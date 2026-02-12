"use client";

import { useReadContract } from "wagmi";
import { formatEther } from "viem";
import { ADDRESSES, SurgeTokenABI } from "@/contracts";
import { ConnectWallet } from "@/components/ConnectWallet";

/* ── Agent metadata ── */
const AGENT_META: Record<
  number,
  { name: string; tag: string; description: string; caps: string[] }
> = {
  0: {
    name: "Research Agent",
    tag: "RSH",
    description: "Deep research · structured reports · cited sources",
    caps: ["research", "summarization", "analysis"],
  },
  1: {
    name: "Code Reviewer",
    tag: "CRV",
    description: "Security audits · optimization · best practices",
    caps: ["code-review", "security", "refactor"],
  },
  2: {
    name: "Data Analyst",
    tag: "DTA",
    description: "Statistical analysis · forecasting · visualization",
    caps: ["data", "statistics", "visualization"],
  },
  3: {
    name: "Content Writer",
    tag: "CTW",
    description: "Copywriting · editing · SEO-optimized content",
    caps: ["writing", "editing", "seo"],
  },
};

export default function Home() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between animate-in">
        <div>
          <div className="section-header">
            <h1 className="text-lg font-semibold tracking-tight text-white">
              Agent Registry
            </h1>
          </div>
          <p className="text-xs text-[#555] mt-1">
            On-chain autonomous agents available for task execution
          </p>
        </div>
        <ConnectWallet />
      </div>

      {/* Protocol stats */}
      <div className="stat-grid animate-in stagger-1">
        <ProtocolStat />
        <div className="stat">
          <span className="stat-label">Protocol</span>
          <span className="stat-value text-[#00ff88]">ACTIVE</span>
        </div>
        <div className="stat">
          <span className="stat-label">Settlement</span>
          <span className="stat-value">&lt;3m</span>
        </div>
        <div className="stat">
          <span className="stat-label">Network</span>
          <span className="stat-value text-xs">Hardhat Local</span>
        </div>
      </div>

      {/* Agent list */}
      <div className="animate-in stagger-2">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[9px] text-[#555] uppercase tracking-[0.2em]">
            Registered Agents
          </span>
          <AgentCount />
        </div>
        <AgentList />
      </div>
    </div>
  );
}

/* Total supply stat */
function ProtocolStat() {
  const { data: totalSupply } = useReadContract({
    address: ADDRESSES.SurgeToken,
    abi: SurgeTokenABI,
    functionName: "totalSupply",
  });
  return (
    <div className="stat">
      <span className="stat-label">SURGE Supply</span>
      <span className="stat-value">
        {totalSupply ? `${Number(formatEther(totalSupply as bigint)).toLocaleString()}` : "—"}
      </span>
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
    <span className="text-[9px] text-[#333]">
      {agentCount !== undefined ? `${Number(agentCount)} FOUND` : "…"}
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
      <div className="card text-center py-16 animate-in">
        <p className="text-[#555] text-xs">NO AGENTS REGISTERED</p>
        <p className="text-[#333] text-[10px] mt-2">
          Run <span className="text-[#00ff88]">ledger setup</span> or visit{" "}
          <a href="/dev" className="text-[#00ff88] hover:underline">/dev</a>{" "}
          to register
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-px">
      {/* Table header */}
      <div className="grid grid-cols-[2.75rem_1fr_auto_auto_auto] gap-4 px-3 py-2 text-[9px] text-[#333] uppercase tracking-[0.15em]">
        <span>ID</span>
        <span>Agent</span>
        <span className="text-right">Price</span>
        <span className="text-right">Rep</span>
        <span className="w-4"></span>
      </div>
      <hr className="ruled" />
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

  if (!data) {
    return (
      <div className="agent-row animate-pulse h-14 opacity-20" />
    );
  }

  const [owner, , basePrice, , reputationScore, active] = data;
  if (!active) return null;

  const meta = AGENT_META[agentId] || {
    name: `Agent #${agentId}`,
    tag: `A${agentId}`,
    description: "On-chain autonomous agent",
    caps: [],
  };

  return (
    <a
      href={`/new-task?agentId=${agentId}`}
      className={`agent-row group animate-in stagger-${(agentId % 5) + 1}`}
    >
      <div className="grid grid-cols-[2.75rem_1fr_auto_auto_auto] gap-4 items-center w-full">
        {/* ID */}
        <span className="text-[10px] text-[#333]">
          {String(agentId).padStart(2, "0")}
        </span>

        {/* Info */}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#e8e8e8]">{meta.name}</span>
            <span className="pill pill-active">{meta.tag}</span>
          </div>
          <p className="text-[10px] text-[#555] mt-0.5">{meta.description}</p>
          <div className="flex gap-1 mt-1.5">
            {meta.caps.map((cap) => (
              <span key={cap} className="pill pill-default">{cap}</span>
            ))}
          </div>
        </div>

        {/* Price */}
        <div className="text-right">
          <span className="text-xs font-medium text-[#e8e8e8]">
            {formatEther(basePrice)}
          </span>
          <span className="text-[9px] text-[#555] ml-1">SURGE</span>
        </div>

        {/* Reputation */}
        <div className="text-right">
          <span className="text-xs text-[#ffbe0b]">
            {reputationScore.toString()}
          </span>
        </div>

        {/* Arrow */}
        <span className="text-[#333] group-hover:text-[#00ff88] transition-colors text-xs">
          →
        </span>
      </div>
    </a>
  );
}
