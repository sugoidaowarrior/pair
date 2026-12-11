// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Initializable} from "@openzeppelin/contracts/proxy/utils/Initializable.sol";

import {PairPool} from "./PairPool.sol";
import {PoolFactory} from "./PoolFactory.sol";
import {LpLocker} from "./LpLocker.sol";

/// @notice A single testnet raise with milestone gated capital and founder tokens.
/// @dev The contract is deployed as a clone by PairFactory. It holds the project supply.
contract ProjectRaise is Initializable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant LP_CLIFF_PERIOD = 365 days;
    uint256 public constant LP_VEST_PERIOD = 365 days;

    enum State {
        Active,
        Success,
        Failed
    }

    uint256 public constant TOTAL_SUPPLY = 1_000_000 ether;
    uint256 public constant FOUNDER_TOKENS = 300_000 ether;
    uint256 public constant INVESTOR_TOKENS = 500_000 ether;
    uint256 public constant LIQUIDITY_TOKENS = 150_000 ether;
    uint256 public constant TREASURY_TOKENS = 50_000 ether;
    uint256 public constant MILESTONE_UNLOCK = 100_000 ether;

    uint256 public constant BPS = 10_000;
    uint256 public constant CLOSE_TRANCHE_BPS = 3_000;
    uint256 public constant MILESTONE_1_BPS = 3_000;
    uint256 public constant MILESTONE_2_BPS = 2_000;
    uint256 public constant MILESTONE_3_BPS = 2_000;

    address public founder;
    address public treasury;
    IERC20 public projectToken;
    IERC20 public stockToken;

    uint256 public softCap;
    uint256 public hardCap;
    uint256 public deadline;
    uint256 public stockLiquidity;
    uint256 public votePeriod;
    uint16 public quorumBps;
    address public poolFactory;

    State public state;
    uint256 public totalRaised;
    mapping(address => uint256) public contributions;
    mapping(address => bool) public claimed;
    uint256 public founderClaimable;
    uint256 public founderTokensUnlocked;
    address public pool;
    LpLocker public lpLocker;

    uint8 public nextMilestone;
    bool public voteOpen;
    uint256 public voteEnd;
    uint256 public voteId;
    uint8 public voteMilestone;
    uint256 public votesFor;
    uint256 public votesAgainst;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(uint8 => bool) public milestonePassed;

    event Committed(address indexed investor, uint256 amount, uint256 total);
    event Finalized(bool success, uint256 totalRaised);
    event PoolCreated(address indexed pool, uint256 projectLiquidity, uint256 stockLiquidity);
    event LpLocked(address indexed locker, uint256 amount, uint256 cliffEnd, uint256 vestEnd);
    event FounderWithdrawn(address indexed founder, uint256 amount);
    event TokensClaimed(address indexed investor, uint256 amount);
    event Refunded(address indexed investor, uint256 amount);
    event VoteOpened(uint256 indexed voteId, uint8 indexed milestone, uint256 end);
    event Voted(uint256 indexed voteId, address indexed investor, bool support, uint256 weight);
    event MilestoneFinalized(uint8 indexed milestone, bool passed, uint256 votesFor, uint256 votesAgainst);
    event FounderTokensUnlocked(uint256 amount);

    constructor() {
        _disableInitializers();
    }

    function initialize(
        address founder_,
        address treasury_,
        address projectToken_,
        address stockToken_,
        uint256 softCap_,
        uint256 hardCap_,
        uint256 deadline_,
        uint256 stockLiquidity_,
        uint256 votePeriod_,
        uint16 quorumBps_,
        address poolFactory_
    ) external initializer {
        require(founder_ != address(0), "founder zero");
        require(treasury_ != address(0), "treasury zero");
        require(projectToken_ != address(0), "token zero");
        require(stockToken_ != address(0), "stock zero");
        require(softCap_ > 0 && hardCap_ > softCap_, "caps");
        require(deadline_ > block.timestamp, "deadline");
        require(stockLiquidity_ > 0, "stock liquidity");
        require(votePeriod_ > 0, "vote period");
        require(quorumBps_ > 0 && quorumBps_ <= BPS, "quorum");
        require(poolFactory_ != address(0), "pool factory zero");

        founder = founder_;
        treasury = treasury_;
        projectToken = IERC20(projectToken_);
        stockToken = IERC20(stockToken_);
        softCap = softCap_;
        hardCap = hardCap_;
        deadline = deadline_;
        stockLiquidity = stockLiquidity_;
        votePeriod = votePeriod_;
        quorumBps = quorumBps_;
        poolFactory = poolFactory_;
        state = State.Active;
        nextMilestone = 1;
    }

    modifier onlyFounder() {
        require(msg.sender == founder, "founder only");
        _;
    }

    function commit() external payable nonReentrant {
        require(state == State.Active, "not active");
        require(block.timestamp < deadline, "closed");
        require(msg.value > 0, "amount zero");
        require(totalRaised + msg.value <= hardCap, "hard cap");

        contributions[msg.sender] += msg.value;
        totalRaised += msg.value;
        emit Committed(msg.sender, msg.value, totalRaised);
    }

    function finalize() external nonReentrant {
        require(state == State.Active, "finalized");
        require(block.timestamp >= deadline || totalRaised >= hardCap, "not closed");

        if (totalRaised < softCap) {
            state = State.Failed;
            emit Finalized(false, totalRaised);
            return;
        }

        state = State.Success;
        require(projectToken.balanceOf(address(this)) >= TOTAL_SUPPLY, "supply");
        require(stockToken.balanceOf(address(this)) >= stockLiquidity, "stock");

        founderClaimable = (totalRaised * CLOSE_TRANCHE_BPS) / BPS;
        projectToken.safeTransfer(treasury, TREASURY_TOKENS);

        PairPool pairPool = PairPool(
            PoolFactory(poolFactory).createPool(address(projectToken), address(stockToken))
        );
        pool = address(pairPool);
        projectToken.forceApprove(address(pairPool), LIQUIDITY_TOKENS);
        stockToken.forceApprove(address(pairPool), stockLiquidity);
        bool projectIsToken0 = address(pairPool.token0()) == address(projectToken);
        uint256 amount0 = projectIsToken0 ? LIQUIDITY_TOKENS : stockLiquidity;
        uint256 amount1 = projectIsToken0 ? stockLiquidity : LIQUIDITY_TOKENS;
        pairPool.addLiquidity(amount0, amount1, address(this));

        uint256 lpAmount = pairPool.balanceOf(address(this));
        require(lpAmount > 0, "lp zero");
        uint256 cliffEnd = block.timestamp + LP_CLIFF_PERIOD;
        uint256 vestEnd = cliffEnd + LP_VEST_PERIOD;
        LpLocker locker = new LpLocker(address(pairPool), treasury, lpAmount, cliffEnd, vestEnd);
        lpLocker = locker;
        IERC20(address(pairPool)).safeTransfer(address(locker), lpAmount);
        emit LpLocked(address(locker), lpAmount, cliffEnd, vestEnd);

        emit PoolCreated(address(pairPool), LIQUIDITY_TOKENS, stockLiquidity);
        emit Finalized(true, totalRaised);
    }

    function withdrawFounder() external nonReentrant {
        require(msg.sender == founder, "founder only");
        uint256 amount = founderClaimable;
        require(amount > 0, "nothing");
        founderClaimable = 0;
        (bool ok,) = founder.call{value: amount}("");
        require(ok, "transfer failed");
        emit FounderWithdrawn(founder, amount);
    }

    function claimTokens() external nonReentrant {
        require(state == State.Success, "not success");
        uint256 contribution = contributions[msg.sender];
        require(contribution > 0, "no contribution");
        require(!claimed[msg.sender], "claimed");

        uint256 amount = (contribution * INVESTOR_TOKENS) / totalRaised;
        claimed[msg.sender] = true;
        projectToken.safeTransfer(msg.sender, amount);
        emit TokensClaimed(msg.sender, amount);
    }

    function refund() external nonReentrant {
        require(state == State.Failed, "not failed");
        uint256 amount = contributions[msg.sender];
        require(amount > 0, "no contribution");
        contributions[msg.sender] = 0;
        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "transfer failed");
        emit Refunded(msg.sender, amount);
    }

    function openMilestoneVote() external onlyFounder {
        require(state == State.Success, "not success");
        require(nextMilestone <= 3, "all milestones");
        require(!voteOpen, "vote open");

        voteId++;
        voteMilestone = nextMilestone;
        voteEnd = block.timestamp + votePeriod;
        voteOpen = true;
        votesFor = 0;
        votesAgainst = 0;
        emit VoteOpened(voteId, voteMilestone, voteEnd);
    }

    function vote(bool support) external {
        require(voteOpen && block.timestamp < voteEnd, "vote closed");
        uint256 weight = contributions[msg.sender];
        require(weight > 0, "not investor");
        require(!hasVoted[voteId][msg.sender], "voted");

        hasVoted[voteId][msg.sender] = true;
        if (support) {
            votesFor += weight;
        } else {
            votesAgainst += weight;
        }
        emit Voted(voteId, msg.sender, support, weight);
    }

    function finalizeMilestone() external nonReentrant {
        require(voteOpen && block.timestamp >= voteEnd, "vote closed");
        uint256 participated = votesFor + votesAgainst;
        uint256 quorum = (totalRaised * quorumBps) / BPS;
        require(participated >= quorum, "quorum");

        bool passed = votesFor > votesAgainst;
        voteOpen = false;
        milestonePassed[voteMilestone] = passed;

        if (passed) {
            uint256 tranche = (totalRaised * _trancheBps(voteMilestone)) / BPS;
            founderClaimable += tranche;
            founderTokensUnlocked += MILESTONE_UNLOCK;
            projectToken.safeTransfer(founder, MILESTONE_UNLOCK);
            nextMilestone++;
            emit FounderTokensUnlocked(MILESTONE_UNLOCK);
        }

        emit MilestoneFinalized(voteMilestone, passed, votesFor, votesAgainst);
    }

    function getClaimable(address investor) external view returns (uint256) {
        if (state != State.Success || claimed[investor]) return 0;
        uint256 contribution = contributions[investor];
        if (contribution == 0) return 0;
        return (contribution * INVESTOR_TOKENS) / totalRaised;
    }

    function _trancheBps(uint8 milestone) internal pure returns (uint256) {
        if (milestone == 1) return MILESTONE_1_BPS;
        if (milestone == 2) return MILESTONE_2_BPS;
        return MILESTONE_3_BPS;
    }
}
