// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IFourMeme {
    function buyTokenAMAP(address token, address to, uint256 funds, uint256 minAmount) external payable;
}

interface IHelper {
    function getTokenInfo(address token)
        external
        view
        returns (uint256, address, address quote, uint256, uint256, uint256, uint256, uint256, uint256, uint256, uint256, bool);

    function buyWithEth(uint256 origin, address token, address to, uint256 funds, uint256 minAmount) external payable;
}

interface IERC20 {
    function balanceOf(address owner) external view returns (uint256);
    function transfer(address to, uint256 value) external returns (bool);
}

struct Order {
    address token;
    address recipient;
    uint256 minOut;
    uint256 maxFee;
    uint64 deadline;
    /// Gas the buy must be given.
    uint64 buyGas;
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
/// calls `fill` can only do what the order says: buy `token` for `recipient`
/// on Four.meme, or hand the BNB to `recipient` when the buy fails or the
/// order expired.
contract Router {
    IFourMeme public immutable fourMeme;
    IHelper public immutable helper;
    bool private busy;
    // What a fill spends between checking its gas and starting the buy, with room to spare.
    uint256 private constant SPARE = 10_000;

    event Filled(bytes32 indexed id, address indexed token, address indexed recipient, uint256 spent);
    event Refunded(bytes32 indexed id, address indexed recipient, uint256 amount);

    error Empty();
    error FeeTooHigh();
    error OutOfGas();
    error Reentered();
    error SendFailed();
    error TooFew();

    constructor(IFourMeme fourMeme_, IHelper helper_) {
        fourMeme = fourMeme_;
        helper = helper_;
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
            // The buy runs with the gas its order asks for, or not at all. Given less, it
            // could fail deep inside the launchpad and pass for a buy that was refused.
            if (gasleft() < (uint256(o.buyGas) * 64) / 63 + SPARE) revert OutOfGas();
            try this.buy{gas: o.buyGas}(o, amount) {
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

    /// The buy on its own, so that it can be undone as a whole. Counts what the
    /// recipient received instead of taking the launchpad's word for it.
    function buy(Order calldata o, uint256 amount) external returns (uint256 got) {
        require(msg.sender == address(this));
        (,, address quote,,,,,,,,,) = helper.getTokenInfo(o.token);
        uint256 had = IERC20(o.token).balanceOf(o.recipient);

        if (quote == address(0)) {
            fourMeme.buyTokenAMAP{value: amount}(o.token, o.recipient, amount, o.minOut);
        } else {
            // Launches priced in another asset: the helper swaps the BNB first,
            // and hands back what it could not spend in that asset.
            uint256 kept = IERC20(quote).balanceOf(address(this));
            helper.buyWithEth{value: amount}(0, o.token, o.recipient, amount, o.minOut);
            uint256 change = IERC20(quote).balanceOf(address(this)) - kept;
            if (change > 0) {
                (bool ok, bytes memory ret) = quote.call(abi.encodeCall(IERC20.transfer, (o.recipient, change)));
                require(ok && (ret.length == 0 || abi.decode(ret, (bool))));
            }
        }

        got = IERC20(o.token).balanceOf(o.recipient) - had;
        if (got < o.minOut) revert TooFew();
    }

    function _send(address to, uint256 value) private {
        if (value == 0) return;
        (bool ok,) = to.call{value: value}("");
        if (!ok) revert SendFailed();
    }

    receive() external payable {}
}
