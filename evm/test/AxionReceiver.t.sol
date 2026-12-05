// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {forge, test} from "forge-std";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {AxionReceiver} from "../src/AxionReceiver.sol";

contract TestAxionReceiver is test {
    address public usdc;
    address public receiver;
    address public admin;

    function setUp() public {
        admin = address(new MockUSDC(address(0)));
        receiver = address(new AxionReceiver(address(0)));
        usdc = address(MockUSDC(admin));
    }
}
