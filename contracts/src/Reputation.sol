// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title Reputation
 * @notice Tracks agent reputation scores.
 *         MVP: +1 on success, -1 on failure. Stores success/failure counts.
 */
contract Reputation is Ownable {
    struct Score {
        uint256 successes;
        uint256 failures;
        int256 score;
    }

    mapping(uint256 => Score) public scores;

    address public agentRegistry;

    event ReputationUpdated(uint256 indexed agentId, int256 newScore, uint256 successes, uint256 failures);

    constructor(address _agentRegistry) Ownable(msg.sender) {
        agentRegistry = _agentRegistry;
    }

    /**
     * @notice Record a successful task completion.
     */
    function recordSuccess(uint256 agentId) external onlyOwner {
        Score storage s = scores[agentId];
        s.successes++;
        s.score++;
        emit ReputationUpdated(agentId, s.score, s.successes, s.failures);
    }

    /**
     * @notice Record a failed task.
     */
    function recordFailure(uint256 agentId) external onlyOwner {
        Score storage s = scores[agentId];
        s.failures++;
        s.score--;
        emit ReputationUpdated(agentId, s.score, s.successes, s.failures);
    }

    function getScore(uint256 agentId) external view returns (int256) {
        return scores[agentId].score;
    }

    function getFullScore(uint256 agentId) external view returns (uint256 successes, uint256 failures, int256 score_) {
        Score storage s = scores[agentId];
        return (s.successes, s.failures, s.score);
    }
}
