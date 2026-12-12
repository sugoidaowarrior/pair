// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Test, console2} from "forge-std/Test.sol";

import {MockStock} from "../src/MockStock.sol";
import {LpLocker} from "../src/LpLocker.sol";
import {PairFactory} from "../src/PairFactory.sol";
import {PairPool} from "../src/PairPool.sol";
import {PoolFactory} from "../src/PoolFactory.sol";
import {ProjectRaise} from "../src/ProjectRaise.sol";
import {ProjectToken} from "../src/ProjectToken.sol";

contract PairTest is Test {
    PairFactory internal factory;
    ProjectRaise internal implementation;
    PoolFactory internal poolFactory;
    MockStock internal stock;
    ProjectRaise internal raise;
    ProjectToken internal token;

    address internal treasury;
    address internal founder;
    address internal alice;
    address internal bob;
    address internal carol;
    uint256 internal deadline;

    function setUp() public {
        treasury = makeAddr("treasury");
        founder = makeAddr("founder");
        alice = makeAddr("alice");
        bob = makeAddr("bob");
        carol = makeAddr("carol");

        poolFactory = new PoolFactory(address(0));
        implementation = new ProjectRaise();
        factory = new PairFactory(address(implementation), address(poolFactory), treasury);
        stock = factory.stockToken();

        deadline = block.timestamp + 7 days;
        vm.prank(founder);
        (address raiseAddress, address tokenAddress) = factory.createRaise(
            "NearHr",
            "NHR",
            1 ether,
            2 ether,
            deadline,
            1000 ether,
            1 days,
            3000
        );
        raise = ProjectRaise(raiseAddress);
        token = ProjectToken(tokenAddress);

        vm.deal(alice, 10 ether);
        vm.deal(bob, 10 ether);
        vm.deal(carol, 10 ether);
    }

    function _fund() internal {
        vm.prank(alice);
        raise.commit{value: 1 ether}();
        vm.prank(bob);
        raise.commit{value: 0.5 ether}();
    }

    function _finalize() internal {
        vm.warp(deadline + 1);
        raise.finalize();
    }

    function testFactoryWiring() public view {
        assertEq(factory.raiseCount(), 1);
        assertEq(factory.raises(0), address(raise));
        assertEq(factory.raiseForToken(address(token)), address(raise));
        assertEq(address(factory.stockToken()), address(stock));
        assertEq(stock.owner(), address(factory));
        assertEq(raise.founder(), founder);
        assertEq(raise.treasury(), treasury);
        assertEq(address(raise.projectToken()), address(token));
        assertEq(address(raise.stockToken()), address(stock));
        assertEq(token.totalSupply(), 1_000_000 ether);
        assertEq(token.balanceOf(address(raise)), 1_000_000 ether);
        assertEq(stock.balanceOf(address(raise)), 1000 ether);
    }

    function testRaiseLifecycle() public {
        _fund();
        assertEq(raise.totalRaised(), 1.5 ether);
        assertEq(raise.contributions(alice), 1 ether);
        assertEq(raise.contributions(bob), 0.5 ether);

        _finalize();
        assertEq(uint256(raise.state()), uint256(ProjectRaise.State.Success));
        assertEq(raise.founderClaimable(), 0.15 ether);
        assertEq(raise.projectTreasury(), 1.05 ether);
        assertEq(raise.founderTokensUnlocked(), 0);
        assertTrue(raise.pool() != address(0));

        PairPool pairPool = PairPool(raise.pool());
        assertEq(token.balanceOf(treasury), 50_000 ether);
        assertEq(token.balanceOf(address(pairPool)), 150_000 ether);
        assertEq(token.balanceOf(address(raise)), 800_000 ether);
        assertEq(token.balanceOf(founder), 0);
        assertEq(stock.balanceOf(address(pairPool)), 1000 ether);
        assertEq(pairPool.balanceOf(treasury), 0);
        LpLocker locker = LpLocker(address(raise.lpLocker()));
        assertGt(pairPool.balanceOf(address(locker)), 0);
        assertEq(locker.beneficiary(), treasury);

        // Investor claims
        vm.prank(alice);
        raise.claimTokens();
        vm.prank(bob);
        raise.claimTokens();
        assertApproxEqAbs(token.balanceOf(alice), 333_333.333333333333333333 ether, 1e6);
        assertApproxEqAbs(token.balanceOf(bob), 166_666.666666666666666666 ether, 1e6);
        assertApproxEqAbs(token.balanceOf(address(raise)), 300_000 ether, 10);

        // Close tranche
        vm.prank(founder);
        raise.withdrawFounder();
        assertEq(founder.balance, 0.15 ether);

        // Milestone 1
        vm.prank(founder);
        raise.openMilestoneVote(address(0), 0, "");
        vm.prank(alice);
        raise.vote(true);
        vm.prank(bob);
        raise.vote(true);
        vm.warp(block.timestamp + 1 days + 1);
        raise.finalizeMilestone();
        assertTrue(raise.milestonePassed(1));
        assertEq(raise.nextMilestone(), 2);
        assertEq(raise.founderClaimable(), 0.15 ether);
        assertEq(token.balanceOf(founder), 0);
        assertEq(raise.founderTokensUnlocked(), 0);
        vm.prank(founder);
        raise.withdrawFounder();
        assertEq(founder.balance, 0.3 ether);

        // Milestone 2
        vm.prank(founder);
        raise.openMilestoneVote(address(0), 0, "");
        vm.prank(alice);
        raise.vote(true);
        vm.prank(bob);
        raise.vote(true);
        vm.warp(block.timestamp + 1 days + 1);
        raise.finalizeMilestone();
        assertEq(raise.nextMilestone(), 3);
        assertEq(raise.founderClaimable(), 0.15 ether);
        assertEq(token.balanceOf(founder), 0);
        vm.prank(founder);
        raise.withdrawFounder();
        assertEq(founder.balance, 0.45 ether);

        // Milestone 3
        vm.prank(founder);
        raise.openMilestoneVote(address(0), 0, "");
        vm.prank(alice);
        raise.vote(true);
        vm.prank(bob);
        raise.vote(true);
        vm.warp(block.timestamp + 1 days + 1);
        raise.finalizeMilestone();
        assertEq(raise.nextMilestone(), 4);
        assertEq(raise.founderClaimable(), 0);
        assertEq(token.balanceOf(founder), 0);
        assertEq(raise.founderTokensUnlocked(), 0);
        assertEq(raise.projectTreasury(), 1.05 ether);
        assertEq(founder.balance, 0.45 ether);
        assertEq(address(raise).balance, 1.05 ether);
    }

    function testFounderTokenCliffAndVest() public {
        _fund();
        _finalize();
        uint256 cliffEnd = raise.founderTokenCliffEnd();
        uint256 vestEnd = raise.founderTokenVestEnd();

        vm.warp(cliffEnd - 1);
        assertEq(raise.founderTokensUnlocked(), 0);
        vm.prank(founder);
        vm.expectRevert("locked");
        raise.claimFounderTokens();

        vm.warp(cliffEnd);
        assertEq(raise.founderTokensUnlocked(), 0);

        uint256 halfWay = cliffEnd + (vestEnd - cliffEnd) / 2;
        vm.warp(halfWay);
        assertApproxEqAbs(raise.founderTokensUnlocked(), 150_000 ether, 1e6);
        vm.prank(founder);
        raise.claimFounderTokens();
        assertApproxEqAbs(token.balanceOf(founder), 150_000 ether, 1e6);

        vm.warp(vestEnd);
        vm.prank(founder);
        raise.claimFounderTokens();
        assertEq(token.balanceOf(founder), 300_000 ether);
        assertEq(raise.founderTokensUnlocked(), 0);
    }

    function testProjectTreasuryBudget() public {
        _fund();
        _finalize();
        address vendor = makeAddr("vendor");
        assertEq(raise.projectTreasury(), 1.05 ether);
        assertEq(raise.founderClaimable(), 0.15 ether);
        vm.prank(founder);
        raise.withdrawFounder();

        vm.prank(founder);
        raise.openMilestoneVote(vendor, 0.3 ether, "security audit");
        assertEq(raise.budgetRecipient(), vendor);
        assertEq(raise.budgetAmount(), 0.3 ether);
        assertEq(raise.budgetMemo(), "security audit");

        vm.prank(alice);
        raise.vote(true);
        vm.prank(bob);
        raise.vote(true);
        vm.warp(block.timestamp + 1 days + 1);
        raise.finalizeMilestone();

        assertEq(vendor.balance, 0.3 ether);
        assertEq(raise.projectTreasury(), 0.75 ether);
        assertEq(raise.founderClaimable(), 0.15 ether);
        assertEq(raise.nextMilestone(), 2);
        assertEq(raise.budgetAmount(), 0);
    }

    function testBudgetCannotConsumeFounderReserve() public {
        _fund();
        _finalize();
        address vendor = makeAddr("vendor");
        vm.prank(founder);
        vm.expectRevert("budget");
        raise.openMilestoneVote(vendor, 1.2 ether, "too much");
    }

    function testBudgetCannotPayFounder() public {
        _fund();
        _finalize();
        vm.prank(founder);
        vm.expectRevert("founder recipient");
        raise.openMilestoneVote(founder, 0.3 ether, "salary");
    }

    function testFounderCannotVote() public {
        _fund();
        _finalize();
        vm.prank(founder);
        raise.openMilestoneVote(address(0), 0, "");
        vm.prank(founder);
        vm.expectRevert("founder cannot vote");
        raise.vote(true);
    }

    function testLpCliffAndLinearRelease() public {
        _fund();
        _finalize();
        PairPool pairPool = PairPool(raise.pool());
        LpLocker locker = LpLocker(address(raise.lpLocker()));
        uint256 total = pairPool.balanceOf(address(locker));
        assertGt(total, 0);
        assertEq(locker.total(), total);
        assertEq(pairPool.balanceOf(treasury), 0);

        vm.warp(locker.cliffEnd() - 1);
        vm.prank(treasury);
        vm.expectRevert("locked");
        locker.release();

        vm.warp(locker.cliffEnd());
        assertEq(locker.releasable(), 0);

        vm.warp(locker.cliffEnd() + (locker.vestEnd() - locker.cliffEnd()) / 2);
        uint256 half = locker.releasable();
        assertApproxEqAbs(half, total / 2, 2);
        vm.prank(treasury);
        locker.release();
        assertEq(pairPool.balanceOf(treasury), half);

        vm.warp(locker.vestEnd());
        vm.prank(treasury);
        locker.release();
        assertEq(pairPool.balanceOf(treasury), total);
        assertEq(pairPool.balanceOf(address(locker)), 0);
    }

    function testPoolSwap() public {
        _fund();
        _finalize();
        PairPool pairPool = PairPool(raise.pool());
        vm.prank(alice);
        raise.claimTokens();

        uint256 amountIn = 1000 ether;
        vm.prank(alice);
        token.approve(address(pairPool), amountIn);
        uint256 quoted = pairPool.getAmountOut(address(token), amountIn);
        uint256 balanceBefore = stock.balanceOf(alice);
        vm.prank(alice);
        uint256 out = pairPool.swapExactIn(address(token), amountIn, quoted, alice);
        assertEq(out, quoted);
        assertEq(stock.balanceOf(alice) - balanceBefore, quoted);
    }

    function testRefundWhenRaiseFails() public {
        vm.prank(founder);
        (address failedAddress,) = factory.createRaise(
            "Failed",
            "FAIL",
            1 ether,
            2 ether,
            block.timestamp + 7 days,
            1000 ether,
            1 days,
            3000
        );
        ProjectRaise failed = ProjectRaise(failedAddress);
        vm.prank(alice);
        failed.commit{value: 0.5 ether}();
        vm.warp(block.timestamp + 7 days + 1);
        failed.finalize();
        assertEq(uint256(failed.state()), uint256(ProjectRaise.State.Failed));

        uint256 before = alice.balance;
        vm.prank(alice);
        failed.refund();
        assertEq(alice.balance - before, 0.5 ether);
        assertEq(address(failed).balance, 0);
    }

    function testQuorumRequired() public {
        _fund();
        _finalize();
        vm.prank(founder);
        raise.openMilestoneVote(address(0), 0, "");
        vm.warp(block.timestamp + 1 days + 1);
        vm.expectRevert("quorum");
        raise.finalizeMilestone();
    }

    function testVoteCanRetryAfterRejection() public {
        _fund();
        _finalize();
        vm.prank(founder);
        raise.openMilestoneVote(address(0), 0, "");
        vm.prank(alice);
        raise.vote(false);
        vm.prank(bob);
        raise.vote(false);
        vm.warp(block.timestamp + 1 days + 1);
        raise.finalizeMilestone();
        assertFalse(raise.milestonePassed(1));
        assertEq(raise.nextMilestone(), 1);
        assertEq(raise.founderTokensUnlocked(), 0);

        vm.prank(founder);
        raise.openMilestoneVote(address(0), 0, "");
        vm.prank(alice);
        raise.vote(true);
        vm.prank(bob);
        raise.vote(true);
        vm.warp(block.timestamp + 1 days + 1);
        raise.finalizeMilestone();
        assertTrue(raise.milestonePassed(1));
        assertEq(raise.nextMilestone(), 2);
        assertEq(token.balanceOf(founder), 0);
        assertEq(raise.founderTokensUnlocked(), 0);
    }

    function testFounderOnlyVoteOpen() public {
        _fund();
        _finalize();
        vm.prank(alice);
        vm.expectRevert("founder only");
        raise.openMilestoneVote(address(0), 0, "");
    }

    function testNonInvestorCannotVote() public {
        _fund();
        _finalize();
        vm.prank(founder);
        raise.openMilestoneVote(address(0), 0, "");
        vm.prank(carol);
        vm.expectRevert("not investor");
        raise.vote(true);
    }

    function testNoDoubleVote() public {
        _fund();
        _finalize();
        vm.prank(founder);
        raise.openMilestoneVote(address(0), 0, "");
        vm.prank(alice);
        raise.vote(true);
        vm.prank(alice);
        vm.expectRevert("voted");
        raise.vote(true);
    }

    function testCommitAfterDeadlineReverts() public {
        vm.warp(deadline + 1);
        vm.prank(alice);
        vm.expectRevert("closed");
        raise.commit{value: 1 ether}();
    }

    function testCommitAboveHardCapReverts() public {
        _fund();
        vm.prank(carol);
        vm.expectRevert("hard cap");
        raise.commit{value: 1 ether}();
    }

    function testFinalizeBeforeCloseReverts() public {
        _fund();
        vm.expectRevert("not closed");
        raise.finalize();
    }

    function testClaimBeforeSuccessReverts() public {
        _fund();
        vm.prank(alice);
        vm.expectRevert("not success");
        raise.claimTokens();
    }

    function testRefundOnSuccessReverts() public {
        _fund();
        _finalize();
        vm.prank(alice);
        vm.expectRevert("not failed");
        raise.refund();
    }

    function testFounderWithdrawOnly() public {
        _fund();
        _finalize();
        vm.prank(alice);
        vm.expectRevert("founder only");
        raise.withdrawFounder();
    }

    function testCreatePastDeadlineReverts() public {
        vm.prank(founder);
        vm.expectRevert("deadline");
        factory.createRaise(
            "Past",
            "PAST",
            1 ether,
            2 ether,
            block.timestamp - 1,
            1000 ether,
            1 days,
            3000
        );
    }

    function testZeroCommitReverts() public {
        vm.prank(alice);
        vm.expectRevert("amount zero");
        raise.commit{value: 0}();
    }

    function testClaimTwiceReverts() public {
        _fund();
        _finalize();
        vm.startPrank(alice);
        raise.claimTokens();
        vm.expectRevert("claimed");
        raise.claimTokens();
        vm.stopPrank();
    }

    function testSlippageReverts() public {
        _fund();
        _finalize();
        PairPool pairPool = PairPool(raise.pool());
        vm.prank(alice);
        raise.claimTokens();
        uint256 amountIn = 1000 ether;
        vm.prank(alice);
        token.approve(address(pairPool), amountIn);
        uint256 quoted = pairPool.getAmountOut(address(token), amountIn);
        vm.prank(alice);
        vm.expectRevert("slippage");
        pairPool.swapExactIn(address(token), amountIn, quoted + 1, alice);
    }

    function testFounderWithdrawBeforeSuccessReverts() public {
        _fund();
        vm.prank(founder);
        vm.expectRevert("nothing");
        raise.withdrawFounder();
    }

    function testVoteOpenTwiceReverts() public {
        _fund();
        _finalize();
        vm.prank(founder);
        raise.openMilestoneVote(address(0), 0, "");
        vm.prank(founder);
        vm.expectRevert("vote open");
        raise.openMilestoneVote(address(0), 0, "");
    }
}
