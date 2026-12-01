// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract ProjectToken is ERC20 {
    constructor(
        string memory name_,
        string memory symbol_,
        uint256 totalSupply_,
        address recipient
    ) ERC20(name_, symbol_) {
        require(recipient != address(0), "recipient zero");
        require(totalSupply_ > 0, "supply zero");
        _mint(recipient, totalSupply_);
    }
}
