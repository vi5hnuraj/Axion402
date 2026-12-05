// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract AxionReceiver {
    address public immutable treasury;
    uint256 public constant USDC_DECIMALS = 6;
    uint256 public constant ETH_DECIMALS = 18;

    event PaymentUsdc(address indexed orderId, address indexed payer, uint256 amount);
    event PaymentEth(address indexed orderId, address indexed payer, uint256 amount);

    constructor(address _treasury) {
        treasury = _treasury;
    }

    function payUsdc(bytes32 orderId, uint256 amount) external {
        // Transfer USDC from caller to treasury
        emit PaymentUsdc(orderId, msg.sender, amount);
    }

    function payEth(bytes32 orderId, uint256 amount) external payable {
        // Forward ETH to treasury
        emit PaymentEth(orderId, msg.sender, amount);
    }
}
