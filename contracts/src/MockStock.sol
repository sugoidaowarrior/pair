// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

import {B20Scopes} from "./IB20.sol";

/// @notice Testnet stock token. The real B20 stock is on Base mainnet only.
/// @dev The factory owns this contract and mints the liquidity for each raise.
/// The policy ids make the local B20 preflight exercise the registry path on testnet.
contract MockStock is ERC20, Ownable {
    mapping(bytes32 => uint64) public policyId;

    constructor() ERC20("NVDAc Test Stock", "NVDAc") Ownable(msg.sender) {
        policyId[B20Scopes.TRANSFER_SENDER_POLICY] = 1;
        policyId[B20Scopes.TRANSFER_RECEIVER_POLICY] = 1;
        policyId[B20Scopes.TRANSFER_EXECUTOR_POLICY] = 1;
        policyId[B20Scopes.MINT_RECEIVER_POLICY] = 1;
    }

    function mint(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "to zero");
        _mint(to, amount);
    }
}
