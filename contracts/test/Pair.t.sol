// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";

import {ComplianceAdapterStub} from "../src/ComplianceAdapterStub.sol";
import {MockERC4626Vault} from "../src/MockERC4626Vault.sol";
import {MockStock} from "../src/MockStock.sol";
import {MockUSDC} from "../src/MockUSDC.sol";
import {LpLocker} from "../src/LpLocker.sol";
import {PairFactory} from "../src/PairFactory.sol";
import {PairPool} from "../src/PairPool.sol";
import {PoolFactory} from "../src/PoolFactory.sol";
import {ProjectRaise} from "../src/ProjectRaise.sol";
import {ProjectToken} from "../src/ProjectToken.sol";
import {TestnetPolicyRegistry} from "../src/TestnetPolicyRegistry.sol";

contract PairTest is Test {
    uint256 internal constant SOFT_CAP = 100e6;
    uint256 internal constant HARD_CAP = 200e6;
    uint256 internal constant VOTE_PERIOD = 1 days;
    uint256 internal constant MILESTONE_INTERVAL = 30 days;
    uint16 internal constant QUORUM_BPS = 3000;

    PairFactory internal factory;
    ProjectRaise internal implementation;
    PoolFactory internal poolFactory;
    TestnetPolicyRegistry internal policyRegistry;
    MockUSDC internal usdc;
    MockStock internal stock;
    ComplianceAdapterStub internal compliance;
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

        usdc = new MockUSDC();
        compliance = new ComplianceAdapterStub();
        policyRegistry = new TestnetPolicyRegistry();
        poolFactory = new PoolFactory(address(policyRegistry));
        implementation = new ProjectRaise();
        factory = new PairFactory(
            address(implementation),
            address(poolFactory),
            treasury,
            address(usdc),
            address(0),
            address(compliance)
        );
        stock = factory.stockToken();

        (raise, token) = _createRaise(
            factory,
            "NearHr",
            "NHR",
            SOFT_CAP,
            HARD_CAP,
            QUORUM_BPS,
            MILESTONE_INTERVAL
        );
        deadline = raise.deadline();
    }

    function _createRaise(
        PairFactory target,
        string memory name_,
        string memory symbol_,
        uint256 soft,
        uint256 hard,
        uint16 quorum,
        uint256 interval
    ) internal returns (ProjectRaise created, ProjectToken createdToken) {
        vm.prank(founder);
        (address raiseAddress, address tokenAddress) = target.createRaise(
            name_,
            symbol_,
            soft,
            hard,
            block.timestamp + 7 days,
            VOTE_PERIOD,
            quorum,
            interval,
            bytes32(uint256(0x1234))
        );
        created = ProjectRaise(raiseAddress);
        createdToken = ProjectToken(tokenAddress);
    }

    function _commit(ProjectRaise target, address investor, uint256 amount) internal {
        usdc.mint(investor, amount);
        vm.startPrank(investor);
        usdc.approve(address(target), amount);
        target.commit(amount);
        vm.stopPrank();
    }

    function _fund(ProjectRaise target) internal {
        _commit(target, alice, 100e6);
        _commit(target, bob, 50e6);
    }

    function _finalize(ProjectRaise target) internal {
        vm.warp(target.deadline() + 1);
        target.finalize();
    }

    function _open(ProjectRaise target) internal {
        vm.prank(founder);
        target.openMilestoneVote(
            "ipfs://demo-recording",
            "abc123commit",
            "https://pair-gilt.vercel.app/builds/nearhr",
            "ipfs://invoice-manifest"
        );
    }

    function _passNext(ProjectRaise target) internal {
        _open(target);
        vm.prank(alice);
        target.vote(true);
        vm.prank(bob);
        target.vote(true);
        vm.warp(block.timestamp + target.votePeriod() + 1);
        target.finalizeMilestone();
    }

    function testFactoryWiringAndZeroUpfront() public {
        assertEq(factory.raiseCount(), 1);
        assertEq(factory.raises(0), address(raise));
        assertEq(factory.raiseForToken(address(token)), address(raise));
        assertEq(factory.usdc(), address(usdc));
        assertEq(factory.yieldVault(), address(0));
        assertEq(factory.complianceAdapter(), address(compliance));
        assertEq(address(factory.stockToken()), address(stock));
        assertEq(factory.STOCK_LIQUIDITY(), 50_000 ether);
        assertEq(factory.treasury(), treasury);
        assertEq(raise.founder(), founder);
        assertEq(raise.treasury(), treasury);
        assertEq(raise.usdc(), address(usdc));
        assertEq(address(raise.stockToken()), address(stock));
        assertEq(raise.stockLiquidity(), 50_000 ether);
        assertEq(raise.yieldVault(), address(0));
        assertEq(address(raise.projectToken()), address(token));
        assertEq(raise.quorumBps(), QUORUM_BPS);
        assertEq(raise.milestoneInterval(), MILESTONE_INTERVAL);
        assertEq(token.totalSupply(), 1_000_000 ether);
        assertEq(token.balanceOf(address(raise)), 1_000_000 ether);
        assertEq(token.factory(), address(factory));
        assertEq(token.raiseContract(), address(raise));
        assertEq(raise.LIQUIDITY_USDC_BPS(), 2_000);
        assertEq(raise.USDC_POOL_TOKENS(), 100_000 ether);
        assertEq(raise.STOCK_POOL_TOKENS(), 50_000 ether);
        assertEq(raise.LIQUIDITY_TOKENS(), 150_000 ether);
        assertEq(raise.VENDOR_REIMBURSEMENT_CAP_BPS(), 0);
        assertEq(raise.ipFallbackHash(), bytes32(uint256(0x1234)));
        assertEq(stock.balanceOf(address(raise)), 50_000 ether);

        _fund(raise);
        _finalize(raise);

        assertEq(usdc.balanceOf(founder), 0);
        assertEq(raise.projectTreasury(), 120e6);
        assertEq(raise.nextTranche(), 30e6);
        assertEq(uint256(raise.state()), uint256(ProjectRaise.State.Success));
    }

    function testNoFounderWithdrawFunction() public {
        _fund(raise);
        _finalize(raise);
        (bool ok, ) = address(raise).call(abi.encodeWithSignature("withdrawFounder()"));
        assertFalse(ok);
        assertEq(usdc.balanceOf(founder), 0);
        assertEq(raise.VENDOR_REIMBURSEMENT_CAP_BPS(), 0);
    }

    function testRaiseLifecycleAndMilestoneTranches() public {
        _fund(raise);
        _finalize(raise);

        assertEq(uint256(raise.state()), uint256(ProjectRaise.State.Success));
        assertEq(raise.totalRaised(), 150e6);
        assertEq(raise.totalCommitted(), 150e6);
        assertFalse(raise.oversubscribed());
        assertEq(raise.refundLiability(), 0);
        assertEq(raise.vaultShares(), 0);
        assertEq(raise.projectTreasury(), 120e6);
        assertTrue(raise.pool() != address(0));

        PairPool pairPool = PairPool(raise.pool());
        PairPool stockPool = PairPool(raise.stockPool());
        assertTrue(address(stockPool) != address(0));
        assertEq(token.balanceOf(treasury), 50_000 ether);
        assertEq(token.balanceOf(address(pairPool)), 100_000 ether);
        assertEq(usdc.balanceOf(address(pairPool)), 30e6);
        assertEq(token.balanceOf(address(stockPool)), 50_000 ether);
        assertEq(stock.balanceOf(address(stockPool)), 50_000 ether);
        assertEq(token.balanceOf(address(raise)), 800_000 ether);
        assertEq(stock.balanceOf(address(raise)), 0);
        assertEq(token.balanceOf(founder), 0);

        LpLocker locker = LpLocker(address(raise.lpLocker()));
        LpLocker stockLocker = LpLocker(address(raise.stockLpLocker()));
        assertGt(pairPool.balanceOf(address(locker)), 0);
        assertEq(locker.beneficiary(), treasury);
        assertGt(stockPool.balanceOf(address(stockLocker)), 0);
        assertEq(stockLocker.beneficiary(), treasury);

        vm.prank(alice);
        raise.claimTokens();
        vm.prank(bob);
        raise.claimTokens();
        assertApproxEqAbs(token.balanceOf(alice), 333_333.333333333333333333 ether, 1e6);
        assertApproxEqAbs(token.balanceOf(bob), 166_666.666666666666666666 ether, 1e6);

        uint256 founderBefore = usdc.balanceOf(founder);
        for (uint8 m = 1; m <= 4; m++) {
            _passNext(raise);
            assertTrue(raise.milestonePassed(m));
            if (m < 4) {
                assertEq(raise.nextMilestone(), m + 1);
                assertEq(raise.projectTreasury(), (4 - m) * 30e6);
            }
        }
        assertEq(usdc.balanceOf(founder) - founderBefore, 120e6);
        assertEq(raise.projectTreasury(), 0);
        assertEq(raise.nextMilestone(), 5);
        assertEq(token.balanceOf(founder), 0);
        assertEq(raise.founderTokensUnlocked(), 0);
    }

    function testMilestoneRequiresEvidence() public {
        _fund(raise);
        _finalize(raise);
        vm.startPrank(founder);
        vm.expectRevert("demo evidence");
        raise.openMilestoneVote("", "abc", "https://live", "ipfs://invoice");
        vm.expectRevert("commit evidence");
        raise.openMilestoneVote("ipfs://demo", "", "https://live", "ipfs://invoice");
        vm.expectRevert("live evidence");
        raise.openMilestoneVote("ipfs://demo", "abc", "", "ipfs://invoice");
        vm.expectRevert("invoice evidence");
        raise.openMilestoneVote("ipfs://demo", "abc", "https://live", "");
        vm.stopPrank();

        _open(raise);
        assertEq(raise.demoRecordingURI(), "ipfs://demo-recording");
        assertEq(raise.commitHash(), "abc123commit");
        assertEq(raise.liveURL(), "https://pair-gilt.vercel.app/builds/nearhr");
        assertEq(raise.invoiceManifestURI(), "ipfs://invoice-manifest");
    }

    function testFounderTokenCliffAndVest() public {
        _fund(raise);
        _finalize(raise);
        uint256 cliffEnd = raise.founderTokenCliffEnd();
        uint256 vestEnd = raise.founderTokenVestEnd();

        vm.warp(cliffEnd - 1);
        assertEq(raise.founderTokensUnlocked(), 0);
        vm.prank(founder);
        vm.expectRevert("locked");
        raise.claimFounderTokens();

        vm.warp(cliffEnd);
        assertEq(raise.founderTokensUnlocked(), 0);
        vm.prank(founder);
        vm.expectRevert("nothing");
        raise.claimFounderTokens();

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

    function testVotingWeightCapsAndExclusions() public {
        _fund(raise);
        _finalize(raise);

        assertApproxEqAbs(raise.votingWeight(alice), 100e6, 1);
        assertApproxEqAbs(raise.votingWeight(bob), 50e6, 1);
        assertEq(raise.votingWeight(founder), 0);
        assertEq(raise.votingWeight(treasury), 0);
        assertEq(raise.twab30d(founder), 0);
        assertEq(raise.twab30d(treasury), 0);

        vm.warp(raise.founderTokenCliffEnd() + 1 days);
        vm.prank(founder);
        raise.claimFounderTokens();
        assertGt(token.balanceOf(founder), 0);
        assertEq(raise.votingWeight(founder), 0);
        assertEq(raise.twab30d(founder), 0);
    }

    function testSoldOutVoterLosesWeightAndFlashBuyCannotSpike() public {
        _fund(raise);
        _finalize(raise);
        vm.prank(alice);
        raise.claimTokens();
        uint256 aliceTokens = token.balanceOf(alice);

        vm.warp(raise.finalizeTime() + 1 days);
        vm.prank(alice);
        token.transfer(carol, aliceTokens);
        assertEq(token.balanceOf(alice), 0);

        vm.warp(raise.finalizeTime() + 31 days);
        assertEq(raise.twab30d(alice), 0);
        assertEq(raise.votingWeight(alice), 0);
        assertEq(raise.votingWeight(carol), 0);

        _open(raise);
        vm.prank(alice);
        vm.expectRevert("no weight");
        raise.vote(true);
        vm.prank(carol);
        vm.expectRevert("no weight");
        raise.vote(true);

        vm.prank(carol);
        token.transfer(alice, aliceTokens);
        assertEq(raise.twab30d(alice), 0);
        assertEq(raise.votingWeight(alice), 0);
        vm.prank(alice);
        vm.expectRevert("no weight");
        raise.vote(true);
    }

    function testQuorumRequired() public {
        (ProjectRaise r, ) = _createRaise(
            factory,
            "Quorum",
            "QRM",
            SOFT_CAP,
            HARD_CAP,
            9000,
            MILESTONE_INTERVAL
        );
        _fund(r);
        _finalize(r);
        _open(r);
        vm.prank(bob);
        r.vote(true);
        vm.warp(block.timestamp + r.votePeriod() + 1);
        r.finalizeMilestone();
        assertFalse(r.milestonePassed(1));
        assertEq(r.consecutiveRejections(), 1);
        assertEq(r.nextMilestone(), 1);
    }

    function testDeadmanTriggersOnTwoRejectionsAndRagequit() public {
        _fund(raise);
        _finalize(raise);

        for (uint256 i = 0; i < 2; i++) {
            _open(raise);
            vm.prank(alice);
            raise.vote(false);
            vm.warp(block.timestamp + raise.votePeriod() + 1);
            raise.finalizeMilestone();
        }
        assertEq(raise.consecutiveRejections(), 2);
        assertEq(raise.deadmanReason(), 1);
        assertTrue(raise.canTriggerDeadman());
        assertEq(usdc.balanceOf(founder), 0);

        vm.prank(carol);
        raise.triggerDeadman();
        assertEq(uint256(raise.state()), uint256(ProjectRaise.State.Liquidated));
        assertEq(raise.projectTreasury(), 120e6);

        vm.prank(alice);
        raise.claimTokens();
        uint256 aliceTokens = token.balanceOf(alice);
        vm.prank(alice);
        token.transfer(carol, aliceTokens);
        assertEq(raise.eligibleTokens(alice), 0);
        assertEq(raise.eligibleTokens(carol), aliceTokens);
        assertEq(raise.eligibleTokens(bob), 0);
        assertEq(raise.totalEligibleOutstanding(), 500_000 ether);

        vm.prank(alice);
        vm.expectRevert("no eligible tokens");
        raise.ragequit();

        uint256 carolBefore = usdc.balanceOf(carol);
        vm.prank(carol);
        raise.ragequit();
        uint256 carolPayout = usdc.balanceOf(carol) - carolBefore;
        assertApproxEqAbs(carolPayout, 80e6, 2);
        assertEq(raise.totalEligibleOutstanding(), 500_000 ether - aliceTokens);

        vm.prank(carol);
        vm.expectRevert("no eligible tokens");
        raise.ragequit();

        vm.prank(founder);
        vm.expectRevert("excluded");
        raise.ragequit();
        vm.prank(treasury);
        vm.expectRevert("excluded");
        raise.ragequit();

        vm.prank(bob);
        raise.claimTokens();
        assertEq(raise.eligibleTokens(bob), raise.tokenAllocation(bob));
        assertEq(raise.totalEligibleOutstanding(), 500_000 ether - aliceTokens);

        uint256 bobBefore = usdc.balanceOf(bob);
        vm.prank(bob);
        raise.ragequit();
        uint256 bobPayout = usdc.balanceOf(bob) - bobBefore;
        assertApproxEqAbs(bobPayout, 40e6, 2);
        assertApproxEqAbs(carolPayout + bobPayout, 120e6, 2);
        assertEq(raise.totalEligibleOutstanding(), 1);
        assertEq(raise.treasuryAssets(), 1);
        assertEq(usdc.balanceOf(founder), 0);
    }

    function testDeadmanTriggersOnOverdueDeadline() public {
        _fund(raise);
        _finalize(raise);
        uint256 deadlineAt = raise.milestoneDeadline();
        vm.warp(deadlineAt + 30 days);
        assertEq(raise.deadmanReason(), 0);
        vm.expectRevert("not triggered");
        raise.triggerDeadman();
        vm.warp(deadlineAt + 30 days + 1);
        assertEq(raise.deadmanReason(), 2);
        assertTrue(raise.canTriggerDeadman());
        raise.triggerDeadman();
        assertEq(uint256(raise.state()), uint256(ProjectRaise.State.Liquidated));
    }

    function testRagequitBeforeLiquidationReverts() public {
        _fund(raise);
        _finalize(raise);
        vm.prank(alice);
        raise.claimTokens();
        vm.prank(alice);
        vm.expectRevert("not liquidated");
        raise.ragequit();
    }

    function testOversubscriptionRefundsExactExcess() public {
        (ProjectRaise r, ProjectToken t) = _createRaise(
            factory,
            "Oversub",
            "OVER",
            SOFT_CAP,
            HARD_CAP,
            QUORUM_BPS,
            MILESTONE_INTERVAL
        );
        _commit(r, alice, 150e6);
        _commit(r, bob, 100e6);
        assertEq(r.totalCommitted(), 250e6);
        assertEq(r.totalRaised(), 200e6);

        vm.warp(r.deadline() + 1);
        r.finalize();
        assertTrue(r.oversubscribed());
        assertEq(r.refundLiability(), 50e6);
        assertEq(r.totalRaised(), 200e6);
        assertEq(r.acceptedContribution(alice), 120e6);
        assertEq(r.acceptedContribution(bob), 80e6);
        assertEq(r.refundDue(alice), 30e6);
        assertEq(r.refundDue(bob), 20e6);
        assertEq(r.tokenAllocation(alice), 300_000 ether);
        assertEq(r.tokenAllocation(bob), 200_000 ether);
        assertEq(t.balanceOf(address(r)), 800_000 ether);
        assertEq(t.balanceOf(treasury), 50_000 ether);
        assertEq(t.balanceOf(r.pool()), 100_000 ether);
        assertEq(t.balanceOf(r.stockPool()), 50_000 ether);
        assertEq(stock.balanceOf(r.stockPool()), 50_000 ether);
        assertEq(r.projectTreasury(), 160e6);

        uint256 aliceBefore = usdc.balanceOf(alice);
        vm.prank(alice);
        r.refund();
        assertEq(usdc.balanceOf(alice) - aliceBefore, 30e6);
        uint256 bobBefore = usdc.balanceOf(bob);
        vm.prank(bob);
        r.refund();
        assertEq(usdc.balanceOf(bob) - bobBefore, 20e6);
        assertEq(r.refundLiability(), 0);
        assertEq(r.projectTreasury(), 160e6);

        vm.prank(alice);
        vm.expectRevert("refunded");
        r.refund();
    }

    function testSoftCapFailureRefund() public {
        (ProjectRaise r, ) = _createRaise(
            factory,
            "Fail",
            "FAIL",
            SOFT_CAP,
            HARD_CAP,
            QUORUM_BPS,
            MILESTONE_INTERVAL
        );
        _commit(r, alice, 50e6);
        vm.warp(r.deadline() + 1);
        r.finalize();
        assertEq(uint256(r.state()), uint256(ProjectRaise.State.Failed));
        assertEq(r.projectTreasury(), 0);
        uint256 before = usdc.balanceOf(alice);
        vm.prank(alice);
        r.refund();
        assertEq(usdc.balanceOf(alice) - before, 50e6);
        vm.prank(alice);
        vm.expectRevert("refunded");
        r.refund();
        assertEq(usdc.balanceOf(address(r)), 0);
    }

    function testYieldVaultToggleAndYieldRouting() public {
        MockERC4626Vault vault = new MockERC4626Vault(usdc);
        PairFactory yieldFactory = new PairFactory(
            address(implementation),
            address(poolFactory),
            treasury,
            address(usdc),
            address(vault),
            address(compliance)
        );
        (ProjectRaise r, ) = _createRaise(
            yieldFactory,
            "Yield",
            "YLD",
            SOFT_CAP,
            HARD_CAP,
            QUORUM_BPS,
            MILESTONE_INTERVAL
        );
        assertEq(r.yieldVault(), address(vault));
        _fund(r);
        _finalize(r);
        assertGt(r.vaultShares(), 0);
        assertEq(r.projectTreasury(), 120e6);
        assertEq(usdc.balanceOf(address(r)), 0);

        usdc.mint(address(vault), 12e6);
        assertApproxEqAbs(r.projectTreasury(), 132e6, 2);
        assertApproxEqAbs(r.nextTranche(), 33e6, 2);

        uint256 founderBefore = usdc.balanceOf(founder);
        _passNext(r);
        assertApproxEqAbs(usdc.balanceOf(founder) - founderBefore, 33e6, 2);
        assertEq(r.vaultShares(), 0);
        assertApproxEqAbs(r.projectTreasury(), 99e6, 3);
    }

    function testLpCliffAndLinearRelease() public {
        _fund(raise);
        _finalize(raise);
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

    function testPoolSwapToUSDC() public {
        _fund(raise);
        _finalize(raise);
        PairPool pairPool = PairPool(raise.pool());
        vm.prank(alice);
        raise.claimTokens();

        uint256 amountIn = 1000 ether;
        vm.prank(alice);
        token.approve(address(pairPool), amountIn);
        uint256 quoted = pairPool.getAmountOut(address(token), amountIn);
        assertGt(quoted, 0);
        uint256 before = usdc.balanceOf(alice);
        vm.prank(alice);
        uint256 out = pairPool.swapExactIn(address(token), amountIn, quoted, alice);
        assertEq(out, quoted);
        assertEq(usdc.balanceOf(alice) - before, quoted);
    }

    function testSlippageReverts() public {
        _fund(raise);
        _finalize(raise);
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

    function testFixedSupplyAndNoMint() public {
        assertEq(token.totalSupply(), 1_000_000 ether);
        (bool ok, ) = address(token).call(
            abi.encodeWithSignature("mint(address,uint256)", alice, 1 ether)
        );
        assertFalse(ok);
        assertEq(token.totalSupply(), 1_000_000 ether);
    }

    function testCommitAndCloseGuards() public {
        _commit(raise, alice, 10e6);
        vm.warp(deadline + 1);
        vm.prank(alice);
        vm.expectRevert("closed");
        raise.commit(1e6);
        vm.prank(alice);
        vm.expectRevert("not refundable");
        raise.refund();
    }

    function testFinalizeBeforeCloseReverts() public {
        _fund(raise);
        vm.expectRevert("not closed");
        raise.finalize();
    }

    function testClaimBeforeSuccessReverts() public {
        _fund(raise);
        vm.prank(alice);
        vm.expectRevert("not success");
        raise.claimTokens();
    }

    function testClaimTwiceReverts() public {
        _fund(raise);
        _finalize(raise);
        vm.startPrank(alice);
        raise.claimTokens();
        vm.expectRevert("claimed");
        raise.claimTokens();
        vm.stopPrank();
    }

    function testRefundOnSuccessWithoutExcessReverts() public {
        _fund(raise);
        _finalize(raise);
        vm.prank(alice);
        vm.expectRevert("no refund");
        raise.refund();
    }

    function testFounderOnlyVoteOpen() public {
        _fund(raise);
        _finalize(raise);
        vm.prank(alice);
        vm.expectRevert("founder only");
        raise.openMilestoneVote("ipfs://demo", "abc", "https://live", "ipfs://invoice");
    }

    function testVoteOpenTwiceReverts() public {
        _fund(raise);
        _finalize(raise);
        _open(raise);
        vm.prank(founder);
        vm.expectRevert("vote open");
        raise.openMilestoneVote("ipfs://demo", "abc", "https://live", "ipfs://invoice");
    }

    function testNoDoubleVote() public {
        _fund(raise);
        _finalize(raise);
        _open(raise);
        vm.prank(alice);
        raise.vote(true);
        vm.prank(alice);
        vm.expectRevert("voted");
        raise.vote(true);
    }

    function testZeroCommitReverts() public {
        vm.prank(alice);
        vm.expectRevert("amount zero");
        raise.commit(0);
    }

    function testCreatePastDeadlineReverts() public {
        vm.prank(founder);
        vm.expectRevert("deadline");
        factory.createRaise(
            "Past",
            "PAST",
            SOFT_CAP,
            HARD_CAP,
            block.timestamp - 1,
            VOTE_PERIOD,
            QUORUM_BPS,
            MILESTONE_INTERVAL,
            bytes32(uint256(0x1234))
        );
    }

    function testStockPoolSwapAndLock() public {
        _fund(raise);
        _finalize(raise);
        PairPool stockPool = PairPool(raise.stockPool());
        LpLocker stockLocker = LpLocker(address(raise.stockLpLocker()));
        uint256 total = stockPool.balanceOf(address(stockLocker));
        assertGt(total, 0);
        assertEq(stockLocker.beneficiary(), treasury);
        assertEq(
            address(stockPool.token0()) == address(token)
                ? address(stockPool.token1())
                : address(stockPool.token0()),
            address(stock)
        );

        assertEq(raise.eligibleTokens(address(stockPool)), 0);
        assertEq(raise.votingWeight(address(stockPool)), 0);
        assertEq(raise.eligibleTokens(address(stockLocker)), 0);
        assertEq(raise.votingWeight(address(stockLocker)), 0);

        vm.prank(alice);
        raise.claimTokens();
        uint256 amountIn = 1000 ether;
        vm.prank(alice);
        token.approve(address(stockPool), amountIn);
        uint256 quoted = stockPool.getAmountOut(address(token), amountIn);
        assertGt(quoted, 0);
        uint256 before = stock.balanceOf(alice);
        vm.prank(alice);
        uint256 out = stockPool.swapExactIn(address(token), amountIn, quoted, alice);
        assertEq(out, quoted);
        assertEq(stock.balanceOf(alice) - before, quoted);

        vm.warp(stockLocker.cliffEnd() + (stockLocker.vestEnd() - stockLocker.cliffEnd()) / 2);
        uint256 half = stockLocker.releasable();
        assertApproxEqAbs(half, total / 2, 2);
        vm.prank(treasury);
        stockLocker.release();
        assertEq(stockPool.balanceOf(treasury), half);
    }
}
