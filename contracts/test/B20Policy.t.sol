// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

import {B20Scopes} from "../src/IB20.sol";
import {PairPool} from "../src/PairPool.sol";
import {ProjectToken} from "../src/ProjectToken.sol";

contract MockB20PolicyRegistry {
    mapping(uint64 => mapping(address => bool)) public allowed;

    function setAuthorized(uint64 policyId, address account, bool ok) external {
        allowed[policyId][account] = ok;
    }

    function isAuthorized(uint64 policyId, address account) external view returns (bool) {
        return allowed[policyId][account];
    }
}

contract MockB20Stock is ERC20 {
    uint64 public constant SENDER_POLICY_ID = 1;
    uint64 public constant RECEIVER_POLICY_ID = 2;
    uint64 public constant EXECUTOR_POLICY_ID = 3;
    mapping(bytes32 => uint64) public policyId;

    constructor() ERC20("B20 Test Stock", "B20S") {
        policyId[B20Scopes.TRANSFER_SENDER_POLICY] = SENDER_POLICY_ID;
        policyId[B20Scopes.TRANSFER_RECEIVER_POLICY] = RECEIVER_POLICY_ID;
        policyId[B20Scopes.TRANSFER_EXECUTOR_POLICY] = EXECUTOR_POLICY_ID;
        policyId[B20Scopes.MINT_RECEIVER_POLICY] = 4;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

contract B20PolicyTest is Test {
    address internal alice;
    address internal bob;
    MockB20PolicyRegistry internal registry;
    MockB20Stock internal stock;
    ProjectToken internal project;
    PairPool internal pool;

    function setUp() public {
        alice = makeAddr("alice");
        bob = makeAddr("bob");
        registry = new MockB20PolicyRegistry();
        stock = new MockB20Stock();
        project = new ProjectToken("Project", "PRJ", 1_000_000 ether, alice);
        pool = new PairPool(address(project), address(stock), address(registry));

        registry.setAuthorized(stock.SENDER_POLICY_ID(), alice, true);
        registry.setAuthorized(stock.SENDER_POLICY_ID(), address(pool), true);
        registry.setAuthorized(stock.RECEIVER_POLICY_ID(), address(pool), true);
        registry.setAuthorized(stock.EXECUTOR_POLICY_ID(), address(pool), true);
        registry.setAuthorized(stock.RECEIVER_POLICY_ID(), alice, true);
        stock.mint(alice, 1_000 ether);

        vm.startPrank(alice);
        project.approve(address(pool), type(uint256).max);
        stock.approve(address(pool), type(uint256).max);
        vm.stopPrank();
    }

    function testAuthorizedPoolCanAddLiquidity() public {
        vm.prank(alice);
        uint256 liquidity = pool.addLiquidity(100 ether, 100 ether, alice);
        assertGt(liquidity, 0);
        assertEq(pool.balanceOf(alice), liquidity);
        assertEq(stock.balanceOf(address(pool)), 100 ether);
    }

    function testPolicyBlocksThePoolAsExecutor() public {
        vm.prank(alice);
        pool.addLiquidity(100 ether, 100 ether, alice);

        registry.setAuthorized(stock.EXECUTOR_POLICY_ID(), address(pool), false);
        vm.prank(alice);
        vm.expectRevert("policy");
        pool.removeLiquidity(1 ether, alice);
    }

    function testPolicyBlocksThePoolAsReceiver() public {
        registry.setAuthorized(stock.RECEIVER_POLICY_ID(), address(pool), false);
        vm.prank(alice);
        vm.expectRevert("policy");
        pool.addLiquidity(100 ether, 100 ether, alice);
    }

    function testPolicyBlocksAnUnauthorizedReceiver() public {
        vm.prank(alice);
        pool.addLiquidity(100 ether, 100 ether, alice);

        registry.setAuthorized(stock.RECEIVER_POLICY_ID(), bob, false);
        vm.prank(alice);
        vm.expectRevert("policy");
        pool.swapExactIn(address(project), 1 ether, 0, bob);
    }
}
