// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import {B20Scopes, IB20PolicyRegistry, IB20Stock} from "./IB20.sol";

/// @notice Constant product pool for a project token and a paired token.
/// @dev The LP token is this contract. The fee is 0.30% and stays in the reserves.
contract PairPool is ERC20, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant BPS = 10_000;
    uint256 public constant FEE_BPS = 30;

    IERC20 public immutable token0;
    IERC20 public immutable token1;
    IB20PolicyRegistry public immutable policyRegistry;

    uint112 private reserve0;
    uint112 private reserve1;
    uint32 public blockTimestampLast;

    event Mint(address indexed sender, uint256 amount0, uint256 amount1);
    event Burn(address indexed sender, uint256 amount0, uint256 amount1, address indexed to);
    event Swap(address indexed sender, uint256 amountIn, uint256 amountOut, bool zeroForOne, address indexed to);
    event Sync(uint112 reserve0, uint112 reserve1);

    constructor(address tokenA, address tokenB, address policyRegistry_) ERC20("PAIR LP", "PAIR-LP") {
        require(tokenA != address(0) && tokenB != address(0), "token zero");
        require(tokenA != tokenB, "same token");
        (token0, token1) = tokenA < tokenB
            ? (IERC20(tokenA), IERC20(tokenB))
            : (IERC20(tokenB), IERC20(tokenA));
        policyRegistry = IB20PolicyRegistry(policyRegistry_);
    }

    function getReserves() public view returns (uint112, uint112, uint32) {
        return (reserve0, reserve1, blockTimestampLast);
    }

    function getAmountOut(address tokenIn, uint256 amountIn) public view returns (uint256 amountOut) {
        require(tokenIn == address(token0) || tokenIn == address(token1), "bad token");
        (uint112 _reserve0, uint112 _reserve1,) = getReserves();
        bool zeroForOne = tokenIn == address(token0);
        (uint256 reserveIn, uint256 reserveOut) = zeroForOne
            ? (uint256(_reserve0), uint256(_reserve1))
            : (uint256(_reserve1), uint256(_reserve0));
        require(amountIn > 0 && reserveIn > 0 && reserveOut > 0, "bad reserves");
        uint256 amountInWithFee = amountIn * (BPS - FEE_BPS);
        amountOut = (amountInWithFee * reserveOut) / (reserveIn * BPS + amountInWithFee);
    }

    function addLiquidity(
        uint256 amount0Desired,
        uint256 amount1Desired,
        address to
    ) external nonReentrant returns (uint256 liquidity) {
        require(to != address(0), "to zero");
        require(amount0Desired > 0 && amount1Desired > 0, "amount zero");
        _authorizeBoth(msg.sender, B20Scopes.TRANSFER_SENDER_POLICY);
        _authorizeBoth(address(this), B20Scopes.TRANSFER_RECEIVER_POLICY);
        _authorizeBoth(address(this), B20Scopes.TRANSFER_EXECUTOR_POLICY);

        (uint112 _reserve0, uint112 _reserve1,) = getReserves();
        token0.safeTransferFrom(msg.sender, address(this), amount0Desired);
        token1.safeTransferFrom(msg.sender, address(this), amount1Desired);

        uint256 balance0 = token0.balanceOf(address(this));
        uint256 balance1 = token1.balanceOf(address(this));
        uint256 amount0 = balance0 - _reserve0;
        uint256 amount1 = balance1 - _reserve1;

        uint256 total = totalSupply();
        if (total == 0) {
            liquidity = _sqrt(amount0 * amount1);
        } else {
            liquidity = _min((amount0 * total) / _reserve0, (amount1 * total) / _reserve1);
        }
        require(liquidity > 0, "zero liquidity");
        _mint(to, liquidity);
        _update(balance0, balance1);
        emit Mint(msg.sender, amount0, amount1);
    }

    function removeLiquidity(
        uint256 liquidity,
        address to
    ) external nonReentrant returns (uint256 amount0, uint256 amount1) {
        require(to != address(0), "to zero");
        require(liquidity > 0, "liquidity zero");
        _authorizeBoth(address(this), B20Scopes.TRANSFER_SENDER_POLICY);
        _authorizeBoth(to, B20Scopes.TRANSFER_RECEIVER_POLICY);
        _authorizeBoth(address(this), B20Scopes.TRANSFER_EXECUTOR_POLICY);
        uint256 total = totalSupply();
        (uint112 _reserve0, uint112 _reserve1,) = getReserves();
        amount0 = (liquidity * _reserve0) / total;
        amount1 = (liquidity * _reserve1) / total;
        require(amount0 > 0 && amount1 > 0, "zero amounts");

        _burn(msg.sender, liquidity);
        token0.safeTransfer(to, amount0);
        token1.safeTransfer(to, amount1);

        uint256 balance0 = token0.balanceOf(address(this));
        uint256 balance1 = token1.balanceOf(address(this));
        _update(balance0, balance1);
        emit Burn(msg.sender, amount0, amount1, to);
    }

    function swapExactIn(
        address tokenIn,
        uint256 amountIn,
        uint256 minOut,
        address to
    ) external nonReentrant returns (uint256 amountOut) {
        require(to != address(0), "to zero");
        require(tokenIn == address(token0) || tokenIn == address(token1), "bad token");
        _authorizeBoth(msg.sender, B20Scopes.TRANSFER_SENDER_POLICY);
        _authorizeBoth(address(this), B20Scopes.TRANSFER_RECEIVER_POLICY);
        _authorizeBoth(to, B20Scopes.TRANSFER_RECEIVER_POLICY);
        _authorizeBoth(address(this), B20Scopes.TRANSFER_EXECUTOR_POLICY);
        bool zeroForOne = tokenIn == address(token0);
        (uint112 _reserve0, uint112 _reserve1,) = getReserves();
        (uint256 reserveIn, uint256 reserveOut) = zeroForOne
            ? (uint256(_reserve0), uint256(_reserve1))
            : (uint256(_reserve1), uint256(_reserve0));
        require(amountIn > 0 && reserveIn > 0 && reserveOut > 0, "bad reserves");

        uint256 amountInWithFee = amountIn * (BPS - FEE_BPS);
        amountOut = (amountInWithFee * reserveOut) / (reserveIn * BPS + amountInWithFee);
        require(amountOut >= minOut && amountOut < reserveOut, "slippage");

        IERC20(tokenIn).safeTransferFrom(msg.sender, address(this), amountIn);
        if (zeroForOne) {
            token1.safeTransfer(to, amountOut);
        } else {
            token0.safeTransfer(to, amountOut);
        }

        uint256 balance0 = token0.balanceOf(address(this));
        uint256 balance1 = token1.balanceOf(address(this));
        _update(balance0, balance1);
        emit Swap(msg.sender, amountIn, amountOut, zeroForOne, to);
    }

    function _update(uint256 balance0, uint256 balance1) private {
        require(balance0 <= type(uint112).max && balance1 <= type(uint112).max, "overflow");
        reserve0 = uint112(balance0);
        reserve1 = uint112(balance1);
        blockTimestampLast = uint32(block.timestamp);
        emit Sync(reserve0, reserve1);
    }

    function _authorizeBoth(address account, bytes32 scope) private view {
        _authorize(address(token0), account, scope);
        _authorize(address(token1), account, scope);
    }

    function _authorize(address token, address account, bytes32 scope) private view {
        if (address(policyRegistry) == address(0)) return;
        (bool ok, bytes memory data) = token.staticcall(
            abi.encodeWithSelector(IB20Stock.policyId.selector, scope)
        );
        if (!ok || data.length < 32) return;
        uint64 policyId = abi.decode(data, (uint64));
        require(policyRegistry.isAuthorized(policyId, account), "policy");
    }

    function _min(uint256 a, uint256 b) private pure returns (uint256) {
        return a < b ? a : b;
    }

    function _sqrt(uint256 y) private pure returns (uint256 z) {
        if (y > 3) {
            z = y;
            uint256 x = y / 2 + 1;
            while (x < z) {
                z = x;
                x = (y / x + x) / 2;
            }
        } else if (y != 0) {
            z = 1;
        }
    }
}
