import { createPublicClient, http, parseAbiItem, getAddress, erc20Abi } from 'viem';
import { base } from 'viem/chains';

const token = getAddress('0xb20000000000000000000078ee7ce2fE4908108C');
const transferEvent = parseAbiItem('event Transfer(address indexed from, address indexed to, uint256 value)');
const rpcs = [
  'https://base-rpc.publicnode.com',
  'https://base.llamarpc.com',
  'https://1rpc.io/base',
  'https://base.drpc.org',
  'https://base.meowrpc.com',
];

let found = null;
for (const rpc of rpcs) {
  const client = createPublicClient({ chain: base, transport: http(rpc, { timeout: 20000 }) });
  try {
    const latest = await client.getBlockNumber();
    console.log(rpc, 'block', latest.toString());
    for (const range of [200n, 2000n, 10000n]) {
      try {
        const logs = await client.getLogs({
          address: token,
          event: transferEvent,
          fromBlock: latest - range,
          toBlock: latest,
        });
        console.log('  range', range.toString(), 'logs', logs.length);
        if (logs.length) {
          found = { client, logs };
          break;
        }
      } catch (e) {
        console.log('  range', range.toString(), 'ERR', (e.shortMessage || e.message).slice(0, 140));
      }
    }
    if (found) break;
  } catch (e) {
    console.log(rpc, 'CONN ERR', (e.shortMessage || e.message).slice(0, 140));
  }
}

if (!found) {
  console.log('NO LOGS FOUND');
  process.exit(0);
}

const { client, logs } = found;
const holders = new Map();
for (const log of logs.slice(-1000)) {
  const to = log.args.to;
  const value = log.args.value ?? 0n;
  if (to && value > 0n) holders.set(to, (holders.get(to) ?? 0n) + value);
}
const top = [...holders.entries()].sort((a, b) => (b[1] > a[1] ? 1 : -1)).slice(0, 5);
for (const [addr, amt] of top) {
  const bal = await client.readContract({ address: token, abi: erc20Abi, functionName: 'balanceOf', args: [addr] });
  console.log('holder', addr, 'seen', amt.toString(), 'balance', bal.toString());
}
const holder = top[0][0];
const recipient = getAddress('0x1234567890AbcdEF1234567890aBcdef12345678');
console.log('simulate from', holder, 'to', recipient);
try {
  const { result } = await client.simulateContract({
    account: holder,
    address: token,
    abi: erc20Abi,
    functionName: 'transfer',
    args: [recipient, 1n],
  });
  console.log('SIMULATED TRANSFER OK', result);
} catch (e) {
  console.log('SIMULATED TRANSFER FAIL', e.shortMessage || e.message);
}
