// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Clones} from "@openzeppelin/contracts/proxy/Clones.sol";

import {MockStock} from "./MockStock.sol";
import {ProjectRaise} from "./ProjectRaise.sol";
import {ProjectToken} from "./ProjectToken.sol";

/// @notice Creates a project token, a raise clone, and the test stock liquidity.
/// @dev The founder is msg.sender. The treasury receives the 5% share and the pool LP.
contract PairFactory {
    using Clones for address;

    uint256 public constant TOTAL_SUPPLY = 1_000_000 ether;

    address public immutable implementation;
    address public immutable poolFactory;
    address public immutable treasury;
    MockStock public immutable stockToken;

    address[] public raises;
    address[] public projectTokens;
    mapping(address => address) public raiseForToken;

    event RaiseCreated(
        address indexed raise,
        address indexed projectToken,
        address indexed stockToken,
        address founder,
        string name,
        string symbol
    );

    constructor(address implementation_, address poolFactory_, address treasury_) {
        require(implementation_ != address(0), "implementation zero");
        require(poolFactory_ != address(0), "pool factory zero");
        require(treasury_ != address(0), "treasury zero");
        implementation = implementation_;
        poolFactory = poolFactory_;
        treasury = treasury_;
        stockToken = new MockStock();
    }

    function createRaise(
        string calldata name_,
        string calldata symbol_,
        uint256 softCap,
        uint256 hardCap,
        uint256 deadline,
        uint256 stockLiquidity,
        uint256 votePeriod,
        uint16 quorumBps
    ) external returns (address raise, address projectToken) {
        require(bytes(name_).length > 0, "name");
        require(bytes(symbol_).length > 0, "symbol");

        ProjectToken token = new ProjectToken(name_, symbol_, TOTAL_SUPPLY, address(this));
        raise = implementation.clone();
        ProjectRaise(raise).initialize(
            msg.sender,
            treasury,
            address(token),
            address(stockToken),
            softCap,
            hardCap,
            deadline,
            stockLiquidity,
            votePeriod,
            quorumBps,
            poolFactory
        );
        token.transfer(raise, TOTAL_SUPPLY);
        stockToken.mint(raise, stockLiquidity);

        raises.push(raise);
        projectTokens.push(address(token));
        raiseForToken[address(token)] = raise;

        emit RaiseCreated(raise, address(token), address(stockToken), msg.sender, name_, symbol_);
        return (raise, address(token));
    }

    function raiseCount() external view returns (uint256) {
        return raises.length;
    }
}
