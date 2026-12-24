// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Clones} from "@openzeppelin/contracts/proxy/Clones.sol";

import {MockStock} from "./MockStock.sol";
import {ProjectRaise} from "./ProjectRaise.sol";
import {ProjectToken} from "./ProjectToken.sol";

/// @notice Creates a fixed supply project token and a PAIR v2 raise clone.
/// @dev Each v2 raise seeds a USDC pool and a test stock pool from its liquidity allocation.
contract PairFactory {
    using Clones for address;

    uint256 public constant TOTAL_SUPPLY = 1_000_000 ether;
    uint256 public constant STOCK_LIQUIDITY = 50_000 ether;

    address public immutable implementation;
    address public immutable poolFactory;
    address public immutable treasury;
    address public immutable usdc;
    address public immutable yieldVault;
    address public immutable complianceAdapter;
    MockStock public immutable stockToken;

    address[] public raises;
    address[] public projectTokens;
    mapping(address => address) public raiseForToken;

    event RaiseCreated(
        address indexed raise,
        address indexed projectToken,
        address indexed usdc,
        address founder,
        string name,
        string symbol
    );

    constructor(
        address implementation_,
        address poolFactory_,
        address treasury_,
        address usdc_,
        address yieldVault_,
        address complianceAdapter_
    ) {
        require(implementation_ != address(0), "implementation zero");
        require(poolFactory_ != address(0), "pool factory zero");
        require(treasury_ != address(0), "treasury zero");
        require(usdc_ != address(0), "usdc zero");
        require(complianceAdapter_ != address(0), "compliance zero");
        implementation = implementation_;
        poolFactory = poolFactory_;
        treasury = treasury_;
        usdc = usdc_;
        yieldVault = yieldVault_;
        complianceAdapter = complianceAdapter_;
        stockToken = new MockStock();
    }

    function createRaise(
        string calldata name_,
        string calldata symbol_,
        uint256 softCap,
        uint256 hardCap,
        uint256 deadline,
        uint256 votePeriod,
        uint16 quorumBps,
        uint256 milestoneInterval,
        bytes32 ipFallbackHash
    ) external returns (address raise, address projectToken) {
        require(bytes(name_).length > 0, "name");
        require(bytes(symbol_).length > 0, "symbol");

        ProjectToken token = new ProjectToken(name_, symbol_, TOTAL_SUPPLY, address(this));
        raise = implementation.clone();
        ProjectRaise(raise).initialize(
            msg.sender,
            treasury,
            address(token),
            usdc,
            address(stockToken),
            yieldVault,
            softCap,
            hardCap,
            deadline,
            STOCK_LIQUIDITY,
            votePeriod,
            quorumBps,
            milestoneInterval,
            ipFallbackHash,
            poolFactory
        );
        token.transfer(raise, TOTAL_SUPPLY);
        stockToken.mint(raise, STOCK_LIQUIDITY);
        token.setRaiseContract(raise);

        raises.push(raise);
        projectTokens.push(address(token));
        raiseForToken[address(token)] = raise;

        emit RaiseCreated(raise, address(token), usdc, msg.sender, name_, symbol_);
        return (raise, address(token));
    }

    function raiseCount() external view returns (uint256) {
        return raises.length;
    }
}
