<p align="center">
  <img src="docs/logo.svg" width="88" alt="">
</p>

<h1 align="center">zecline</h1>

<p align="center">
  <b>Shielded ZEC in. BNB tokens out.</b><br>
  Buy a Four.meme launch straight from your shielded Zcash balance.<br>
  One signature, no BNB wallet to fund first, no gas to find.
</p>

<p align="center">
  <img src="docs/app.jpg" width="100%" alt="The zecline app: an amount in ZEC, the Four.meme token it buys, and a BNB Chain address">
</p>

## How it works

1. **Sign once.** Pick a token (paste its address, or choose among the launches bought in the last hour, read straight from the chain), an amount and a BNB Chain address, then confirm one payment in [Noir Wallet](https://zknoir.com).
2. **Your ZEC becomes BNB on the way.** NEAR Intents swaps it and delivers the BNB to a deposit address that exists for your order alone.
3. **A contract buys and delivers.** `Router.fill` buys the token on [Four.meme](https://four.meme) and sends it to your address.

If the price moved too far or the order ran out of time, the BNB goes to your address instead of the token.

Nobody holds the money in between. The deposit address is computed from the order itself (token, recipient, minimum amount, fee cap, deadline, gas for the purchase), so the BNB can only go where the order says. Anyone may call `fill`; whoever does is paid back for the gas out of the order, never more than its fee cap.

## What stays private

- Your ZEC leaves the shielded pool for a one-time address. The amount shows; where it came from does not.
- zecline never passes on your Zcash address. The swap service lets anyone read the refund address of a swap, so if a swap fails, the ZEC is credited to your BNB Chain address inside NEAR Intents, for you to withdraw.
- The tokens land on an address with no funding history: nothing ties it to an exchange account or to another wallet of yours. The app can make a fresh one in the browser.
- Quotes and chain reads go straight from your browser to the swap service and to a BNB Chain node. The app's own server hears about an order only when it is time to fill it.
- The list of launches is read from the chain. Only its pictures come from Four.meme, and they are the same for every visitor: nothing about the token you type in or buy is asked there.
- The app adds no account, no cookie and no analytics.

The swap and the purchase are public, like any other: anyone can see that a token was bought with ZEC from the shielded pool, not by whom.

## Guard rails

- **A price floor.** The price may move 5% between the quote and the purchase. Past that, you get the BNB back instead of fewer tokens. The contract counts what you received itself rather than taking the launchpad's word for it.
- **Sent privately.** The purchase goes to block builders through a private channel, to keep bots from trading around it. If that channel does not answer, it is sent the usual, public way.
- **A capped fee.** Whoever fills the order keeps at most 0.0001 BNB for the gas.
- **An order you cannot lose either.** The order lives in your browser; while it runs, the app hands you a link that carries it, to follow it from any other browser. The link sits after the `#`, so it is never sent to a server.
- **A key you cannot lose by accident.** When the app makes a fresh address, it will not let you buy before you have copied its key.

## Real runs on mainnet

| Paid, shielded | Received | From payment to delivery | Transactions |
|---|---|---|---|
| 0.01 ZEC | 822,037 tokens of a launch priced in BNB | 2 min 7 s | [Zcash](https://blockchair.com/zcash/transaction/0a50d6822def94e38d8070fd09faa95c2408af572230e48973cd1834d32cdac5) · [BNB Chain](https://bscscan.com/tx/0x2c7664a0e57eb0d63c724cabf4199c700633ba6fc0d57554da9fd33750486767) |
| 0.01 ZEC | 244,187 tokens of a launch priced in USDT | 1 min 50 s | [Zcash](https://blockchair.com/zcash/transaction/7e26fa3eb925937058a4419eda272bd0d704a805bcbbc87d08b29525b07915bd) · [BNB Chain](https://bscscan.com/tx/0x8eaa3a995fddb063f48964c75686e501e7405c155e0291bb51ecb93723bd653e) |
| 0.01 ZEC | 250,809 tokens of a launch priced in BNB | 1 min 32 s | [Zcash](https://blockchair.com/zcash/transaction/db6c02ebb496cb8094a56cfa2d57386149cec06faca5d7c2db20b0bc056886e7) · [BNB Chain](https://bscscan.com/tx/0x2d4b006858fa368ded5f7c7717e72cc52877371f8a602f237aee4c551768a3a4) |
| 0.01 ZEC | 1,732,871 tokens of a launch priced in ZEC | 2 min 30 s | [Zcash](https://blockchair.com/zcash/transaction/49e989d5d8809eefe747a729430466d2874b232f642114c10849a6398e813771) · [BNB Chain](https://bscscan.com/tx/0xbdebcb998f2731a8736aa660309995e8dbf23a3655bbd79287b791892984b49b) |
| 0.01 ZEC | 238,138 tokens of a launch priced in USDT | 4 min 1 s | [Zcash](https://blockchair.com/zcash/transaction/87d7fcc5e4eff3bc0b4f85b2a47df5b21ecc95e7d15619d364940b8a41abb47c) · [BNB Chain](https://bscscan.com/tx/0xb14ffe7eb52abad7d0837a048592856c21c6434c94921ab5a0b08e69733e580b) |
| 0.01 ZEC | 418,881 tokens of a launch priced in BNB | 1 min 53 s | [Zcash](https://blockchair.com/zcash/transaction/31fb8c373281a76ec6ae2bde377f71fd8ebcd544f5f65e160f74a7cae556d175) · [BNB Chain](https://bscscan.com/tx/0x0b68817ef5d15148d2e2d84f8d70c9a9fc654b3beae2f68dcfa7b8cb7ada8701) |

Two minutes when the next Zcash block comes quickly, more when it does not: most of the wait is Zcash confirming the payment. Latest runs first. The first three went through the router below, the others through its earlier versions.

## Run it

```sh
pnpm install
pnpm build   # compiles the contracts
pnpm sim     # plays orders against live BNB Chain state, sends nothing

cd web
pnpm install
cp .env.example .env.local   # router address and relayer key
pnpm dev
```

A few more commands at the root. `deploy:router` and `try:router` only estimate until you add `--send`, and take `--testnet`.

```sh
pnpm quote <bnb address> [zec]   # ZEC to BNB quote, creates nothing
pnpm deploy:router               # deploys the router
pnpm try:router <router>         # one order by hand, without the ZEC leg
pnpm verify:router <router> <tx> # checks the source rebuilds a deployment, for a block explorer
```

Four.meme is not on testnet, so there the router is deployed against a stand-in that sells its own token.

## Where things are

| | |
|---|---|
| `contracts/Router.sol` | everything that runs on chain, about a hundred and fifty lines |
| `web/` | the app: one page, one server route that sends `fill` |
| `scripts/`, `lib/`, `test/` | deploy, try and simulate |

## Status

- Router on BNB Chain: [`0x333f510526102fbaefb9f500f2b8fae3febc66f9`](https://bscscan.com/address/0x333f510526102fbaefb9f500f2b8fae3febc66f9#code).
- Not audited. Small amounts only.
- Launches still on their curve, whether priced in BNB or in another asset such as USDT or ZEC.

MIT license.
