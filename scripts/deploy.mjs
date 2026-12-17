import { readFileSync } from 'node:fs';
import { createPublicClient, createWalletClient, encodeDeployData, formatEther, formatGwei, http, zeroHash } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { bsc } from 'viem/chains';
import { compile } from './compile.mjs';
import { depositAddress } from '../lib/order.mjs';

const FOUR_MEME = '0x5c952063c7fc8610FFDB798152D69F0B9550762b';
const send = process.argv.includes('--send');

function deployer() {
  const key = process.env.DEPLOYER_KEY?.trim();
  if (!key) return null;
  try {
    return privateKeyToAccount(key.startsWith('0x') ? key : `0x${key}`);
  } catch {
    throw new Error('DEPLOYER_KEY is not a private key');
  }
}

const { Router, Receiver } = compile();
// The app derives deposit addresses from the Receiver code it was built with.
if (!readFileSync('web/src/lib/generated.ts', 'utf8').includes(Receiver.bytecode))
  throw new Error('web/src/lib/generated.ts is stale: run `pnpm build` first');

const transport = http(process.env.BSC_RPC || 'https://bsc-rpc.publicnode.com');
const client = createPublicClient({ chain: bsc, transport });
if ((await client.getChainId()) !== bsc.id) throw new Error('BSC_RPC is not BNB Chain mainnet');

const account = deployer();
const data = encodeDeployData({ abi: Router.abi, bytecode: Router.bytecode, args: [FOUR_MEME] });
const [gas, gasPrice] = await Promise.all([
  client.estimateGas({ account: account?.address ?? '0x000000000000000000000000000000000000dEaD', data }),
  client.getGasPrice(),
]);
const cost = gas * gasPrice;
console.log(`Router: ${gas} gas at ${formatGwei(gasPrice)} gwei, about ${formatEther(cost)} BNB`);

if (!account) {
  console.log('No DEPLOYER_KEY set: nothing sent.');
} else {
  const balance = await client.getBalance({ address: account.address });
  console.log(`Deployer ${account.address} holds ${formatEther(balance)} BNB`);
  if (!send) {
    console.log('Dry run: add --send to deploy.');
  } else {
    if (balance < cost * 2n) throw new Error(`Fund the deployer with at least ${formatEther(cost * 2n)} BNB`);
    const wallet = createWalletClient({ account, chain: bsc, transport });
    const hash = await wallet.sendTransaction({ data, gas: (gas * 12n) / 10n });
    console.log(`Sent ${hash}, waiting…`);
    const receipt = await client.waitForTransactionReceipt({ hash, confirmations: 3 });
    const router = receipt.contractAddress;
    if (receipt.status !== 'success' || !router) throw new Error(`Deployment failed: ${hash}`);

    // The live contract and the off-chain derivation must agree on where an order's BNB goes.
    const order = { token: FOUR_MEME, recipient: account.address, minOut: 1n, maxFee: 1n, deadline: 1n, salt: zeroHash };
    const live = await client.readContract({
      address: router,
      abi: Router.abi,
      functionName: 'depositAddress',
      args: [order],
    });
    if (live !== depositAddress(router, Receiver.bytecode, order))
      throw new Error(`Router ${router} derives another deposit address: do not use it`);

    console.log(`Router deployed at ${router}`);
    console.log(`Set NEXT_PUBLIC_ROUTER=${router} in web/.env.local`);
  }
}
