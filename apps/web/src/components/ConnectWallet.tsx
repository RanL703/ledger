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
      <div className="flex items-center gap-3 text-xs">
        {balance !== undefined && (
          <span className="text-[#00ff88]">
            {parseFloat(formatEther(balance as bigint)).toFixed(1)}
            <span className="text-[#555] ml-1">SURGE</span>
          </span>
        )}
        <span className="text-[#555] border border-[#1a1a1a] px-2 py-1">
          {address.slice(0, 6)}…{address.slice(-4)}
        </span>
        <button
          onClick={() => disconnect()}
          className="text-[#333] hover:text-[#ff3333] transition-colors text-xs"
          title="Disconnect"
        >
          [×]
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
          className="btn-primary btn-sm"
        >
          Connect
        </button>
      ))}
    </div>
  );
}
