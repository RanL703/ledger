"use client";

import { useAccount, useConnect, useDisconnect } from "wagmi";
import { useReadContract } from "wagmi";
import { formatEther } from "viem";
import { ADDRESSES, SurgeTokenABI } from "@/contracts";

export function ConnectWallet() {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();

  const { data: balance } = useReadContract({
    address: ADDRESSES.SurgeToken,
    abi: SurgeTokenABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-2.5">
        {balance !== undefined && (
          <span className="text-xs font-display font-medium text-amber-400/80">
            {parseFloat(formatEther(balance as bigint)).toFixed(1)} SURGE
          </span>
        )}
        <span className="text-xs font-mono text-violet-400 bg-violet-500/10 px-2.5 py-1.5 rounded-lg border border-violet-500/15">
          {address.slice(0, 6)}…{address.slice(-4)}
        </span>
        <button
          onClick={() => disconnect()}
          className="text-xs text-slate-600 hover:text-slate-300 transition-colors w-6 h-6 rounded-md hover:bg-white/[0.04] flex items-center justify-center"
        >
          ×
        </button>
      </div>
    );
  }

  return (
    <div>
      {connectors.map((connector) => (
        <button
          key={connector.uid}
          onClick={() => connect({ connector })}
          className="btn-sm btn-primary"
        >
          Connect Wallet
        </button>
      ))}
    </div>
  );
}
