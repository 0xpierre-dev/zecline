import { createPublicClient, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { bsc, bscTestnet } from 'viem/chains';

export const testnet = process.argv.includes('--testnet');
export const chain = testnet ? bscTestnet : bsc;
export const transport = http(
  testnet
    ? process.env.BSC_TESTNET_RPC || 'https://bsc-testnet-rpc.publicnode.com'
    : process.env.BSC_RPC || 'https://bsc-rpc.publicnode.com',
);
export const client = createPublicClient({ chain, transport });
if ((await client.getChainId()) !== chain.id) throw new Error(`The RPC is not ${chain.name}`);

export function signer() {
  const key = process.env.DEPLOYER_KEY?.trim();
  if (!key) return null;
  try {
    return privateKeyToAccount(key.startsWith('0x') ? key : `0x${key}`);
  } catch {
    throw new Error('DEPLOYER_KEY is not a private key');
  }
}
