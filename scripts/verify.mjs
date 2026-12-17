import { mkdirSync, writeFileSync } from 'node:fs';
import solc from 'solc';
import { createPublicClient, encodeAbiParameters, http } from 'viem';
import { bsc } from 'viem/chains';
import { compile, standardInput } from './compile.mjs';

// Writes what a block explorer asks for to publish the router's source, and
// checks first that it rebuilds the deployment byte for byte.
const FOUR_MEME = '0x5c952063c7fc8610FFDB798152D69F0B9550762b';
const [router, deployment] = process.argv.slice(2);
if (!router || !deployment) throw new Error('usage: pnpm verify:router <router> <deployment tx hash>');

const args = encodeAbiParameters([{ type: 'address' }], [FOUR_MEME]).slice(2);
const client = createPublicClient({ chain: bsc, transport: http(process.env.BSC_RPC || 'https://bsc-rpc.publicnode.com') });
const [tx, receipt] = await Promise.all([
  client.getTransaction({ hash: deployment }),
  client.getTransactionReceipt({ hash: deployment }),
]);
if (receipt.contractAddress?.toLowerCase() !== router.toLowerCase()) throw new Error('That transaction did not create this contract');
if (tx.input.toLowerCase() !== (compile().Router.bytecode + args).toLowerCase())
  throw new Error('The source here does not rebuild the deployed contract');

mkdirSync('out/verify', { recursive: true });
writeFileSync('out/verify/Router.json', JSON.stringify(standardInput(), null, 2));
console.log(`Exact match with ${router}. Wrote out/verify/Router.json`);
console.log(`Compiler         v${solc.version().replace('.Emscripten.clang', '')}`);
console.log('Contract         contracts/Router.sol:Router');
console.log(`Constructor args ${args}`);
