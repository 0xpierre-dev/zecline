import { quoteZecToBnb } from '../lib/quote.mjs';

const [recipient, zec = '0.01'] = process.argv.slice(2);
if (!recipient) throw new Error('usage: pnpm quote <bnb address> [zec amount]');

const q = await quoteZecToBnb({
  zatoshi: BigInt(Math.round(Number(zec) * 1e8)),
  recipient,
  owner: recipient,
});
console.log({ zec, bnbOut: Number(q.bnbOut) / 1e18, minBnbOut: Number(q.minBnbOut) / 1e18, seconds: q.seconds });
