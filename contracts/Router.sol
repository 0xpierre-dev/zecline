// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IFourMeme {
    function buyTokenAMAP(address token, address to, uint256 funds, uint256 minAmount) external payable;
}

struct Order {
    address token;
    address recipient;
    uint256 minOut;
    uint256 maxFee;
    uint64 deadline;
    bytes32 salt;
}

/// Holds the BNB of one order until the router collects it.
contract Receiver {
    address private immutable router;

    constructor() {
        router = msg.sender;
        sweep();
    }

    function sweep() public {
        require(msg.sender == router);
        (bool ok,) = router.call{value: address(this).balance}("");
        require(ok);
    }

    receive() external payable {}
}

/// Each order has its own deposit address, derived from its terms. Whoever
/// calls `fill` can only do what the order says: buy `token` for `recipient`,
/// or hand the BNB to `recipient` when the buy fails or the order expired.
contract Router {
    IFourMeme public immutable fourMeme;
    bool private busy;

    event Filled(bytes32 indexed id, address indexed token, address indexed recipient, uint256 spent);
    event Refunded(bytes32 indexed id, address indexed recipient, uint256 amount);

    error Empty();
    error FeeTooHigh();
    error Reentered();
    error SendFailed();

    constructor(IFourMeme fourMeme_) {
        fourMeme = fourMeme_;
    }

    function orderId(Order calldata o) public pure returns (bytes32) {
        return keccak256(abi.encode(o));
    }

    function depositAddress(Order calldata o) public view returns (address) {
        bytes32 h = keccak256(
            abi.encodePacked(bytes1(0xff), address(this), orderId(o), keccak256(type(Receiver).creationCode))
        );
        return address(uint160(uint256(h)));
    }

    function fill(Order calldata o, uint256 fee) external {
        if (busy) revert Reentered();
        busy = true;

        bytes32 id = orderId(o);
        address payable deposit = payable(depositAddress(o));
        uint256 before = address(this).balance;
        if (deposit.code.length == 0) new Receiver{salt: id}();
        else Receiver(deposit).sweep();
        uint256 amount = address(this).balance - before;

        if (amount == 0) revert Empty();
        if (fee > o.maxFee || fee > amount) revert FeeTooHigh();
        amount -= fee;

        bool bought;
        if (block.timestamp <= o.deadline) {
            try fourMeme.buyTokenAMAP{value: amount}(o.token, o.recipient, amount, o.minOut) {
                bought = true;
            } catch {}
        }

        // Whatever was not spent goes to the recipient: all of it on a refund,
        // the change when the launchpad returns some.
        uint256 left = address(this).balance - before - fee;
        _send(o.recipient, left);
        if (bought) emit Filled(id, o.token, o.recipient, amount - left);
        else emit Refunded(id, o.recipient, left);
        _send(msg.sender, fee);

        busy = false;
    }

    function _send(address to, uint256 value) private {
        if (value == 0) return;
        (bool ok,) = to.call{value: value}("");
        if (!ok) revert SendFailed();
    }

    receive() external payable {}
}
