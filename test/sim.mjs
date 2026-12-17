import assert from 'node:assert/strict';
import { createPublicClient, http, encodeFunctionData, decodeFunctionResult, parseEther, zeroHash } from 'viem';
import { bsc } from 'viem/chains';
import { compile } from '../scripts/compile.mjs';
import { depositAddress } from '../lib/order.mjs';

// Plays whole orders against live BNB Chain state, inside eth_call: nothing is sent.
const FOUR_MEME = '0x5c952063c7fc8610ffdb798152d69f0b9550762b';
const HELPER = '0xf251f83e40a78868fcfa3fa4599dad6494e46034';
// A launch priced in BNB, and one priced in another asset. Both must still be on their curve.
const TOKEN = process.env.TOKEN ?? '0x79da8e49da3c4068c633404947e56c7151ed4444';
const QUOTED = process.env.QUOTED ?? '0xb598bc14e6293a2047322cb725e576dd2c3effff';
const HARNESS = '0x00000000000000000000000000000000000051aa';
const MOCK = '0x00000000000000000000000000000000000051ab';
const LIAR = '0x00000000000000000000000000000000000051ac';
const CALLER = '0x1111111111111111111111111111111111111234';
const RECIPIENT = '0x2222222222222222222222222222222222225678';

const { Harness, Receiver, MockFourMeme, Liar } = compile(['contracts', 'test']);
const client = createPublicClient({ chain: bsc, transport: http(process.env.BSC_RPC ?? 'https://bsc-rpc.publicnode.com') });
const now = Number((await client.getBlock()).timestamp);

async function run(order, { value = parseEther('0.01'), fee = parseEther('0.0001'), venue, gas = 0n } = {}) {
  const args = [venue ?? FOUR_MEME, venue ?? HELPER, order, fee, gas];
  const res = await client.call({
    account: CALLER,
    to: HARNESS,
    data: encodeFunctionData({ abi: Harness.abi, functionName: 'run', args }),
    value,
    stateOverride: [
      { address: HARNESS, code: Harness.deployedBytecode },
      { address: MOCK, code: MockFourMeme.deployedBytecode },
      { address: LIAR, code: Liar.deployedBytecode },
      { address: CALLER, balance: parseEther('10') },
    ],
  });
  const r = decodeFunctionResult({ abi: Harness.abi, functionName: 'run', data: res.data });
  assert.equal(depositAddress(r.router, Receiver.bytecode, order), r.deposit);
  assert.equal(r.routerBnb, 0n, 'nothing stays in the router');
  assert.equal(r.routerQuote, 0n, 'nor in the asset the launch is priced in');
  return { ...r, value, fee };
}

const base = {
  token: TOKEN,
  recipient: RECIPIENT,
  minOut: 1n,
  maxFee: parseEther('0.001'),
  deadline: BigInt(now + 3600),
  salt: zeroHash,
};
const refunded = (r) => {
  assert.equal(r.tokens, 0n);
  assert.equal(r.recipientBnb, r.value - r.fee);
};

for (const [name, token] of [['priced in BNB', TOKEN], ['priced in another asset', QUOTED]]) {
  const order = { ...base, token };
  const r = await run(order);
  assert(r.tokens > 0n, 'recipient holds the token');
  assert.equal(r.relayerBnb, r.fee);
  console.log(`buy, ${name}: ok`, { tokens: r.tokens, bnbBack: r.recipientBnb, changeInQuote: r.recipientQuote });

  refunded(await run({ ...order, minOut: 2n ** 200n }));
  console.log(`  price moved: refunded`);

  // Nobody can turn a buy into a refund by starving it of gas: it is all or nothing.
  let reverted = 0;
  for (let gas = 150_000n; gas <= 1_000_000n; gas += 25_000n) {
    const starved = await run(order, { gas }).catch(() => null);
    if (starved) assert(starved.tokens > 0n, `forced refund with ${gas} gas`);
    else reverted++;
  }
  console.log(`  short of gas: reverted ${reverted} times, never refunded`);
}
{
  refunded(await run({ ...base, deadline: BigInt(now - 60) }));
  console.log('expired: refunded');
}
{
  await assert.rejects(run(base, { fee: parseEther('0.002') }));
  console.log('fee above the cap: rejected');
}
{
  // The stand-in used on a test network behaves like the real thing for the router.
  const order = { ...base, token: MOCK };
  const r = await run(order, { venue: MOCK });
  assert.equal(r.tokens, (r.value - r.fee) * 1_000_000n);
  refunded(await run({ ...order, minOut: 2n ** 255n }, { venue: MOCK }));
  console.log('stand-in: ok');
}
{
  // A launchpad that delivers less than the order's minimum, without reverting.
  refunded(await run({ ...base, token: LIAR, minOut: parseEther('1000') }, { venue: LIAR }));
  console.log('short delivery: refunded');
}
