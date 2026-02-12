// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title RevenueSplitter
 * @notice Distributes the developer pool share among extension contributors.
 *
 * For each agent, a set of extension splits can be configured (in bps out of 10000).
 * When funds arrive for an agent, they are distributed proportionally.
 * Any remainder (if splits < 100%) goes to the agent owner.
 */
contract RevenueSplitter is Ownable {
    using SafeERC20 for IERC20;

    IERC20 public immutable token;

    struct Split {
        address recipient;
        uint256 bps; // out of 10000
    }

    // agentId => array of splits
    mapping(uint256 => Split[]) public agentSplits;
    // agentId => total bps configured
    mapping(uint256 => uint256) public totalBps;
    // agentId => owner (who can configure splits)
    mapping(uint256 => address) public agentOwners;

    event SplitConfigured(uint256 indexed agentId, address recipient, uint256 bps);
    event DevPoolDistributed(uint256 indexed agentId, uint256 totalAmount);
    event SplitPaid(uint256 indexed agentId, address indexed recipient, uint256 amount);

    constructor(address _token) Ownable(msg.sender) {
        token = IERC20(_token);
    }

    /**
     * @notice Set the owner of an agent for split configuration. Called during agent registration.
     */
    function setAgentOwner(uint256 agentId, address owner_) external onlyOwner {
        agentOwners[agentId] = owner_;
    }

    /**
     * @notice Configure extension splits for an agent. Replaces existing config.
     */
    function configureSplits(
        uint256 agentId,
        address[] calldata recipients,
        uint256[] calldata bpsArr
    ) external {
        require(
            agentOwners[agentId] == msg.sender || owner() == msg.sender,
            "Not authorized"
        );
        require(recipients.length == bpsArr.length, "Length mismatch");

        delete agentSplits[agentId];
        uint256 total = 0;
        for (uint256 i = 0; i < recipients.length; i++) {
            total += bpsArr[i];
            agentSplits[agentId].push(Split(recipients[i], bpsArr[i]));
            emit SplitConfigured(agentId, recipients[i], bpsArr[i]);
        }
        require(total <= 10000, "Splits exceed 100%");
        totalBps[agentId] = total;
    }

    /**
     * @notice Distribute funds that have been sent to this contract for a given agent.
     * @param agentId The agent whose extensions to pay
     * @param amount The amount to distribute
     * @param agentFallback Where to send remainder
     */
    function distribute(uint256 agentId, uint256 amount, address agentFallback) external onlyOwner {
        require(amount > 0, "Nothing to distribute");

        uint256 distributed = 0;
        Split[] storage splits = agentSplits[agentId];

        for (uint256 i = 0; i < splits.length; i++) {
            uint256 share = (amount * splits[i].bps) / 10000;
            if (share > 0) {
                token.safeTransfer(splits[i].recipient, share);
                emit SplitPaid(agentId, splits[i].recipient, share);
                distributed += share;
            }
        }

        // Remainder goes to agent owner
        uint256 remainder = amount - distributed;
        if (remainder > 0) {
            token.safeTransfer(agentFallback, remainder);
            emit SplitPaid(agentId, agentFallback, remainder);
        }

        emit DevPoolDistributed(agentId, amount);
    }

    function getSplitsCount(uint256 agentId) external view returns (uint256) {
        return agentSplits[agentId].length;
    }

    function getSplit(uint256 agentId, uint256 index) external view returns (address, uint256) {
        Split storage s = agentSplits[agentId][index];
        return (s.recipient, s.bps);
    }
}
