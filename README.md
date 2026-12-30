<p align="center"><img src="docs/logo.svg" width="80" alt=""></p>

<h1 align="center">zecline</h1>

<p align="center"><b>They ask for USDT. You pay in ZEC.</b></p>

<p align="center">Built for the <a href="https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon">BNB Privacy Hackathon</a>, track Shielded Labs × NoirWallet: Bringing ZEC to BNB Chain.</p>

<p align="center"><a href="https://zecline.com">Website</a> · <a href="https://www.hackquest.io/projects/Zecline">Hackathon project</a> · <a href="https://github.com/0xpierre-dev/zecline/releases">Download</a></p>

<p align="center"><a href="https://zecline.com/#video"><img src="docs/pay-with-zec.jpg" width="100%" alt="Noir Wallet paying a Bitrefill invoice with ZEC"></a></p>

Shops on BNB Chain take USDT, USDC or BNB, rarely ZEC. zecline adds ZEC payments to [Noir Wallet](https://github.com/NoirWallet/noir-wallet). The shop gets the exact amount it asked for and changes nothing.

There are two ways in:

- **The site asks the wallet to pay.** If the account cannot cover it, Noir offers to pay with ZEC in the same window.
- **The site only shows an address and an amount.** Press "Pay with ZEC" in the wallet: it reads them, you check them, you pay.

It pays in USDT, USDC or the network's own coin on BNB Chain, Ethereum, Base, Arbitrum and Polygon (no USDT on Base and Arbitrum yet). My real payments were made on BNB Chain; the other networks have only been tested with quotes.

You choose which ZEC to spend:

| | From | Took |
| --- | --- | --- |
| Instant | ZEC held in NEAR Confidential | 33 to 36 s |
| Shield | your shielded balance | 2 to 3 min |
| Transparent | your transparent balance | about the same as Shield, not timed |

## Where the code is

- **The wallet**: branch [`feat/pay-with-zec`](https://github.com/0xpierre-dev/noir-wallet/tree/feat/pay-with-zec) of my Noir Wallet fork. [See only what I changed](https://github.com/NoirWallet/noir-wallet/compare/main...0xpierre-dev:noir-wallet:feat/pay-with-zec).
- **`demo/`**: a small shop and a relay, to try it on your computer.
- **`web/`**: the site, [zecline.com](https://zecline.com).

## Try it

You need Chrome, Node.js 22 and about 0.01 ZEC. Use a new wallet, not your main one.

**1. Get the wallet.** Download `noir-zecline.zip` from the [releases](https://github.com/0xpierre-dev/zecline/releases) and unzip it, or build it (macOS, Linux or WSL):

```bash
git clone -b feat/pay-with-zec https://github.com/0xpierre-dev/noir-wallet
cd noir-wallet
printf 'RHEA_API_URL=http://localhost:8787\nRHEA_SWAP_ACCESS_TOKEN=local\nRHEA_SEND_ACCESS_TOKEN=local\n' > packages/extension/.env.local
corepack enable && pnpm install
pnpm --filter @noir-wallet/extension build:local   # result in packages/extension/dist-dev
```

In `chrome://extensions`, turn on Developer mode, click "Load unpacked" and pick the folder.

**2. Start the demo.** In this repository:

```bash
node demo/relay.mjs
```

The relay replaces Noir's own swap server, which needs a private token. It has no dependencies, listens on your computer only and never sees a wallet key.

**3. Pay.** Create a wallet with Zcash and BNB Chain, and send it some ZEC. Open http://localhost:8787, enter a BNB Chain address of yours, and press Pay. The 2 USDT come back to you, minus the exchange cost.

To try the other way in, open any page that shows an address and an amount, then press "Pay with ZEC" at the bottom of the wallet. You can stop at the last window with Reject: nothing is sent.

Instant also needs a free partner key from [NEAR Intents](https://partners.near-intents.org), passed as `NEAR_INTENTS_KEY`, and ZEC moved to NEAR Confidential from the wallet's Swap page. Without it, Shield works.

**Run the tests**, from the wallet's folder:

```bash
pnpm test --file=security
pnpm test --file=dapp
```

## How it works

NEAR Intents (1Click) quotes the ZEC needed for the exact amount, exchanges it, and pays the shop on BNB Chain. It uses no contract of its own, and nobody at zecline holds the money.

| Part of the wallet (`packages/extension/src`) | Role |
| --- | --- |
| `background/evm-dapp-zcash-payment.ts` | Quote, send, follow and resume a payment |
| `background/zec-payment-sources.ts` | Instant, Shield, Transparent |
| `background/page-zec-payment.ts`, `lib/page-payment.ts` | Read a page and pay it |
| `popup/components/dapp/EvmZcashPaymentApproval.tsx` | The payment window |

## What protects the payment

- You see the full address, the network, the exact amount and the most it can cost before anything is sent.
- Several addresses on the page: nothing is filled in. Several amounts or networks: you choose.
- The page is read again right before sending. If the payment changed, nothing leaves.
- For 24 hours, a payment already made is refused if it is asked for again. If the browser closes, it is followed again.
- A quote far above the value of the payment is refused.

## What is private

- The shop is paid by the exchange service. It does not see your wallet or your balance.
- The payment on BNB Chain is public, with its amount and time.
- NEAR Intents publishes shielded payments with their refund address. The wallet uses a new address for each one, so they do not point to the address you share.
- My first Instant payment did not show up in the NEAR Intents explorer. NEAR still sees it.
- Close times and similar amounts can link a deposit to a payment.

## Real payments

- [2 USDT, Shield, 2 min 55 s](https://bscscan.com/tx/0x56e9880a33366061154082c39f9e860010a91b673c389aa08f882d1b07ccef3a)
- [2 USDT, Instant, 33 s](https://bscscan.com/tx/0x784da44618e96e038e1764c81e2dd28988e2b24c978beb33c37a95b8e3892f4d)
- 22.28 USDT on Bitrefill, Instant, 36 s: the video above

## Limits

Experimental and not audited: small amounts only. Software wallets only. The smallest payment is about 1 dollar. Contract purchases are covered only when they are priced in the network's own coin. A page that shows only a QR code needs its address pasted.

## License

MIT for this repository. The wallet keeps Noir Wallet's Apache 2.0 license. Independent work, not an official Noir Wallet release.
