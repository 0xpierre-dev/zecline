import solc from 'solc';
import { readFileSync, readdirSync } from 'node:fs';

/// What the compiler is given. A block explorer needs the same thing to verify a deployment.
export function standardInput(dirs = ['contracts']) {
  const sources = {};
  for (const dir of dirs)
    for (const f of readdirSync(dir).filter((f) => f.endsWith('.sol')))
      sources[`${dir}/${f}`] = { content: readFileSync(`${dir}/${f}`, 'utf8') };
  return {
    language: 'Solidity',
    sources,
    settings: {
      optimizer: { enabled: true, runs: 200 },
      evmVersion: 'paris',
      outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'] } },
    },
  };
}

export function compile(dirs = ['contracts']) {
  const out = JSON.parse(
    solc.compile(JSON.stringify(standardInput(dirs)), { import: (path) => ({ contents: readFileSync(path, 'utf8') }) }),
  );
  const errors = (out.errors ?? []).filter((e) => e.severity === 'error');
  if (errors.length) throw new Error(errors.map((e) => e.formattedMessage).join('\n'));

  const contracts = {};
  for (const file of Object.values(out.contracts))
    for (const [name, c] of Object.entries(file))
      contracts[name] = {
        abi: c.abi,
        bytecode: `0x${c.evm.bytecode.object}`,
        deployedBytecode: `0x${c.evm.deployedBytecode.object}`,
      };
  return contracts;
}
