import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import {
  createWalletClient,
  formatEther,
  isAddress,
  parseAbi,
  parseEther,
  parseEventLogs,
  toHex,
} from 'viem';
import { compile } from './compile.mjs';
import { chain, client, signer, testnet, transport } from './network.mjs';
import { depositAddress } from '../lib/order.mjs';

// One order by hand, without the ZEC leg: pay a deposit address, call fill, read what happened.
const SAVED = 'out/try-order.json';
const has = (name) => process.argv.includes(`--${name}`);
const option = (name) => (has(name) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : undefined);

const router = process.argv[2];
if (!router || !isAddress(router))
  throw new Error('usage: pnpm try:router <router> [--testnet] [--token <address>] [--value 0.001] [--gas 1500000] [--refund] [--saved] [--send | --pay-only | --resume]');
const account = signer();
if (!account) throw new Error('Set DEPLOYER_KEY in .env');

const { Router, Receiver } = compile();
const fourMeme = await client.readContract({ address: router, abi: Router.abi, functionName: 'fourMeme' });
const value = parseEther(option('value') ?? '0.001');
const fee = value / 100n;

let order;
// --saved pays and fills the order already in the file; --resume only fills it.
if (has('resume') || has('saved')) {
  const saved = JSON.parse(readFileSync(SAVED, 'utf8'));
  order = { ...saved, minOut: BigInt(saved.minOut), maxFee: BigInt(saved.maxFee), deadline: BigInt(saved.deadline), buyGas: BigInt(saved.buyGas) };
} else {
  // On a test network the stand-in for Four.meme is its own token.
  const token = option('token') ?? (testnet ? fourMeme : undefined);
  if (!token || !isAddress(token)) throw new Error('Give a Four.meme token with --token');
  order = {
    token,
    recipient: account.address,
    // An impossible minimum forces the refund path.
    minOut: has('refund') ? 2n ** 255n : 1n,
    maxFee: fee,
    deadline: BigInt(Math.floor(Date.now() / 1000) + 3600),
    buyGas: BigInt(option('gas') ?? 1_500_000),
    salt: toHex(randomBytes(32)),
  };
}

const deposit = depositAddress(router, Receiver.bytecode, order);
const live = await client.readContract({ address: router, abi: Router.abi, functionName: 'depositAddress', args: [order] });
if (live !== deposit) throw new Error('The router derives another deposit address');
console.log(`${chain.name}: ${formatEther(value)} BNB to ${deposit}, then fill`);

const erc20 = parseAbi(['function balanceOf(address) view returns (uint256)']);
const held = () =>
  client.readContract({ address: order.token, abi: erc20, functionName: 'balanceOf', args: [order.recipient] });

if (!has('send') && !has('pay-only') && !has('resume')) {
  // The same fill, with the deposit funded for this one call only.
  await client.simulateContract({
    account: account.address,
    address: router,
    abi: Router.abi,
    functionName: 'fill',
    args: [order, fee],
    stateOverride: [{ address: deposit, balance: value }],
  });
  // The fill never reverts on a failed buy, so run the router's own buy step to see which way it would go.
  const got = await client
    .simulateContract({
      account: router,
      address: router,
      abi: Router.abi,
      functionName: 'buy',
      args: [order, value - fee],
      stateOverride: [{ address: router, balance: value }],
    })
    .then((r) => r.result, () => null);
  console.log(`Dry run: the fill would ${got ? `buy ${got} units` : 'refund'}. Add --send to do it.`);
} else {
  const wallet = createWalletClient({ account, chain, transport });
  if (!has('resume')) {
    // Without the order the deposit cannot be claimed: keep it before paying.
    if (!has('saved')) {
      mkdirSync('out', { recursive: true });
      writeFileSync(SAVED, JSON.stringify(order, (_, v) => (typeof v === 'bigint' ? v.toString() : v), 2));
    }
    const paid = await wallet.sendTransaction({ to: deposit, value });
    console.log(`Paid ${paid}, waiting…`);
    await client.waitForTransactionReceipt({ hash: paid, confirmations: 3 });
  }
  // Leaves the fill to someone else, the app's relayer for one.
  if (has('pay-only')) {
    console.log(`Deposit is in. The order is in ${SAVED}.`);
    process.exit(0);
  }

  const before = await held();
  const call = { account, address: router, abi: Router.abi, functionName: 'fill', args: [order, fee] };
  const hash = await wallet.writeContract({ ...call, gas: ((await client.estimateContractGas(call)) * 11n) / 10n });
  console.log(`Fill ${hash}, waiting…`);
  const receipt = await client.waitForTransactionReceipt({ hash, confirmations: 3 });
  if (receipt.status !== 'success') throw new Error(`The fill reverted: retry with --resume`);

  const [event] = parseEventLogs({ abi: Router.abi, logs: receipt.logs });
  if (event?.eventName === 'Filled')
    console.log(`Bought ${(await held()) - before} units for ${formatEther(event.args.spent)} BNB`);
  else if (event?.eventName === 'Refunded') console.log(`Refunded ${formatEther(event.args.amount)} BNB`);
  else throw new Error('The fill emitted nothing known');
}
