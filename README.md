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
```

`pnpm sim` needs no key and sends no transaction. Set `BSC_RPC` to use
another endpoint and `TOKEN` to try another Four.meme token.

## Status

Contracts and simulation only. Not deployed, not audited.
