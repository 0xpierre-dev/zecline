import { mkdirSync, writeFileSync } from 'node:fs';
import { compile } from './compile.mjs';

const contracts = compile();
mkdirSync('out', { recursive: true });
for (const [name, c] of Object.entries(contracts))
  writeFileSync(`out/${name}.json`, JSON.stringify({ abi: c.abi, bytecode: c.bytecode }, null, 2));

// The web app needs the router ABI and the exact Receiver init code.
writeFileSync(
  'web/src/lib/generated.ts',
  `// Written by \`pnpm build\` at the repo root. Do not edit.
export const routerAbi = ${JSON.stringify(contracts.Router.abi)} as const;
export const receiverBytecode = "${contracts.Receiver.bytecode}" as const;
`,
);
console.log(Object.keys(contracts).join(', '));
