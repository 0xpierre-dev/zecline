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

It pays in USDT, USDC or the network's own coin on BNB Chain, Ethereum, Base, Arbitrum and Polygon (no USDT on Base and Arbitrum yet). My real payments were made on BNB Chain, Ethereum and Base; Arbitrum and Polygon have only been tested with quotes.

You choose which ZEC to spend:

| | From | Took |
| --- | --- | --- |
| Instant | ZEC held in NEAR Confidential | 16 to 44 s |
| Shield | your shielded balance | 2 to 3 min |
| Transparent | your transparent balance | about the same as Shield, not timed |

## Where the code is

- **The wallet**: branch [`feat/pay-with-zec`](https://github.com/0xpierre-dev/noir-wallet/tree/feat/pay-with-zec) of my Noir Wallet fork. It is [proposed to Noir Wallet](https://github.com/NoirWallet/noir-wallet/pull/399), at their team's request. The test build adds [one commit](https://github.com/0xpierre-dev/noir-wallet/tree/zecline-test-build), which shows the payment window to wallets without ZEC.
- **`web/`**: the site, [zecline.com](https://zecline.com), with the demo shop and its relay.
- **`demo/`**: the same relay, to run on your computer.

## Try it

You need Chrome, nothing else. It takes about three minutes.

**1. Get the wallet.** Download `noir-zecline.zip` from the [latest release](https://github.com/0xpierre-dev/zecline/releases/latest) and unzip it. In `chrome://extensions`, turn on Developer mode, click "Load unpacked" and pick the folder.

**2. Create a wallet.** A new one, never your main one. Leave Zcash and Ethereum & EVM checked.

**3. Pay.** Open the demo shop, [zecline.com/shop](https://zecline.com/shop), press Pay and accept the connection. The wallet offers ZEC, with a live quote.

- **Without ZEC**, the window opens and says how much the payment takes.
- **With about 0.01 ZEC** in the wallet, you can pay for real. The 2 USDT go to your own BNB Chain address, so you only lose the exchange cost.

To try the other way in, open any page that shows an address and an amount, then press "Pay with ZEC" at the bottom of the wallet. You can stop at the last window with Reject: nothing is sent.

This build gets its quotes through [a small relay](web/src/app/relay/%5B...path%5D/route.ts) on zecline.com, in place of Noir's own swap server, which needs a private token. The relay sees the quotes, with their addresses and amounts, and saves nothing. It never sees a wallet key.

### Run everything yourself

To avoid my relay, or to try Instant, use `noir-zecline-local.zip` from the same release and start the relay on your computer, with Node.js 22:

```bash
node demo/relay.mjs
```

It has no dependencies and serves the shop at http://localhost:8787. Instant also needs a free partner key from [NEAR Intents](https://partners.near-intents.org), passed as `NEAR_INTENTS_KEY`, and ZEC moved to NEAR Confidential from the wallet's Swap page.

To build the wallet instead of downloading it (macOS, Linux or WSL):

```bash
git clone -b feat/pay-with-zec https://github.com/0xpierre-dev/noir-wallet
cd noir-wallet
printf 'RHEA_API_URL=http://localhost:8787\nRHEA_SWAP_ACCESS_TOKEN=local\nRHEA_SEND_ACCESS_TOKEN=local\n' > packages/extension/.env.local
corepack enable && pnpm install
pnpm --filter @noir-wallet/extension build:local   # result in packages/extension/dist-dev
```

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
- An invoice paid from a page is refused for 24 hours. If a site never got the answer to its payment, asking again shows it as already paid.
- If the browser closes, the payment is found and followed again.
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
- 0.010656 ETH on Njalla, paid on Ethereum, Instant, 44 s: [on zecline.com](https://zecline.com/#njalla)
- 10 USDC on Venice, paid on Base, Instant, 16 s: [on zecline.com](https://zecline.com/#venice)

## Limits

Experimental and not audited: small amounts only. Software wallets only. The smallest payment is about 1 dollar. Contract purchases are covered only when they are priced in the network's own coin. A page that shows only a QR code needs its address pasted.

## License

MIT for this repository. The wallet keeps Noir Wallet's Apache 2.0 license. Independent work, not an official Noir Wallet release.
