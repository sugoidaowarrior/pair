# NVDAc policy proof

Date: 27 November 2026
Chain: Base mainnet, chain ID 8453
Token: `0xb20000000000000000000078ee7ce2fE4908108C`
Name: NVIDIA Corporation
Symbol: NVDAc
Decimals: 8
Multiplier: 1.000537939576369481

## Policy

All four transfer policy slots return policy ID 5. The policy exists. The admin is `0xEC0F05C174e54FBf0Fe16ad930a8AFEbCe612812`.

`isAuthorized` returned true for two random addresses, the zero address, and the token address.

## Transfer

A real holder `0x278d858f05b94576C1E6f73285886876ff6eF8D2` with a balance of 377.44967815 NVDAc was found in recent logs.

A simulated transfer of 1 raw unit from that holder to `0x1234567890AbcdEF1234567890aBcdef12345678` returned true.

## Interpretation

Secondary holding and trading are permissionless. KYC only applies to mint and redeem with an Authorized Participant. A new pool is allowed by the current policy. The issuer can update the policy, so monitor it. The stock is still restricted to eligible jurisdictions outside the US by the issuer terms. The onchain policy does not replace the US gate.

## Source

Base B20 reference and Tokenized Stocks integration docs, November 2026.
