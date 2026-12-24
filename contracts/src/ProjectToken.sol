// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

interface ITokenTransferObserver {
    function onTokenTransfer(address from, address to, uint256 amount) external;
}

/// @notice Fixed supply project token. It has no owner, no mint, and a single raise controlled burn path.
/// @dev Transfers call the raise observer so voting balance checkpoints follow the tokens.
contract ProjectToken is ERC20 {
    address public immutable factory;
    address public raiseContract;

    constructor(
        string memory name_,
        string memory symbol_,
        uint256 totalSupply_,
        address recipient
    ) ERC20(name_, symbol_) {
        require(recipient != address(0), "recipient zero");
        require(totalSupply_ > 0, "supply zero");
        factory = msg.sender;
        _mint(recipient, totalSupply_);
    }

    /// @notice One time wiring of the raise observer and burn controller.
    function setRaiseContract(address raise_) external {
        require(msg.sender == factory, "factory only");
        require(raise_ != address(0), "raise zero");
        require(raiseContract == address(0), "raise set");
        raiseContract = raise_;
    }

    /// @notice The raise burns investor tokens during a ragequit. No other caller can burn.
    function burnFrom(address account, uint256 amount) external {
        require(msg.sender == raiseContract, "raise only");
        _burn(account, amount);
    }

    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);
        if (raiseContract != address(0) && from != address(0) && to != address(0)) {
            ITokenTransferObserver(raiseContract).onTokenTransfer(from, to, value);
        }
    }
}
