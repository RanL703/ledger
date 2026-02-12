// Contract addresses — loaded from the shared deployment output
// These will be populated after deployment
import addressesJson from "../../../packages/shared/addresses.json";

export const ADDRESSES = {
  SurgeToken: addressesJson.SurgeToken as `0x${string}`,
  AgentRegistry: addressesJson.AgentRegistry as `0x${string}`,
  TaskManager: addressesJson.TaskManager as `0x${string}`,
  EscrowVault: addressesJson.EscrowVault as `0x${string}`,
  RevenueSplitter: addressesJson.RevenueSplitter as `0x${string}`,
  Reputation: addressesJson.Reputation as `0x${string}`,
};

// ABIs
export { default as SurgeTokenABI } from "../../../packages/shared/abis/SurgeToken.json";
export { default as AgentRegistryABI } from "../../../packages/shared/abis/AgentRegistry.json";
export { default as TaskManagerABI } from "../../../packages/shared/abis/TaskManager.json";
export { default as EscrowVaultABI } from "../../../packages/shared/abis/EscrowVault.json";
export { default as RevenueSplitterABI } from "../../../packages/shared/abis/RevenueSplitter.json";
export { default as ReputationABI } from "../../../packages/shared/abis/Reputation.json";

// Agent runtime URL
export const AGENT_API_URL =
  process.env.NEXT_PUBLIC_AGENT_API_URL || "http://localhost:8001";

// Oracle URL
export const ORACLE_API_URL =
  process.env.NEXT_PUBLIC_ORACLE_API_URL || "http://localhost:8002";
