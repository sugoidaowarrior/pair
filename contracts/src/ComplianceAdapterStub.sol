// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @notice Testnet compliance boundary for stock paired v2 raises.
/// @dev The test stock is a mock. A production ERC-3643 adapter must replace this stub before any stock paired mainnet raise.
interface IPairComplianceAdapter {
    function mode() external view returns (string memory);

    function jurisdiction() external view returns (string memory);

    function isEligible(address investor, uint256 amount) external view returns (bool);
}

/// @notice Deliberately permissive testnet stub. It proves wiring, not compliance.
contract ComplianceAdapterStub is IPairComplianceAdapter {
    function mode() external pure returns (string memory) {
        return "STOCK_PAIRED_TESTNET";
    }

    function jurisdiction() external pure returns (string memory) {
        return "TESTNET_ONLY";
    }

    function isEligible(address investor, uint256 amount) external pure returns (bool) {
        return investor != address(0) && amount > 0;
    }
}
