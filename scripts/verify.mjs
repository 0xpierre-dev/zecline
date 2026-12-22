import { mkdirSync, writeFileSync } from 'node:fs';
import solc from 'solc';
import { createPublicClient, http } from 'viem';
import { bsc } from 'viem/chains';
import { compile, standardInput } from './compile.mjs';

// Writes what a block explorer asks for to publish the router's source, and
// checks first that it rebuilds the deployment byte for byte.
const [router, deployment] = process.argv.slice(2);
if (!router || !deployment) throw new Error('usage: pnpm verify:router <router> <deployment tx hash>');

// This node keeps old transactions, which the one used elsewhere does not.
const client = createPublicClient({ chain: bsc, transport: http(process.env.BSC_RPC || 'https://bsc-dataseed.bnbchain.org') });
const [tx, receipt] = await Promise.all([
  client.getTransaction({ hash: deployment }),
  client.getTransactionReceipt({ hash: deployment }),
]);
if (receipt.contractAddress?.toLowerCase() !== router.toLowerCase()) throw new Error('That transaction did not create this contract');
// A deployment is the compiled code followed by the constructor's arguments.
const { bytecode } = compile().Router;
if (!tx.input.toLowerCase().startsWith(bytecode.toLowerCase()))
  throw new Error('The source here does not rebuild the deployed contract');
const args = tx.input.slice(bytecode.length);

mkdirSync('out/verify', { recursive: true });
writeFileSync('out/verify/Router.json', JSON.stringify(standardInput(), null, 2));
console.log(`Exact match with ${router}. Wrote out/verify/Router.json`);
console.log(`Compiler         v${solc.version().replace('.Emscripten.clang', '')}`);
console.log('Contract         contracts/Router.sol:Router');
console.log(`Constructor args ${args}`);
