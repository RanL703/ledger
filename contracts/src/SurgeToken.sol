// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title SurgeToken
 * @notice Simple ERC-20 test token used as the payment currency in AgentLedger.
 */
contract SurgeToken is ERC20, Ownable {
    constructor(uint256 initialSupply) ERC20("Surge Token", "SURGE") Ownable(msg.sender) {
        _mint(msg.sender, initialSupply);
    }

    /// @notice Owner can mint more tokens (for testnet convenience).
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}
