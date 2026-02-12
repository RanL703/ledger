// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title AgentRegistry
 * @notice Manages registration and metadata of AI agents in the marketplace.
 */
contract AgentRegistry is Ownable {
    struct Agent {
        address owner;
        string endpoint;
        uint256 basePrice;
        string[] capabilities;
        uint256 reputationScore;
        bool active;
    }

    uint256 public nextAgentId;
    mapping(uint256 => Agent) public agents;

    event AgentRegistered(uint256 indexed agentId, address indexed owner, string endpoint, uint256 basePrice);
    event AgentUpdated(uint256 indexed agentId);
    event AgentDeactivated(uint256 indexed agentId);

    constructor() Ownable(msg.sender) {}

    /**
     * @notice Register a new agent.
     * @return agentId The ID of the newly registered agent.
     */
    function registerAgent(
        string calldata endpoint,
        uint256 basePrice,
        string[] calldata capabilities
    ) external returns (uint256 agentId) {
        agentId = nextAgentId++;
        Agent storage a = agents[agentId];
        a.owner = msg.sender;
        a.endpoint = endpoint;
        a.basePrice = basePrice;
        a.active = true;
        for (uint256 i = 0; i < capabilities.length; i++) {
            a.capabilities.push(capabilities[i]);
        }
        emit AgentRegistered(agentId, msg.sender, endpoint, basePrice);
    }

    /**
     * @notice Update agent endpoint and price. Only owner.
     */
    function updateAgent(uint256 agentId, string calldata endpoint, uint256 basePrice) external {
        require(agents[agentId].owner == msg.sender, "Not agent owner");
        agents[agentId].endpoint = endpoint;
        agents[agentId].basePrice = basePrice;
        emit AgentUpdated(agentId);
    }

    function deactivateAgent(uint256 agentId) external {
        require(agents[agentId].owner == msg.sender, "Not agent owner");
        agents[agentId].active = false;
        emit AgentDeactivated(agentId);
    }

    function getAgent(uint256 agentId)
        external
        view
        returns (
            address owner,
            string memory endpoint,
            uint256 basePrice,
            string[] memory capabilities,
            uint256 reputationScore,
            bool active
        )
    {
        Agent storage a = agents[agentId];
        return (a.owner, a.endpoint, a.basePrice, a.capabilities, a.reputationScore, a.active);
    }

    function getAgentCount() external view returns (uint256) {
        return nextAgentId;
    }

    // Called by Reputation contract to update score
    function setReputationScore(uint256 agentId, uint256 score) external onlyOwner {
        agents[agentId].reputationScore = score;
    }
}
