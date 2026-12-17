// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "../contracts/Router.sol";

interface IERC20 {
    function balanceOf(address) external view returns (uint256);
}

/// Runs one order inside a single eth_call against live chain state.
contract Harness {
    function run(IFourMeme fourMeme, Order calldata o, uint256 fee)
        external
        payable
        returns (address router_, address deposit, uint256 tokens, uint256 recipientBnb, uint256 relayerBnb, uint256 routerBnb)
    {
        Router router = new Router(fourMeme);
        router_ = address(router);
        deposit = router.depositAddress(o);
        (bool ok,) = deposit.call{value: msg.value}("");
        require(ok);

        uint256 r0 = o.recipient.balance;
        uint256 s0 = address(this).balance;
        router.fill(o, fee);

        tokens = IERC20(o.token).balanceOf(o.recipient);
        recipientBnb = o.recipient.balance - r0;
        relayerBnb = address(this).balance - s0;
        routerBnb = address(router).balance;
    }

    receive() external payable {}
}
