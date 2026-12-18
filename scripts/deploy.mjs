import { readFileSync } from 'node:fs';
import { createWalletClient, encodeDeployData, formatEther, formatGwei, zeroHash } from 'viem';
import { compile } from './compile.mjs';
import { chain, client, signer, testnet, transport } from './network.mjs';
import { depositAddress } from '../lib/order.mjs';

const FOUR_MEME = '0x5c952063c7fc8610FFDB798152D69F0B9550762b';
const HELPER = '0xF251F83e40a78868FcfA3FA4599Dad6494E46034';
const send = process.argv.includes('--send');

const { Router, Receiver, MockFourMeme } = compile(testnet ? ['contracts', 'test'] : ['contracts']);
// The app derives deposit addresses from the Receiver code it was built with.
if (!readFileSync('web/src/lib/generated.ts', 'utf8').includes(Receiver.bytecode))
  throw new Error('web/src/lib/generated.ts is stale: run `pnpm build` first');

const account = signer();
const from = account?.address ?? '0x000000000000000000000000000000000000dEaD';
const routerData = (fourMeme, helper) =>
  encodeDeployData({ abi: Router.abi, bytecode: Router.bytecode, args: [fourMeme, helper] });
// Four.meme only exists on mainnet: a test network gets a stand-in.
const mockData = testnet ? encodeDeployData({ abi: MockFourMeme.abi, bytecode: MockFourMeme.bytecode }) : null;

let gas = await client.estimateGas({ account: from, data: routerData(FOUR_MEME, HELPER) });
if (mockData) gas += await client.estimateGas({ account: from, data: mockData });
const gasPrice = await client.getGasPrice();
const cost = gas * gasPrice;
console.log(`${chain.name}: ${gas} gas at ${formatGwei(gasPrice)} gwei, about ${formatEther(cost)} BNB`);

if (!account) {
  console.log('No DEPLOYER_KEY set: nothing sent.');
} else {
  const balance = await client.getBalance({ address: account.address });
  console.log(`Deployer ${account.address} holds ${formatEther(balance)} BNB`);
  if (!send) {
    console.log('Dry run: add --send to deploy.');
  } else {
    if (balance < cost * 2n) throw new Error(`Fund the deployer with at least ${formatEther(cost * 2n)} BNB`);
    const wallet = createWalletClient({ account, chain, transport });
    const create = async (data) => {
      const limit = await client.estimateGas({ account: account.address, data });
      const hash = await wallet.sendTransaction({ data, gas: (limit * 12n) / 10n });
      console.log(`Sent ${hash}, waiting…`);
      const receipt = await client.waitForTransactionReceipt({ hash, confirmations: 3 });
      if (receipt.status !== 'success' || !receipt.contractAddress) throw new Error(`Deployment failed: ${hash}`);
      return receipt.contractAddress;
    };

    const standIn = mockData ? await create(mockData) : null;
    if (standIn) console.log(`Stand-in for Four.meme at ${standIn}`);
    const router = await create(routerData(standIn ?? FOUR_MEME, standIn ?? HELPER));

    // The live contract and the off-chain derivation must agree on where an order's BNB goes.
    const order = { token: FOUR_MEME, recipient: account.address, minOut: 1n, maxFee: 1n, deadline: 1n, buyGas: 1n, salt: zeroHash };
    const live = await client.readContract({
      address: router,
      abi: Router.abi,
      functionName: 'depositAddress',
      args: [order],
    });
    if (live !== depositAddress(router, Receiver.bytecode, order))
      throw new Error(`Router ${router} derives another deposit address: do not use it`);

    console.log(`Router deployed at ${router}`);
    console.log(
      testnet
        ? `Try it: node --env-file-if-exists=.env scripts/try.mjs ${router} --testnet`
        : `Set NEXT_PUBLIC_ROUTER=${router} in web/.env.local`,
    );
  }
}
