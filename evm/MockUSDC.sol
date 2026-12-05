// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract MockUSDC {
    address public issuer;
    uint256 public totalSupply;

    constructor(address _issuer) {
        issuer = _issuer;
        totalSupply = 1000000 * 10 ** 6;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        // Simple transfer logic
        return true;
    }
}
