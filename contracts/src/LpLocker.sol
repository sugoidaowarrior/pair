// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @notice Holds pair LP tokens for a beneficiary with a cliff and linear release.
/// @dev There is no owner and no early release path. The beneficiary can only take what has vested.
contract LpLocker {
    using SafeERC20 for IERC20;

    IERC20 public immutable token;
    address public immutable beneficiary;
    uint256 public immutable total;
    uint256 public immutable cliffEnd;
    uint256 public immutable vestEnd;

    uint256 public released;

    event Released(address indexed beneficiary, uint256 amount);

    constructor(
        address token_,
        address beneficiary_,
        uint256 total_,
        uint256 cliffEnd_,
        uint256 vestEnd_
    ) {
        require(token_ != address(0), "token zero");
        require(beneficiary_ != address(0), "beneficiary zero");
        require(total_ > 0, "total zero");
        require(cliffEnd_ > block.timestamp, "cliff past");
        require(vestEnd_ > cliffEnd_, "vest before cliff");
        token = IERC20(token_);
        beneficiary = beneficiary_;
        total = total_;
        cliffEnd = cliffEnd_;
        vestEnd = vestEnd_;
    }

    function releasable() public view returns (uint256) {
        if (block.timestamp < cliffEnd) return 0;
        if (block.timestamp >= vestEnd) return total - released;
        uint256 vested = (total * (block.timestamp - cliffEnd)) / (vestEnd - cliffEnd);
        return vested > released ? vested - released : 0;
    }

    function release() external {
        require(msg.sender == beneficiary, "beneficiary only");
        uint256 amount = releasable();
        require(amount > 0, block.timestamp < cliffEnd ? "locked" : "nothing");
        released += amount;
        token.safeTransfer(beneficiary, amount);
        emit Released(beneficiary, amount);
    }
}
