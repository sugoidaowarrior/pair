// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {PairPool} from "./PairPool.sol";

/// @notice Deploys a pool for a project token and a paired token.
/// @dev The raise calls this at finalize for the USDC pool and the stock pool.
contract PoolFactory {
    event PoolCreated(address indexed projectToken, address indexed pairedToken, address indexed pool);

    address public immutable policyRegistry;

    constructor(address policyRegistry_) {
        policyRegistry = policyRegistry_;
    }

    function createPool(address projectToken, address pairedToken) external returns (address pool) {
        require(projectToken != address(0) && pairedToken != address(0), "token zero");
        require(projectToken != pairedToken, "same token");
        pool = address(new PairPool(projectToken, pairedToken, policyRegistry));
        emit PoolCreated(projectToken, pairedToken, pool);
    }
}
