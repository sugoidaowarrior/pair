// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @notice Minimal B20 policy surface used by the pair.
/// @dev The Base policy registry is external to the token. The token exposes the policy id per scope.
interface IB20Stock {
    function policyId(bytes32 policyScope) external view returns (uint64);
}

interface IB20PolicyRegistry {
    function isAuthorized(uint64 policyId, address account) external view returns (bool);
}

library B20Scopes {
    bytes32 internal constant TRANSFER_SENDER_POLICY =
        0xb81736c875ab819dd97f59f2a6542cfb731ad52b4ae15a6f24df2fb02b0327f5;
    bytes32 internal constant TRANSFER_RECEIVER_POLICY =
        0x8a4b3fa2d8b921852bc0089c6ef0958aa6961897be36fd731330fe2cd23f8363;
    bytes32 internal constant TRANSFER_EXECUTOR_POLICY =
        0x10be5173aff2a44e748bd9acd8b19fe34689581398a9db7ba2fb671e786ff7d8;
    bytes32 internal constant MINT_RECEIVER_POLICY =
        0xa0d5ae037e66a09119acf080a1d807abb9b6d03b6b9130eb19f7c1e6bdb8ffc8;
}
