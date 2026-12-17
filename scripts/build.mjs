import { mkdirSync, writeFileSync } from 'node:fs';
import { compile } from './compile.mjs';

const contracts = compile();
mkdirSync('out', { recursive: true });
for (const [name, c] of Object.entries(contracts))
  writeFileSync(`out/${name}.json`, JSON.stringify({ abi: c.abi, bytecode: c.bytecode }, null, 2));
console.log(Object.keys(contracts).join(', '));
