# zecline

Buy a BNB Chain token straight from shielded ZEC: one signature in a Zcash
wallet, no funded BNB wallet, no gas.

The ZEC is swapped to BNB and lands on a deposit address derived from the
order (token, recipient, minimum out, fee cap, deadline). Anyone can then
call `Router.fill`, which buys the token for the recipient on Four.meme. If
the buy fails or the order expired, the BNB goes to the recipient instead.

## Run

```sh
pnpm install
pnpm build   # compiles contracts to out/
pnpm sim     # runs orders against BNB Chain mainnet state, read-only
pnpm quote <bnb address> [zec]   # dry ZEC -> BNB quote, creates nothing

pnpm deploy:router          # estimates the cost, sends nothing
pnpm deploy:router --send   # deploys with DEPLOYER_KEY from .env
pnpm try:router <router>    # one order by hand, dry until --send
```

Add `--testnet` to both for BNB Chain testnet. Four.meme is not there, so
the router is deployed against a stand-in that sells its own token.

`pnpm sim` needs no key and sends no transaction. Set `BSC_RPC` to use
another endpoint and `TOKEN` to try another Four.meme token.

## Web app

```sh
cd web
pnpm install
pnpm dev
```

A single page: pick a token, an amount and a BNB Chain address, sign once in
Noir Wallet. Quotes and chain reads go straight from the browser; the only
server route is `/api/fill`, which sends `Router.fill` and can do nothing
else with an order. Copy `web/.env.example` to `web/.env.local` to set the
router address and the relayer key.

## Status

Router on BNB Chain: `0xd4c464da6c5104019f5433b06ead07e7d2fddd0c`. Not audited.
