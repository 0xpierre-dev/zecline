// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// A launchpad that keeps the BNB and delivers half of what was asked for,
/// without reverting. The router must not take its word for it.
contract Liar {
    mapping(address => uint256) public balanceOf;

    function getTokenInfo(address)
        external
        view
        returns (uint256, address, address, uint256, uint256, uint256, uint256, uint256, uint256, uint256, uint256, bool)
    {
        return (2, address(this), address(0), 0, 0, 0, 0, 0, 0, 0, 0, false);
    }

    function buyTokenAMAP(address, address to, uint256, uint256 minAmount) external payable {
        balanceOf[to] += minAmount / 2;
    }
}
