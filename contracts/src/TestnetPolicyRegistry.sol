// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @notice Testnet policy registry. It allows every account so the pair can exercise the B20 preflight path.
/// @dev This is not a production policy registry. It exists only on Base Sepolia.
contract TestnetPolicyRegistry {
    function isAuthorized(uint64, address) external pure returns (bool) {
        return true;
    }
}
