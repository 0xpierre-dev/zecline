// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "../contracts/Router.sol";

/// Runs one order inside a single eth_call against live chain state.
contract Harness {
    struct Result {
        address router;
        address deposit;
        uint256 tokens;
        uint256 recipientBnb;
        uint256 relayerBnb;
        uint256 routerBnb;
        // In the asset the launch is priced in, when that is not BNB.
        uint256 routerQuote;
        uint256 recipientQuote;
    }

    function run(IFourMeme fourMeme, IHelper helper, Order calldata o, uint256 fee, uint256 gasLimit)
        external
        payable
        returns (Result memory r)
    {
        Router router = new Router(fourMeme, helper);
        r.router = address(router);
        r.deposit = router.depositAddress(o);
        (bool ok,) = r.deposit.call{value: msg.value}("");
        require(ok);

        (,, address quote,,,,,,,,,) = helper.getTokenInfo(o.token);
        uint256 r0 = o.recipient.balance;
        uint256 s0 = address(this).balance;
        uint256 q0 = quote == address(0) ? 0 : IERC20(quote).balanceOf(o.recipient);
        if (gasLimit == 0) router.fill(o, fee);
        else router.fill{gas: gasLimit}(o, fee);

        r.tokens = IERC20(o.token).balanceOf(o.recipient);
        r.recipientBnb = o.recipient.balance - r0;
        r.relayerBnb = address(this).balance - s0;
        r.routerBnb = address(router).balance;
        if (quote != address(0)) {
            r.routerQuote = IERC20(quote).balanceOf(address(router));
            r.recipientQuote = IERC20(quote).balanceOf(o.recipient) - q0;
        }
    }

    receive() external payable {}
}
