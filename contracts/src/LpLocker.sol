// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @notice Holds the pair LP tokens for a beneficiary until the lock expires.
/// @dev This is a one way lock. There is no owner and no early release path.
contract LpLocker {
    using SafeERC20 for IERC20;

    IERC20 public immutable token;
    address public immutable beneficiary;
    uint256 public immutable unlockAt;

    uint256 public released;

    event Released(address indexed beneficiary, uint256 amount);

    constructor(address token_, address beneficiary_, uint256 unlockAt_) {
        require(token_ != address(0), "token zero");
        require(beneficiary_ != address(0), "beneficiary zero");
        require(unlockAt_ > block.timestamp, "unlock past");
        token = IERC20(token_);
        beneficiary = beneficiary_;
        unlockAt = unlockAt_;
    }

    function release() external {
        require(msg.sender == beneficiary, "beneficiary only");
        require(block.timestamp >= unlockAt, "locked");
        uint256 amount = token.balanceOf(address(this));
        require(amount > 0, "nothing");
        released += amount;
        token.safeTransfer(beneficiary, amount);
        emit Released(beneficiary, amount);
    }
}
