// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// Stands in for Four.meme on a test network: sells its own token at a fixed rate.
contract MockFourMeme {
    uint256 public constant RATE = 1_000_000;
    mapping(address => uint256) public balanceOf;

    function buyTokenAMAP(address, address to, uint256 funds, uint256 minAmount) external payable {
        require(msg.value == funds, "funds");
        uint256 out = funds * RATE;
        require(out >= minAmount, "slippage");
        balanceOf[to] += out;
    }
}
