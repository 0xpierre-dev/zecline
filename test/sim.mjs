import assert from 'node:assert/strict';
import { createPublicClient, http, encodeFunctionData, decodeFunctionResult, parseEther, zeroHash } from 'viem';
import { bsc } from 'viem/chains';
import { compile } from '../scripts/compile.mjs';
import { depositAddress } from '../lib/order.mjs';

const FOUR_MEME = '0x5c952063c7fc8610ffdb798152d69f0b9550762b';
const TOKEN = process.env.TOKEN ?? '0x79da8e49da3c4068c633404947e56c7151ed4444';
const HARNESS = '0x00000000000000000000000000000000000051aa';
const MOCK = '0x00000000000000000000000000000000000051ab';
const CALLER = '0x1111111111111111111111111111111111111234';
const RECIPIENT = '0x2222222222222222222222222222222222225678';

const { Harness, Receiver, MockFourMeme } = compile(['contracts', 'test']);
const client = createPublicClient({ chain: bsc, transport: http(process.env.BSC_RPC ?? 'https://bsc-rpc.publicnode.com') });
const now = Number((await client.getBlock()).timestamp);

async function run(order, { value = parseEther('0.01'), fee = parseEther('0.0001'), fourMeme = FOUR_MEME } = {}) {
  const data = encodeFunctionData({ abi: Harness.abi, functionName: 'run', args: [fourMeme, order, fee] });
  const res = await client.call({
    account: CALLER,
    to: HARNESS,
    data,
    value,
    stateOverride: [
      { address: HARNESS, code: Harness.deployedBytecode },
      { address: MOCK, code: MockFourMeme.deployedBytecode },
      { address: CALLER, balance: parseEther('10') },
    ],
  });
  const [router, deposit, tokens, recipientBnb, relayerBnb, routerBnb] = decodeFunctionResult({
    abi: Harness.abi,
    functionName: 'run',
    data: res.data,
  });
  assert.equal(depositAddress(router, Receiver.bytecode, order), deposit);
  return { deposit, tokens, recipientBnb, relayerBnb, routerBnb, value, fee };
}

const base = {
  token: TOKEN,
  recipient: RECIPIENT,
  minOut: 0n,
  maxFee: parseEther('0.001'),
  deadline: BigInt(now + 3600),
  salt: zeroHash,
};

{
  const r = await run(base);
  assert(r.tokens > 0n, 'recipient holds the token');
  assert.equal(r.relayerBnb, r.fee);
  assert.equal(r.routerBnb, 0n);
  console.log('buy      ok', { tokens: r.tokens, change: r.recipientBnb });
}
{
  const r = await run({ ...base, minOut: 2n ** 200n });
  assert.equal(r.tokens, 0n);
  assert.equal(r.recipientBnb, r.value - r.fee);
  assert.equal(r.routerBnb, 0n);
  console.log('slippage ok', { refunded: r.recipientBnb });
}
{
  const r = await run({ ...base, deadline: BigInt(now - 60) });
  assert.equal(r.tokens, 0n);
  assert.equal(r.recipientBnb, r.value - r.fee);
  console.log('expired  ok', { refunded: r.recipientBnb });
}
{
  await assert.rejects(run(base, { fee: parseEther('0.002') }));
  console.log('fee cap  ok');
}
// The stand-in used on a test network behaves like the real thing for the router.
{
  const r = await run({ ...base, token: MOCK }, { fourMeme: MOCK });
  assert.equal(r.tokens, (r.value - r.fee) * 1_000_000n);
  const back = await run({ ...base, token: MOCK, minOut: 2n ** 255n }, { fourMeme: MOCK });
  assert.equal(back.tokens, 0n);
  assert.equal(back.recipientBnb, back.value - back.fee);
  console.log('stand-in ok');
}
