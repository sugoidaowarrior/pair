// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @notice V2 compliance boundary for regulated stock paired raises.
/// @dev V1 raises pair the project token with USDC and never call this adapter.
/// A production ERC-3643 adapter must replace this stub before any stock paired mainnet raise.
interface IPairComplianceAdapter {
    function mode() external view returns (string memory);

    function jurisdiction() external view returns (string memory);

    function isEligible(address investor, uint256 amount) external view returns (bool);
}

/// @notice Deliberately permissive testnet stub. It proves wiring, not compliance.
contract ComplianceAdapterStub is IPairComplianceAdapter {
    function mode() external pure returns (string memory) {
        return "USDC_ONLY_V1";
    }

    function jurisdiction() external pure returns (string memory) {
        return "TESTNET_ONLY";
    }

    function isEligible(address investor, uint256 amount) external pure returns (bool) {
        return investor != address(0) && amount > 0;
    }
}
