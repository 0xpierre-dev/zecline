import assert from 'node:assert/strict';
import { createPublicClient, http, encodeFunctionData, decodeFunctionResult, parseAbi, parseEther, toHex, zeroAddress, zeroHash } from 'viem';
import { bsc } from 'viem/chains';
import { compile } from '../scripts/compile.mjs';
import { depositAddress } from '../lib/order.mjs';

// Plays whole orders against live BNB Chain state, inside eth_call: nothing is sent.
const FOUR_MEME = '0x5c952063c7fc8610ffdb798152d69f0b9550762b';
const HELPER = '0xf251f83e40a78868fcfa3fa4599dad6494e46034';
const PURCHASE = '0x7db52723a3b2cdd6164364b3b766e65e540d7be48ffa89582956d8eaebe62942';
const INFO = parseAbi([
  'function getTokenInfo(address) view returns (uint256, address manager, address quote, uint256, uint256, uint256, uint256, uint256, uint256, uint256 funds, uint256 maxFunds, bool listed)',
]);
const HARNESS = '0x00000000000000000000000000000000000051aa';
const MOCK = '0x00000000000000000000000000000000000051ab';
const LIAR = '0x00000000000000000000000000000000000051ac';
const CALLER = '0x1111111111111111111111111111111111111234';
const RECIPIENT = '0x2222222222222222222222222222222222225678';
// An address that already holds BNB: paying it costs less gas than paying a new one.
const USED = '0x000000000000000000000000000000000000dEaD';

const { Harness, Receiver, MockFourMeme, Liar } = compile(['contracts', 'test']);
const client = createPublicClient({ chain: bsc, transport: http(process.env.BSC_RPC ?? 'https://bsc-rpc.publicnode.com') });
const now = Number((await client.getBlock()).timestamp);

// The launches bought in the last minutes that are still early on their curve,
// those priced in BNB first, then those priced in another asset.
async function launches() {
  const head = await client.getBlockNumber();
  const logs = await client.request({
    method: 'eth_getLogs',
    params: [{ address: FOUR_MEME, topics: [PURCHASE], fromBlock: toHex(head - 4000n), toBlock: 'latest' }],
  });
  const seen = [...new Set(logs.map((l) => `0x${l.data.slice(26, 66)}`))].reverse();
  const infos = await client.multicall({
    allowFailure: true,
    contracts: seen.map((token) => ({ address: HELPER, abi: INFO, functionName: 'getTokenInfo', args: [token] })),
  });
  const open = seen.filter((_, i) => {
    const x = infos[i].result;
    return x && x[1].toLowerCase() === FOUR_MEME && !x[11] && x[9] * 2n < x[10];
  });
  const inBnb = (token) => infos[seen.indexOf(token)].result[2] === zeroAddress;
  return [open.filter(inBnb), open.filter((t) => !inBnb(t))];
}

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
  token: MOCK,
  recipient: RECIPIENT,
  minOut: 1n,
  maxFee: parseEther('0.001'),
  deadline: BigInt(now + 3600),
  buyGas: 1_200_000n,
  salt: zeroHash,
};
const refunded = (r) => {
  assert.equal(r.tokens, 0n);
  assert.equal(r.recipientBnb, r.value - r.fee);
};

// TOKEN and QUOTED when given. Otherwise the first live launch of each kind that
// the launchpad sells: a few are priced in an asset it has no route to.
async function sold(candidates) {
  for (const token of candidates.slice(0, 10)) {
    const r = await run({ ...base, token }).catch(() => null);
    if (r?.tokens > 0n) return token;
  }
}
const [inBnb, inOther] = process.env.TOKEN && process.env.QUOTED ? [[], []] : await launches();
const TOKEN = process.env.TOKEN ?? (await sold(inBnb));
const QUOTED = process.env.QUOTED ?? (await sold(inOther));
assert(TOKEN && QUOTED, 'no launch to play with: set TOKEN and QUOTED');

for (const [name, token] of [['priced in BNB', TOKEN], ['priced in another asset', QUOTED]]) {
  const order = { ...base, token };
  const r = await run(order);
  assert(r.tokens > 0n, 'recipient holds the token');
  assert.equal(r.relayerBnb, r.fee);
  console.log(`buy, ${name} (${token}): ok`, { tokens: r.tokens, bnbBack: r.recipientBnb, changeInQuote: r.recipientQuote });

  refunded(await run({ ...order, minOut: 2n ** 200n }));
  console.log(`  price moved: refunded`);

  // Nobody can turn a buy into a refund by starving the fill of gas: it buys or it reverts.
  let reverted = 0, bought = 0;
  for (let gas = 150_000n; gas <= 1_500_000n; gas += 25_000n) {
    for (const recipient of [RECIPIENT, USED]) {
      const before = recipient === USED ? (await run({ ...order, recipient, deadline: 0n })).tokens : 0n;
      const starved = await run({ ...order, recipient }, { gas }).catch(() => null);
      if (!starved) reverted++;
      else assert(starved.tokens > before && ++bought, `forced refund with ${gas} gas`);
    }
  }
  assert(bought > 0);
  console.log(`  short of gas: reverted ${reverted} times, bought ${bought} times, never refunded`);

  // The order sets how much gas its buy gets: too little is its own doing, and it is refunded.
  refunded(await run({ ...order, buyGas: 60_000n }));
  console.log(`  too little gas asked by the order itself: refunded`);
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
