// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Script, console2} from "forge-std/Script.sol";

import {PairFactory} from "../src/PairFactory.sol";
import {PoolFactory} from "../src/PoolFactory.sol";
import {ProjectRaise} from "../src/ProjectRaise.sol";

contract Deploy is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address treasury = vm.envOr("TREASURY", vm.addr(pk));

        vm.startBroadcast(pk);
        PoolFactory poolFactory = new PoolFactory(vm.envOr("B20_POLICY_REGISTRY", address(0)));
        ProjectRaise implementation = new ProjectRaise();
        PairFactory factory = new PairFactory(address(implementation), address(poolFactory), treasury);
        vm.stopBroadcast();

        console2.log("POOL_FACTORY", address(poolFactory));
        console2.log("RAISE_IMPLEMENTATION", address(implementation));
        console2.log("PAIR_FACTORY", address(factory));
        console2.log("MOCK_STOCK", address(factory.stockToken()));
        console2.log("TREASURY", treasury);
    }
}
