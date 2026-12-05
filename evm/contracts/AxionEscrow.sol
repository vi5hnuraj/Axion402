// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

/// @title AxionEscrow
/// @notice Holds an agent's USDC for one card order until the card is issued.
/// The server signs a quote (order, payer, amount, expiry). The agent pays exactly
/// that quote, once. The operator then settles to the treasury, or refunds the payer.
/// If the operator disappears, the payer can take the money back after a delay.
contract AxionEscrow is EIP712 {
    using SafeERC20 for IERC20;

    enum State {
        None,
        Paid,
        Settled,
        Refunded
    }

    struct Order {
        address payer;
        uint96 amount;
        uint40 paidAt;
        State state;
    }

    bytes32 public constant QUOTE_TYPEHASH =
        keccak256("Quote(bytes32 orderId,address payer,uint256 amount,uint256 expiry)");
    uint256 public constant PAYER_REFUND_DELAY = 30 minutes;

    IERC20 public immutable usdc;
    address public immutable operator;
    address public immutable treasury;

    mapping(bytes32 orderId => Order) public orders;

    event Paid(bytes32 indexed orderId, address indexed payer, uint256 amount);
    event Settled(bytes32 indexed orderId, uint256 amount);
    event Refunded(bytes32 indexed orderId, address indexed payer, uint256 amount, bool byPayer);

    error ZeroAddress();
    error ZeroAmount();
    error AmountTooLarge();
    error QuoteExpired();
    error BadSignature();
    error OrderExists();
    error NotPaid();
    error NotOperator();
    error NotAllowed();
    error TooEarly();

    constructor(IERC20 usdc_, address operator_, address treasury_) EIP712("AxionEscrow", "1") {
        if (address(usdc_) == address(0) || operator_ == address(0) || treasury_ == address(0)) {
            revert ZeroAddress();
        }
        usdc = usdc_;
        operator = operator_;
        treasury = treasury_;
    }

    /// @notice Pay an operator-signed quote. The caller must be the quoted payer.
    function pay(bytes32 orderId, uint256 amount, uint256 expiry, bytes calldata signature) external {
        if (block.timestamp > expiry) revert QuoteExpired();
        if (amount == 0) revert ZeroAmount();
        if (amount > type(uint96).max) revert AmountTooLarge();
        if (orders[orderId].state != State.None) revert OrderExists();

        bytes32 digest = quoteDigest(orderId, msg.sender, amount, expiry);
        (address signer, ECDSA.RecoverError err,) = ECDSA.tryRecover(digest, signature);
        if (err != ECDSA.RecoverError.NoError || signer != operator) revert BadSignature();

        orders[orderId] = Order({
            payer: msg.sender,
            amount: uint96(amount),
            paidAt: uint40(block.timestamp),
            state: State.Paid
        });
        usdc.safeTransferFrom(msg.sender, address(this), amount);
        emit Paid(orderId, msg.sender, amount);
    }

    /// @notice Release a paid order to the treasury once its card exists.
    function settle(bytes32 orderId) external {
        if (msg.sender != operator) revert NotOperator();
        Order storage o = orders[orderId];
        if (o.state != State.Paid) revert NotPaid();
        o.state = State.Settled;
        usdc.safeTransfer(treasury, o.amount);
        emit Settled(orderId, o.amount);
    }

    /// @notice Return a paid order to its payer. The operator may refund at any time;
    /// the payer may refund after PAYER_REFUND_DELAY if the order is still unsettled.
    function refund(bytes32 orderId) external {
        Order storage o = orders[orderId];
        if (o.state != State.Paid) revert NotPaid();
        bool byPayer = msg.sender != operator;
        if (byPayer) {
            if (msg.sender != o.payer) revert NotAllowed();
            if (block.timestamp < uint256(o.paidAt) + PAYER_REFUND_DELAY) revert TooEarly();
        }
        o.state = State.Refunded;
        usdc.safeTransfer(o.payer, o.amount);
        emit Refunded(orderId, o.payer, o.amount, byPayer);
    }

    /// @notice EIP-712 digest of a quote, for off-chain checks.
    function quoteDigest(bytes32 orderId, address payer, uint256 amount, uint256 expiry)
        public
        view
        returns (bytes32)
    {
        return _hashTypedDataV4(keccak256(abi.encode(QUOTE_TYPEHASH, orderId, payer, amount, expiry)));
    }
}
