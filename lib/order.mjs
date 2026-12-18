import { encodeAbiParameters, getContractAddress, keccak256 } from 'viem';

const ORDER = [
  {
    type: 'tuple',
    components: [
      { name: 'token', type: 'address' },
      { name: 'recipient', type: 'address' },
      { name: 'minOut', type: 'uint256' },
      { name: 'maxFee', type: 'uint256' },
      { name: 'deadline', type: 'uint64' },
      { name: 'buyGas', type: 'uint64' },
      { name: 'salt', type: 'bytes32' },
    ],
  },
];

export function orderId(order) {
  return keccak256(encodeAbiParameters(ORDER, [order]));
}

/// Same derivation as Router.depositAddress.
export function depositAddress(router, receiverBytecode, order) {
  return getContractAddress({ opcode: 'CREATE2', from: router, salt: orderId(order), bytecode: receiverBytecode });
}
