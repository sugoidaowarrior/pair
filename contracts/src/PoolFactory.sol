// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {PairPool} from "./PairPool.sol";

/// @notice Deploys a pool for a project token and the stock token.
/// @dev The raise calls this at finalize so the pool bytecode lives outside the raise.
contract PoolFactory {
    event PoolCreated(address indexed projectToken, address indexed stockToken, address indexed pool);

    address public immutable policyRegistry;

    constructor(address policyRegistry_) {
        policyRegistry = policyRegistry_;
    }

    function createPool(address projectToken, address stockToken) external returns (address pool) {
        require(projectToken != address(0) && stockToken != address(0), "token zero");
        require(projectToken != stockToken, "same token");
        pool = address(new PairPool(projectToken, stockToken, policyRegistry));
        emit PoolCreated(projectToken, stockToken, pool);
    }
}
