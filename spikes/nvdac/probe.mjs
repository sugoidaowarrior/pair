import { createPublicClient, http, getAddress } from 'viem';
import { base } from 'viem/chains';

const client = createPublicClient({
  chain: base,
  transport: http('https://mainnet.base.org', { timeout: 30000 }),
});

const token = getAddress('0xb20000000000000000000078ee7ce2fE4908108C');
const registry = getAddress('0x8453000000000000000000000000000000000002');

const tokenAbi = [
  { type: 'function', name: 'name', stateMutability: 'view', inputs: [], outputs: [{ type: 'string' }] },
  { type: 'function', name: 'symbol', stateMutability: 'view', inputs: [], outputs: [{ type: 'string' }] },
  { type: 'function', name: 'decimals', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint8' }] },
  { type: 'function', name: 'totalSupply', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint256' }] },
  { type: 'function', name: 'multiplier', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint256' }] },
  { type: 'function', name: 'policyId', stateMutability: 'view', inputs: [{ type: 'bytes32', name: 'policyScope' }], outputs: [{ type: 'uint64' }] },
];

const registryAbi = [
  { type: 'function', name: 'isAuthorized', stateMutability: 'view', inputs: [{ type: 'uint64', name: 'policyId' }, { type: 'address', name: 'account' }], outputs: [{ type: 'bool' }] },
  { type: 'function', name: 'policyExists', stateMutability: 'view', inputs: [{ type: 'uint64', name: 'policyId' }], outputs: [{ type: 'bool' }] },
  { type: 'function', name: 'policyAdmin', stateMutability: 'view', inputs: [{ type: 'uint64', name: 'policyId' }], outputs: [{ type: 'address' }] },
];

const scopes = {
  TRANSFER_SENDER_POLICY: '0xb81736c875ab819dd97f59f2a6542cfb731ad52b4ae15a6f24df2fb02b0327f5',
  TRANSFER_RECEIVER_POLICY: '0x8a4b3fa2d8b921852bc0089c6ef0958aa6961897be36fd731330fe2cd23f8363',
  TRANSFER_EXECUTOR_POLICY: '0x10be5173aff2a44e748bd9acd8b19fe34689581398a9db7ba2fb671e786ff7d8',
  MINT_RECEIVER_POLICY: '0xa0d5ae037e66a09119acf080a1d807abb9b6d03b6b9130eb19f7c1e6bdb8ffc8',
};

const accounts = [
  ['random A', getAddress('0x000000000000000000000000000000000000dEaD')],
  ['random B', getAddress('0x1111111111111111111111111111111111111111')],
  ['zero', getAddress('0x0000000000000000000000000000000000000000')],
  ['token', token],
];

const read = async (address, abi, functionName, args = []) => {
  try {
    return await client.readContract({ address, abi, functionName, args });
  } catch (e) {
    return `ERR: ${e.shortMessage || e.message}`;
  }
};

console.log('chainId', await client.getChainId());
for (const [label, fn] of [['name', 'name'], ['symbol', 'symbol'], ['decimals', 'decimals'], ['totalSupply', 'totalSupply'], ['multiplier', 'multiplier']]) {
  const v = await read(token, tokenAbi, fn);
  console.log(label, typeof v === 'bigint' ? v.toString() : v);
}

for (const [name, scope] of Object.entries(scopes)) {
  console.log('\n==', name, scope);
  const id = await read(token, tokenAbi, 'policyId', [scope]);
  console.log('policyId', typeof id === 'bigint' ? id.toString() : id, 'hex', typeof id === 'bigint' ? '0x' + id.toString(16) : '');
  if (typeof id !== 'bigint') continue;
  console.log('policyExists', await read(registry, registryAbi, 'policyExists', [id]));
  console.log('policyAdmin', await read(registry, registryAbi, 'policyAdmin', [id]));
  for (const [label, account] of accounts) {
    console.log('isAuthorized', label, account, await read(registry, registryAbi, 'isAuthorized', [id, account]));
  }
}
