// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC4626} from "@openzeppelin/contracts/interfaces/IERC4626.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Initializable} from "@openzeppelin/contracts/proxy/utils/Initializable.sol";

import {LpLocker} from "./LpLocker.sol";
import {PairPool} from "./PairPool.sol";
import {PoolFactory} from "./PoolFactory.sol";

interface IProjectTokenBurn is IERC20 {
    function burnFrom(address account, uint256 amount) external;
}

/// @notice PAIR v2 raise: USDC settlement, zero upfront founder cash,
/// proof gated milestone tranches, capped TWAB voting, and an automatic ragequit path.
/// @dev The contract is deployed as a clone by PairFactory. The token supply is fixed at 1,000,000.
contract ProjectRaise is Initializable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant TOTAL_SUPPLY = 1_000_000 ether;
    uint256 public constant FOUNDER_TOKENS = 300_000 ether;
    uint256 public constant INVESTOR_TOKENS = 500_000 ether;
    uint256 public constant USDC_POOL_TOKENS = 100_000 ether;
    uint256 public constant STOCK_POOL_TOKENS = 50_000 ether;
    uint256 public constant LIQUIDITY_TOKENS = USDC_POOL_TOKENS + STOCK_POOL_TOKENS;
    uint256 public constant TREASURY_TOKENS = 50_000 ether;

    uint256 public constant BPS = 10_000;
    uint256 public constant LIQUIDITY_USDC_BPS = 2_000;
    uint256 public constant VENDOR_REIMBURSEMENT_CAP_BPS = 0;
    uint256 public constant MILESTONE_COUNT = 4;
    uint256 public constant DEADMAN_GRACE = 30 days;
    uint256 public constant TWAB_WINDOW = 30 days;

    uint256 public constant LP_CLIFF_PERIOD = 365 days;
    uint256 public constant LP_VEST_PERIOD = 365 days;
    uint256 public constant FOUNDER_CLIFF_PERIOD = 365 days;
    uint256 public constant FOUNDER_VEST_PERIOD = 3 * 365 days;

    enum State {
        Active,
        Success,
        Failed,
        Liquidated
    }

    struct Checkpoint {
        uint64 timestamp;
        uint192 balance;
        uint256 integral;
    }

    address public founder;
    address public treasury;
    address public usdc;
    address public yieldVault;
    IERC20 public projectToken;
    IERC20 public stockToken;
    uint256 public stockLiquidity;

    uint256 public softCap;
    uint256 public hardCap;
    uint256 public deadline;
    uint256 public votePeriod;
    uint16 public quorumBps;
    uint256 public milestoneInterval;
    bytes32 public ipFallbackHash;
    address public poolFactory;

    State public state;
    address public pool;
    LpLocker public lpLocker;
    address public stockPool;
    LpLocker public stockLpLocker;

    uint256 public totalCommitted;
    uint256 public totalRaised;
    bool public oversubscribed;
    uint256 public refundLiability;
    uint256 public vaultShares;

    mapping(address => uint256) public contributions;
    mapping(address => bool) public claimed;
    mapping(address => bool) public refunded;

    uint256 public founderTokensClaimed;
    uint256 public founderTokenCliffEnd;
    uint256 public founderTokenVestEnd;

    uint256 public finalizeTime;
    uint256 public milestoneDeadline;
    uint8 public nextMilestone;
    uint256 public consecutiveRejections;
    mapping(uint8 => bool) public milestonePassed;
    mapping(uint8 => bool) public milestoneProofSubmitted;

    bool public voteOpen;
    uint256 public voteEnd;
    uint256 public voteId;
    uint8 public voteMilestone;
    uint256 public votesFor;
    uint256 public votesAgainst;
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    string public demoRecordingURI;
    string public commitHash;
    string public liveURL;
    string public invoiceManifestURI;

    uint256 public investorTokensBurned;
    uint256 public totalEligibleOutstanding;
    mapping(address => uint256) public eligibleTokens;

    mapping(address => Checkpoint[]) private _twabCheckpoints;

    event Committed(address indexed investor, uint256 amount, uint256 totalCommitted);
    event Finalized(bool success, uint256 totalRaised, uint256 totalCommitted);
    event PoolCreated(address indexed pool, uint256 projectLiquidity, uint256 usdcLiquidity);
    event StockPoolCreated(
        address indexed pool,
        address indexed stockToken,
        uint256 projectLiquidity,
        uint256 stockLiquidity
    );
    event LpLocked(address indexed locker, uint256 amount, uint256 cliffEnd, uint256 vestEnd);
    event StockLpLocked(address indexed locker, uint256 amount, uint256 cliffEnd, uint256 vestEnd);
    event TokensClaimed(address indexed investor, uint256 amount);
    event Refunded(address indexed investor, uint256 amount);
    event FounderTokensClaimed(uint256 amount);
    event MilestoneProposed(
        uint256 indexed voteId,
        uint8 indexed milestone,
        address indexed founder,
        string demoRecordingURI,
        string commitHash,
        string liveURL,
        string invoiceManifestURI,
        uint256 voteEnd
    );
    event VoteOpened(uint256 indexed voteId, uint8 indexed milestone, uint256 end);
    event Voted(uint256 indexed voteId, address indexed investor, bool support, uint256 weight);
    event MilestoneFinalized(
        uint256 indexed voteId,
        uint8 indexed milestone,
        bool passed,
        uint256 votesFor,
        uint256 votesAgainst,
        uint256 trancheReleased
    );
    event TrancheReleased(uint8 indexed milestone, address indexed recipient, uint256 amount);
    event DeadmanTriggered(address indexed caller, uint8 indexed milestone, string reason);
    event Ragequit(address indexed investor, uint256 tokensBurned, uint256 usdcPaid);

    constructor() {
        _disableInitializers();
    }

    function initialize(
        address founder_,
        address treasury_,
        address projectToken_,
        address usdc_,
        address stockToken_,
        address yieldVault_,
        uint256 softCap_,
        uint256 hardCap_,
        uint256 deadline_,
        uint256 stockLiquidity_,
        uint256 votePeriod_,
        uint16 quorumBps_,
        uint256 milestoneInterval_,
        bytes32 ipFallbackHash_,
        address poolFactory_
    ) external initializer {
        require(founder_ != address(0), "founder zero");
        require(treasury_ != address(0), "treasury zero");
        require(projectToken_ != address(0), "token zero");
        require(usdc_ != address(0), "usdc zero");
        require(stockToken_ != address(0), "stock zero");
        require(stockToken_ != projectToken_ && stockToken_ != usdc_, "stock token");
        require(stockLiquidity_ > 0, "stock liquidity");
        require(softCap_ > 0 && hardCap_ > softCap_, "caps");
        require(deadline_ > block.timestamp, "deadline");
        require(votePeriod_ > 0, "vote period");
        require(quorumBps_ > 0 && quorumBps_ <= BPS, "quorum");
        require(milestoneInterval_ > 0, "milestone interval");
        require(ipFallbackHash_ != bytes32(0), "ip fallback");
        require(poolFactory_ != address(0), "pool factory zero");

        founder = founder_;
        treasury = treasury_;
        projectToken = IERC20(projectToken_);
        usdc = usdc_;
        stockToken = IERC20(stockToken_);
        stockLiquidity = stockLiquidity_;
        yieldVault = yieldVault_;
        softCap = softCap_;
        hardCap = hardCap_;
        deadline = deadline_;
        votePeriod = votePeriod_;
        quorumBps = quorumBps_;
        milestoneInterval = milestoneInterval_;
        ipFallbackHash = ipFallbackHash_;
        poolFactory = poolFactory_;
        state = State.Active;
        nextMilestone = 1;
    }

    modifier onlyFounder() {
        require(msg.sender == founder, "founder only");
        _;
    }

    function commit(uint256 amount) external nonReentrant {
        require(state == State.Active, "not active");
        require(block.timestamp < deadline, "closed");
        require(amount > 0, "amount zero");
        IERC20(usdc).safeTransferFrom(msg.sender, address(this), amount);
        contributions[msg.sender] += amount;
        totalCommitted += amount;
        totalRaised = totalCommitted > hardCap ? hardCap : totalCommitted;
        emit Committed(msg.sender, amount, totalCommitted);
    }

    function finalize() external nonReentrant {
        require(state == State.Active, "finalized");
        require(block.timestamp >= deadline || totalCommitted == hardCap, "not closed");

        if (totalCommitted < softCap) {
            state = State.Failed;
            totalRaised = totalCommitted;
            emit Finalized(false, totalRaised, totalCommitted);
            return;
        }

        state = State.Success;
        uint256 acceptedTotal = totalCommitted > hardCap ? hardCap : totalCommitted;
        totalRaised = acceptedTotal;
        oversubscribed = totalCommitted > hardCap;
        refundLiability = totalCommitted - acceptedTotal;
        totalEligibleOutstanding = INVESTOR_TOKENS;
        uint256 liquidityUSDC = (acceptedTotal * LIQUIDITY_USDC_BPS) / BPS;
        uint256 treasuryAmount = acceptedTotal - liquidityUSDC;
        require(liquidityUSDC > 0, "liquidity zero");

        require(projectToken.balanceOf(address(this)) >= TOTAL_SUPPLY, "supply");
        founderTokenCliffEnd = block.timestamp + FOUNDER_CLIFF_PERIOD;
        founderTokenVestEnd = founderTokenCliffEnd + FOUNDER_VEST_PERIOD;
        finalizeTime = block.timestamp;
        milestoneDeadline = block.timestamp + milestoneInterval;

        require(stockToken.balanceOf(address(this)) >= stockLiquidity, "stock balance");
        projectToken.safeTransfer(treasury, TREASURY_TOKENS);

        uint256 cliffEnd = block.timestamp + LP_CLIFF_PERIOD;
        uint256 vestEnd = cliffEnd + LP_VEST_PERIOD;

        (address usdcPool, LpLocker usdcLocker, uint256 usdcLpAmount) = _createLockedPool(
            usdc,
            USDC_POOL_TOKENS,
            liquidityUSDC,
            cliffEnd,
            vestEnd
        );
        pool = usdcPool;
        lpLocker = usdcLocker;
        emit LpLocked(address(usdcLocker), usdcLpAmount, cliffEnd, vestEnd);
        emit PoolCreated(usdcPool, USDC_POOL_TOKENS, liquidityUSDC);

        (address stockPoolAddress, LpLocker stockLocker, uint256 stockLpAmount) = _createLockedPool(
            address(stockToken),
            STOCK_POOL_TOKENS,
            stockLiquidity,
            cliffEnd,
            vestEnd
        );
        stockPool = stockPoolAddress;
        stockLpLocker = stockLocker;
        emit StockLpLocked(address(stockLocker), stockLpAmount, cliffEnd, vestEnd);
        emit StockPoolCreated(
            stockPoolAddress,
            address(stockToken),
            STOCK_POOL_TOKENS,
            stockLiquidity
        );

        if (yieldVault != address(0) && treasuryAmount > 0) {
            IERC20(usdc).forceApprove(yieldVault, treasuryAmount);
            vaultShares = IERC4626(yieldVault).deposit(treasuryAmount, address(this));
        }

        emit Finalized(true, totalRaised, totalCommitted);
    }

    function _createLockedPool(
        address quoteToken,
        uint256 projectAmount,
        uint256 quoteAmount,
        uint256 cliffEnd,
        uint256 vestEnd
    ) private returns (address poolAddress, LpLocker locker, uint256 lpAmount) {
        PairPool newPool = PairPool(
            PoolFactory(poolFactory).createPool(address(projectToken), quoteToken)
        );
        poolAddress = address(newPool);
        projectToken.forceApprove(address(newPool), projectAmount);
        IERC20(quoteToken).forceApprove(address(newPool), quoteAmount);
        bool projectIsToken0 = address(newPool.token0()) == address(projectToken);
        uint256 amount0 = projectIsToken0 ? projectAmount : quoteAmount;
        uint256 amount1 = projectIsToken0 ? quoteAmount : projectAmount;
        newPool.addLiquidity(amount0, amount1, address(this));
        lpAmount = newPool.balanceOf(address(this));
        require(lpAmount > 0, "lp zero");
        locker = new LpLocker(address(newPool), treasury, lpAmount, cliffEnd, vestEnd);
        IERC20(address(newPool)).safeTransfer(address(locker), lpAmount);
    }

    function acceptedContribution(address account) public view returns (uint256) {
        uint256 contribution = contributions[account];
        if (contribution == 0) return 0;
        if (totalCommitted <= hardCap) return contribution;
        uint256 excess = totalCommitted - hardCap;
        uint256 refundShare = (contribution * excess) / totalCommitted;
        return contribution - refundShare;
    }

    function tokenAllocation(address account) public view returns (uint256) {
        return _tokenAllocation(account);
    }

    function _tokenAllocation(address account) internal view returns (uint256) {
        if (totalCommitted == 0) return 0;
        return (contributions[account] * INVESTOR_TOKENS) / totalCommitted;
    }

    function refundDue(address account) public view returns (uint256) {
        if (refunded[account]) return 0;
        if (state == State.Failed) return contributions[account];
        if ((state == State.Success || state == State.Liquidated) && oversubscribed) {
            return contributions[account] - acceptedContribution(account);
        }
        return 0;
    }

    function refund() external nonReentrant {
        require(
            state == State.Failed || state == State.Success || state == State.Liquidated,
            "not refundable"
        );
        require(!refunded[msg.sender], "refunded");
        uint256 amount = refundDue(msg.sender);
        require(amount > 0, "no refund");
        refunded[msg.sender] = true;
        if (state != State.Failed) {
            refundLiability -= amount;
        }
        IERC20(usdc).safeTransfer(msg.sender, amount);
        emit Refunded(msg.sender, amount);
    }

    function claimTokens() external nonReentrant {
        require(state == State.Success || state == State.Liquidated, "not success");
        require(contributions[msg.sender] > 0, "no contribution");
        require(!claimed[msg.sender], "claimed");
        uint256 amount = _tokenAllocation(msg.sender);
        claimed[msg.sender] = true;
        eligibleTokens[msg.sender] += amount;
        projectToken.safeTransfer(msg.sender, amount);
        emit TokensClaimed(msg.sender, amount);
    }

    function claimFounderTokens() external nonReentrant {
        require(state == State.Success || state == State.Liquidated, "not success");
        require(msg.sender == founder, "founder only");
        uint256 amount = founderTokensUnlocked();
        require(amount > 0, block.timestamp < founderTokenCliffEnd ? "locked" : "nothing");
        founderTokensClaimed += amount;
        projectToken.safeTransfer(founder, amount);
        emit FounderTokensClaimed(amount);
    }

    function founderTokensUnlocked() public view returns (uint256) {
        if (state != State.Success && state != State.Liquidated) return 0;
        if (founderTokenCliffEnd == 0) return 0;
        if (block.timestamp < founderTokenCliffEnd) return 0;
        uint256 duration = founderTokenVestEnd - founderTokenCliffEnd;
        uint256 elapsed = block.timestamp - founderTokenCliffEnd;
        uint256 vested = elapsed >= duration
            ? FOUNDER_TOKENS
            : (FOUNDER_TOKENS * elapsed) / duration;
        return vested - founderTokensClaimed;
    }

    function openMilestoneVote(
        string calldata demoRecordingURI_,
        string calldata commitHash_,
        string calldata liveURL_,
        string calldata invoiceManifestURI_
    ) external onlyFounder {
        require(state == State.Success, "not success");
        require(nextMilestone <= MILESTONE_COUNT, "all milestones");
        require(consecutiveRejections < 2, "deadman pending");
        require(!voteOpen, "vote open");
        require(block.timestamp <= milestoneDeadline + DEADMAN_GRACE, "milestone expired");
        _requireEvidence(demoRecordingURI_, commitHash_, liveURL_, invoiceManifestURI_);

        voteId++;
        voteMilestone = nextMilestone;
        voteEnd = block.timestamp + votePeriod;
        voteOpen = true;
        votesFor = 0;
        votesAgainst = 0;
        demoRecordingURI = demoRecordingURI_;
        commitHash = commitHash_;
        liveURL = liveURL_;
        invoiceManifestURI = invoiceManifestURI_;
        milestoneProofSubmitted[voteMilestone] = true;

        emit MilestoneProposed(
            voteId,
            voteMilestone,
            msg.sender,
            demoRecordingURI_,
            commitHash_,
            liveURL_,
            invoiceManifestURI_,
            voteEnd
        );
        emit VoteOpened(voteId, voteMilestone, voteEnd);
    }

    function _requireEvidence(
        string calldata demo_,
        string calldata commit_,
        string calldata live_,
        string calldata invoice_
    ) internal pure {
        require(bytes(demo_).length > 0 && bytes(demo_).length <= 512, "demo evidence");
        require(bytes(commit_).length > 0 && bytes(commit_).length <= 512, "commit evidence");
        require(bytes(live_).length > 0 && bytes(live_).length <= 512, "live evidence");
        require(bytes(invoice_).length > 0 && bytes(invoice_).length <= 512, "invoice evidence");
    }

    function vote(bool support) external {
        require(voteOpen && block.timestamp < voteEnd, "vote closed");
        require(!_isTwabExcluded(msg.sender), "excluded voter");
        require(!hasVoted[voteId][msg.sender], "voted");
        uint256 weight = votingWeight(msg.sender);
        require(weight > 0, "no weight");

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
        bool passed = participated >= quorum && votesFor > votesAgainst;
        voteOpen = false;
        milestonePassed[voteMilestone] = passed;
        uint256 tranche = 0;

        if (passed) {
            consecutiveRejections = 0;
            milestoneProofSubmitted[voteMilestone] = false;
            uint8 passedMilestone = voteMilestone;
            if (passedMilestone == MILESTONE_COUNT) {
                nextMilestone = uint8(MILESTONE_COUNT + 1);
                milestoneDeadline = 0;
            } else {
                nextMilestone = passedMilestone + 1;
                milestoneDeadline = block.timestamp + milestoneInterval;
            }
            _ensureLiquid();
            uint256 assets = _treasuryAssets();
            uint256 remaining = MILESTONE_COUNT - passedMilestone + 1;
            tranche = assets / remaining;
            if (passedMilestone == MILESTONE_COUNT) {
                tranche = assets;
            }
            if (tranche > 0) {
                IERC20(usdc).safeTransfer(founder, tranche);
                emit TrancheReleased(passedMilestone, founder, tranche);
            }
        } else {
            consecutiveRejections += 1;
            milestoneProofSubmitted[voteMilestone] = false;
        }

        emit MilestoneFinalized(
            voteId,
            voteMilestone,
            passed,
            votesFor,
            votesAgainst,
            tranche
        );
    }

    function deadmanReason() public view returns (uint8) {
        if (state != State.Success) return 0;
        if (consecutiveRejections >= 2) return 1;
        if (
            nextMilestone <= MILESTONE_COUNT &&
            block.timestamp > milestoneDeadline + DEADMAN_GRACE &&
            !milestoneProofSubmitted[nextMilestone]
        ) {
            return 2;
        }
        return 0;
    }

    function canTriggerDeadman() external view returns (bool) {
        return deadmanReason() != 0;
    }

    function triggerDeadman() external nonReentrant {
        require(state == State.Success, "not success");
        uint8 reason = deadmanReason();
        require(reason != 0, "not triggered");
        state = State.Liquidated;
        voteOpen = false;
        voteEnd = 0;
        emit DeadmanTriggered(
            msg.sender,
            nextMilestone,
            reason == 1 ? "rejections" : "deadline"
        );
    }

    function treasuryAssets() public view returns (uint256) {
        if (state != State.Success && state != State.Liquidated) return 0;
        return _treasuryAssets();
    }

    function projectTreasury() external view returns (uint256) {
        return treasuryAssets();
    }

    function nextTranche() external view returns (uint256) {
        if (state != State.Success || nextMilestone > MILESTONE_COUNT) return 0;
        return _treasuryAssets() / (MILESTONE_COUNT - nextMilestone + 1);
    }

    function _treasuryAssets() internal view returns (uint256) {
        uint256 liquid = IERC20(usdc).balanceOf(address(this));
        uint256 assets = liquid > refundLiability ? liquid - refundLiability : 0;
        if (vaultShares > 0 && yieldVault != address(0)) {
            assets += IERC4626(yieldVault).previewRedeem(vaultShares);
        }
        return assets;
    }

    function _ensureLiquid() internal {
        uint256 shares = vaultShares;
        if (shares > 0 && yieldVault != address(0)) {
            vaultShares = 0;
            IERC4626(yieldVault).redeem(shares, address(this), address(this));
        }
    }

    function ragequit() external nonReentrant {
        require(state == State.Liquidated, "not liquidated");
        require(!_isTwabExcluded(msg.sender), "excluded");
        uint256 eligible = eligibleTokens[msg.sender];
        require(eligible > 0, "no eligible tokens");
        uint256 denominator = totalEligibleOutstanding;
        require(denominator > 0, "no supply");
        uint256 amount = projectToken.balanceOf(msg.sender);
        if (amount > eligible) amount = eligible;
        require(amount > 0, "no tokens");
        if (amount > denominator) amount = denominator;
        _ensureLiquid();
        uint256 assets = _treasuryAssets();
        require(assets > 0, "empty treasury");
        uint256 payout = (assets * amount) / denominator;
        require(payout > 0, "dust payout");
        eligibleTokens[msg.sender] = eligible - amount;
        totalEligibleOutstanding = denominator - amount;
        investorTokensBurned += amount;
        IProjectTokenBurn(address(projectToken)).burnFrom(msg.sender, amount);
        IERC20(usdc).safeTransfer(msg.sender, payout);
        emit Ragequit(msg.sender, amount, payout);
    }

    function onTokenTransfer(address from, address to, uint256 amount) external {
        require(msg.sender == address(projectToken), "token only");
        if (state != State.Success && state != State.Liquidated) return;
        if (from == to) return;
        bool fromExcluded = _isTwabExcluded(from);
        bool toExcluded = _isTwabExcluded(to);

        if (!fromExcluded) {
            uint256 fromEligible = eligibleTokens[from];
            uint256 eligibleAmount = fromEligible < amount ? fromEligible : amount;
            if (eligibleAmount > 0) {
                eligibleTokens[from] = fromEligible - eligibleAmount;
                if (toExcluded) {
                    totalEligibleOutstanding -= eligibleAmount;
                } else {
                    eligibleTokens[to] += eligibleAmount;
                }
            }
        }

        if (from != address(this) && to != address(this)) {
            if (!fromExcluded) {
                _decreaseTwab(from, amount);
            }
            if (!toExcluded) {
                _increaseTwab(to, amount);
            }
        }
    }

    function _isTwabExcluded(address account) internal view returns (bool) {
        return
            account == address(0) ||
            account == founder ||
            account == treasury ||
            account == address(this) ||
            account == pool ||
            account == address(lpLocker) ||
            account == stockPool ||
            account == address(stockLpLocker);
    }

    function _seedCheckpoint(address account) private {
        if (_twabCheckpoints[account].length == 0 && finalizeTime > 0) {
            _twabCheckpoints[account].push(
                Checkpoint({
                    timestamp: uint64(finalizeTime),
                    balance: uint192(_tokenAllocation(account)),
                    integral: 0
                })
            );
        }
    }

    function _pushCheckpoint(address account, uint256 newBalance, uint256 timestamp) private {
        Checkpoint[] storage cps = _twabCheckpoints[account];
        require(cps.length > 0, "checkpoint missing");
        require(newBalance <= type(uint192).max, "balance overflow");
        Checkpoint storage last = cps[cps.length - 1];
        if (last.timestamp == timestamp) {
            last.balance = uint192(newBalance);
            return;
        }
        uint256 integral = last.integral + uint256(last.balance) * (timestamp - last.timestamp);
        cps.push(
            Checkpoint({
                timestamp: uint64(timestamp),
                balance: uint192(newBalance),
                integral: integral
            })
        );
    }

    function _decreaseTwab(address account, uint256 amount) private {
        _seedCheckpoint(account);
        uint256 current = _twabCheckpoints[account][_twabCheckpoints[account].length - 1].balance;
        require(current >= amount, "twab balance");
        _pushCheckpoint(account, current - amount, block.timestamp);
    }

    function _increaseTwab(address account, uint256 amount) private {
        _seedCheckpoint(account);
        uint256 current = _twabCheckpoints[account][_twabCheckpoints[account].length - 1].balance;
        _pushCheckpoint(account, current + amount, block.timestamp);
    }

    function _currentTwabBalance(address account) internal view returns (uint256) {
        Checkpoint[] storage cps = _twabCheckpoints[account];
        if (cps.length == 0) return _tokenAllocation(account);
        return cps[cps.length - 1].balance;
    }

    function _integralAt(address account, uint256 timestamp) internal view returns (uint256) {
        Checkpoint[] storage cps = _twabCheckpoints[account];
        if (cps.length == 0) {
            if (finalizeTime == 0 || timestamp <= finalizeTime) return 0;
            return _tokenAllocation(account) * (timestamp - finalizeTime);
        }
        uint256 low = 0;
        uint256 high = cps.length;
        while (low < high) {
            uint256 mid = (low + high) / 2;
            if (cps[mid].timestamp <= timestamp) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }
        if (low == 0) return 0;
        Checkpoint storage cp = cps[low - 1];
        return cp.integral + uint256(cp.balance) * (timestamp - cp.timestamp);
    }

    function twab30d(address account) public view returns (uint256) {
        if (state != State.Success && state != State.Liquidated) return 0;
        if (_isTwabExcluded(account)) return 0;
        uint256 end = block.timestamp;
        if (end <= finalizeTime) return _currentTwabBalance(account);
        uint256 start = end > TWAB_WINDOW ? end - TWAB_WINDOW : 0;
        if (start < finalizeTime) start = finalizeTime;
        if (end == start) return _currentTwabBalance(account);
        uint256 integralEnd = _integralAt(account, end);
        uint256 integralStart = _integralAt(account, start);
        return (integralEnd - integralStart) / (end - start);
    }

    function votingWeight(address account) public view returns (uint256) {
        if (state != State.Success && state != State.Liquidated) return 0;
        if (_isTwabExcluded(account)) return 0;
        uint256 original = acceptedContribution(account);
        if (original == 0) return 0;
        uint256 twabTokens = twab30d(account);
        uint256 twabUSDC = (twabTokens * totalRaised) / INVESTOR_TOKENS;
        return twabUSDC < original ? twabUSDC : original;
    }

    function getClaimable(address investor) external view returns (uint256) {
        if (state != State.Success && state != State.Liquidated) return 0;
        if (contributions[investor] == 0 || claimed[investor]) return 0;
        return _tokenAllocation(investor);
    }
}
