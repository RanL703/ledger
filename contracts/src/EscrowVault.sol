// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title EscrowVault
 * @notice Holds task funds in escrow and handles release/refund with revenue splitting.
 *
 * Fee model (basis points, 10000 = 100%):
 *   Protocol  :  500 bps (5%)
 *   Validator  :  200 bps (2%)
 *   Dev Pool  : 1000 bps (10%)
 *   Agent     : 8300 bps (83%)
 */
contract EscrowVault is ReentrancyGuard, Ownable {
    using SafeERC20 for IERC20;

    IERC20 public immutable token;

    uint256 public constant PROTOCOL_BPS = 500;
    uint256 public constant VALIDATOR_BPS = 200;
    uint256 public constant DEV_POOL_BPS = 1000;
    uint256 public constant AGENT_BPS = 8300;
    uint256 public constant BPS_DENOM = 10000;

    address public protocolTreasury;
    address public revenueSplitter; // receives dev pool share

    struct Escrow {
        address user;
        address agent;
        address validator;
        uint256 amount;
        bool released;
        bool refunded;
    }

    mapping(uint256 => Escrow) public escrows;

    event FundsLocked(uint256 indexed taskId, address indexed user, uint256 amount);
    event FundsReleased(uint256 indexed taskId, address indexed agent, uint256 agentAmount);
    event FundsRefunded(uint256 indexed taskId, address indexed user, uint256 amount);
    event Paid(uint256 indexed taskId, address indexed recipient, uint256 amount);

    constructor(address _token, address _protocolTreasury, address _revenueSplitter) Ownable(msg.sender) {
        token = IERC20(_token);
        protocolTreasury = _protocolTreasury;
        revenueSplitter = _revenueSplitter;
    }

    function setRevenueSplitter(address _rs) external onlyOwner {
        revenueSplitter = _rs;
    }

    function setProtocolTreasury(address _t) external onlyOwner {
        protocolTreasury = _t;
    }

    /**
     * @notice Lock funds for a task. Caller must have approved this contract.
     */
    function lockFunds(
        uint256 taskId,
        address user,
        address agent,
        address validator,
        uint256 amount
    ) external {
        require(escrows[taskId].amount == 0, "Already funded");
        escrows[taskId] = Escrow(user, agent, validator, amount, false, false);
        token.safeTransferFrom(user, address(this), amount);
        emit FundsLocked(taskId, user, amount);
    }

    /**
     * @notice Release funds after verification. Only callable by owner (TaskManager).
     */
    function releaseFunds(uint256 taskId) external onlyOwner nonReentrant {
        Escrow storage e = escrows[taskId];
        require(e.amount > 0, "No escrow");
        require(!e.released && !e.refunded, "Already settled");

        e.released = true;

        uint256 total = e.amount;
        uint256 protocolFee = (total * PROTOCOL_BPS) / BPS_DENOM;
        uint256 validatorFee = (total * VALIDATOR_BPS) / BPS_DENOM;
        uint256 devPool = (total * DEV_POOL_BPS) / BPS_DENOM;
        uint256 agentPay = total - protocolFee - validatorFee - devPool;

        token.safeTransfer(protocolTreasury, protocolFee);
        emit Paid(taskId, protocolTreasury, protocolFee);

        token.safeTransfer(e.validator, validatorFee);
        emit Paid(taskId, e.validator, validatorFee);

        token.safeTransfer(revenueSplitter, devPool);
        emit Paid(taskId, revenueSplitter, devPool);

        token.safeTransfer(e.agent, agentPay);
        emit Paid(taskId, e.agent, agentPay);

        emit FundsReleased(taskId, e.agent, agentPay);
    }

    /**
     * @notice Refund user if task failed or deadline passed. Only owner (TaskManager).
     */
    function refundFunds(uint256 taskId) external onlyOwner nonReentrant {
        Escrow storage e = escrows[taskId];
        require(e.amount > 0, "No escrow");
        require(!e.released && !e.refunded, "Already settled");

        e.refunded = true;
        token.safeTransfer(e.user, e.amount);
        emit FundsRefunded(taskId, e.user, e.amount);
    }
}
