import { type Address, type Hex, encodeAbiParameters, getContractAddress, keccak256 } from "viem";
import { receiverBytecode } from "./generated";

export type Order = {
  token: Address;
  recipient: Address;
  minOut: bigint;
  maxFee: bigint;
  deadline: bigint;
  /** Gas the buy must be given. */
  buyGas: bigint;
  salt: Hex;
};

const ORDER = [
  {
    type: "tuple",
    components: [
      { name: "token", type: "address" },
      { name: "recipient", type: "address" },
      { name: "minOut", type: "uint256" },
      { name: "maxFee", type: "uint256" },
      { name: "deadline", type: "uint64" },
      { name: "buyGas", type: "uint64" },
      { name: "salt", type: "bytes32" },
    ],
  },
] as const;

export function orderId(order: Order): Hex {
  return keccak256(encodeAbiParameters(ORDER, [order]));
}

/** Same derivation as Router.depositAddress. */
export function depositAddress(router: Address, order: Order): Address {
  return getContractAddress({
    opcode: "CREATE2",
    from: router,
    salt: orderId(order),
    bytecode: receiverBytecode,
  });
}

export function randomSalt(): Hex {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return `0x${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

type Wire = { [K in keyof Order]: string };

export function toWire(order: Order): Wire {
  return {
    token: order.token,
    recipient: order.recipient,
    minOut: order.minOut.toString(),
    maxFee: order.maxFee.toString(),
    deadline: order.deadline.toString(),
    buyGas: order.buyGas.toString(),
    salt: order.salt,
  };
}

export function fromWire(w: Wire): Order {
  return {
    token: w.token as Address,
    recipient: w.recipient as Address,
    minOut: BigInt(w.minOut),
    maxFee: BigInt(w.maxFee),
    deadline: BigInt(w.deadline),
    buyGas: BigInt(w.buyGas),
    salt: w.salt as Hex,
  };
}
