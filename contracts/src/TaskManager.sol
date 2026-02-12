// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./AgentRegistry.sol";
import "./EscrowVault.sol";
import "./Reputation.sol";

/**
 * @title TaskManager
 * @notice Core coordinator: creates tasks, manages lifecycle, triggers escrow and reputation.
 *
 * Task states:
 *   0 = CREATED
 *   1 = ACCEPTED
 *   2 = IN_PROGRESS
 *   3 = SUBMITTED
 *   4 = VERIFIED
 *   5 = PAID
 *   6 = REFUNDED
 */
contract TaskManager is Ownable {
    enum Status {
        CREATED,
        ACCEPTED,
        IN_PROGRESS,
        SUBMITTED,
        VERIFIED,
        PAID,
        REFUNDED
    }

    struct Task {
        uint256 taskId;
        address user;
        uint256 agentId;
        address agentWallet;
        uint256 price;
        uint256 deadline;
        string taskURI;
        bytes32 taskHash;
        string proofURI;
        bytes32 proofHash;
        Status status;
        bool verdictPass;
        string verdictReason;
    }

    AgentRegistry public agentRegistry;
    EscrowVault public escrowVault;
    Reputation public reputation;

    address public oracle; // authorized oracle address

    uint256 public nextTaskId;
    mapping(uint256 => Task) public tasks;

    event TaskCreated(uint256 indexed taskId, address indexed user, uint256 indexed agentId, uint256 price);
    event TaskAccepted(uint256 indexed taskId, address indexed agent);
    event TaskInProgress(uint256 indexed taskId);
    event TaskSubmitted(uint256 indexed taskId, string proofURI, bytes32 proofHash);
    event TaskVerified(uint256 indexed taskId, bool pass, string reason);
    event TaskPaid(uint256 indexed taskId);
    event TaskRefunded(uint256 indexed taskId);

    constructor(address _agentRegistry, address _escrowVault, address _reputation) Ownable(msg.sender) {
        agentRegistry = AgentRegistry(_agentRegistry);
        escrowVault = EscrowVault(_escrowVault);
        reputation = Reputation(_reputation);
    }

    function setOracle(address _oracle) external onlyOwner {
        oracle = _oracle;
    }

    /**
     * @notice Create a new task. User must have approved EscrowVault for `price` tokens.
     */
    function createTask(
        uint256 agentId,
        uint256 price,
        uint256 deadline,
        string calldata taskURI,
        bytes32 taskHash
    ) external returns (uint256 taskId) {
        (address agentOwner, , uint256 basePrice, , , bool active) = agentRegistry.getAgent(agentId);
        require(active, "Agent not active");
        require(price >= basePrice, "Below base price");
        require(deadline > block.timestamp, "Deadline in past");

        taskId = nextTaskId++;
        Task storage t = tasks[taskId];
        t.taskId = taskId;
        t.user = msg.sender;
        t.agentId = agentId;
        t.agentWallet = agentOwner;
        t.price = price;
        t.deadline = deadline;
        t.taskURI = taskURI;
        t.taskHash = taskHash;
        t.status = Status.CREATED;

        // Lock funds
        escrowVault.lockFunds(taskId, msg.sender, agentOwner, oracle, price);

        emit TaskCreated(taskId, msg.sender, agentId, price);
    }

    /**
     * @notice Agent accepts the task.
     */
    function acceptTask(uint256 taskId) external {
        Task storage t = tasks[taskId];
        require(t.status == Status.CREATED, "Not CREATED");
        require(msg.sender == t.agentWallet, "Not agent");
        require(block.timestamp < t.deadline, "Deadline passed");

        t.status = Status.ACCEPTED;
        emit TaskAccepted(taskId, msg.sender);
    }

    function startTask(uint256 taskId) external {
        Task storage t = tasks[taskId];
        require(t.status == Status.ACCEPTED, "Not ACCEPTED");
        require(msg.sender == t.agentWallet, "Not agent");

        t.status = Status.IN_PROGRESS;
        emit TaskInProgress(taskId);
    }

    /**
     * @notice Agent submits proof.
     */
    function submitProof(
        uint256 taskId,
        string calldata proofURI,
        bytes32 proofHash
    ) external {
        Task storage t = tasks[taskId];
        require(
            t.status == Status.ACCEPTED || t.status == Status.IN_PROGRESS,
            "Cannot submit"
        );
        require(msg.sender == t.agentWallet, "Not agent");
        require(block.timestamp < t.deadline, "Deadline passed");

        t.proofURI = proofURI;
        t.proofHash = proofHash;
        t.status = Status.SUBMITTED;

        emit TaskSubmitted(taskId, proofURI, proofHash);
    }

    /**
     * @notice Oracle posts verification verdict.
     */
    function verify(uint256 taskId, bool pass, string calldata reason) external {
        require(msg.sender == oracle, "Not oracle");
        Task storage t = tasks[taskId];
        require(t.status == Status.SUBMITTED, "Not SUBMITTED");

        t.verdictPass = pass;
        t.verdictReason = reason;
        t.status = Status.VERIFIED;

        emit TaskVerified(taskId, pass, reason);

        if (pass) {
            // Release payment
            escrowVault.releaseFunds(taskId);
            t.status = Status.PAID;
            reputation.recordSuccess(t.agentId);
            emit TaskPaid(taskId);
        } else {
            // Refund user
            escrowVault.refundFunds(taskId);
            t.status = Status.REFUNDED;
            reputation.recordFailure(t.agentId);
            emit TaskRefunded(taskId);
        }
    }

    /**
     * @notice Anyone can trigger refund if deadline passed and task not settled.
     */
    function claimRefund(uint256 taskId) external {
        Task storage t = tasks[taskId];
        require(block.timestamp >= t.deadline, "Deadline not reached");
        require(
            t.status == Status.CREATED ||
                t.status == Status.ACCEPTED ||
                t.status == Status.IN_PROGRESS,
            "Cannot refund at this stage"
        );

        escrowVault.refundFunds(taskId);
        t.status = Status.REFUNDED;
        reputation.recordFailure(t.agentId);
        emit TaskRefunded(taskId);
    }

    function getTask(uint256 taskId) external view returns (Task memory) {
        return tasks[taskId];
    }

    function getTaskCount() external view returns (uint256) {
        return nextTaskId;
    }
}
