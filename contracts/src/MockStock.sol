// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @notice Testnet stock token. The real B20 stock is on Base mainnet only.
/// @dev The factory owns this contract and mints the liquidity for each raise.
contract MockStock is ERC20, Ownable {
    constructor() ERC20("NVDAc Test Stock", "NVDAc") Ownable(msg.sender) {}

    function mint(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "to zero");
        _mint(to, amount);
    }
}
