// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Script, console2} from "forge-std/Script.sol";

import {ComplianceAdapterStub} from "../src/ComplianceAdapterStub.sol";
import {MockUSDC} from "../src/MockUSDC.sol";
import {PairFactory} from "../src/PairFactory.sol";
import {PoolFactory} from "../src/PoolFactory.sol";
import {ProjectRaise} from "../src/ProjectRaise.sol";
import {TestnetPolicyRegistry} from "../src/TestnetPolicyRegistry.sol";

contract Deploy is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address treasury = vm.envOr("TREASURY", vm.addr(pk));
        address usdc = vm.envOr("USDC", address(0));
        address yieldVault = vm.envOr("YIELD_VAULT", address(0));
        address compliance = vm.envOr("COMPLIANCE_ADAPTER", address(0));

        vm.startBroadcast(pk);
        if (usdc == address(0)) {
            usdc = address(new MockUSDC());
        }
        if (compliance == address(0)) {
            compliance = address(new ComplianceAdapterStub());
        }
        TestnetPolicyRegistry policyRegistry = new TestnetPolicyRegistry();
        PoolFactory poolFactory = new PoolFactory(address(policyRegistry));
        ProjectRaise implementation = new ProjectRaise();
        PairFactory factory = new PairFactory(
            address(implementation),
            address(poolFactory),
            treasury,
            usdc,
            yieldVault,
            compliance
        );
        vm.stopBroadcast();

        console2.log("USDC", usdc);
        console2.log("STOCK_TOKEN", address(factory.stockToken()));
        console2.log("POLICY_REGISTRY", address(policyRegistry));
        console2.log("POOL_FACTORY", address(poolFactory));
        console2.log("RAISE_IMPLEMENTATION", address(implementation));
        console2.log("PAIR_FACTORY", address(factory));
        console2.log("COMPLIANCE_ADAPTER", compliance);
        console2.log("YIELD_VAULT", yieldVault);
        console2.log("TREASURY", treasury);
    }
}
