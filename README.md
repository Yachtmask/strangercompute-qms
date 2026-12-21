# StrangerCompute on QMS

A consent-first GPU-sharing MVP UI targeting the official QMS Testnet.

## Current status

This is a development preview, not a production compute marketplace. The web app can read the documented QMS Testnet chain status and connect to an injected EVM wallet. Requester/provider submissions are device-local previews and are not broadcast. `contracts/ComputeJobEscrow.sol` is an unaudited starter application contract and has not been compiled, audited, or deployed. No wallet transaction is currently sent by the application.

The QMS developer docs currently describe QMS Testnet v1. The protocol-native client-compute marketplace is described as future QMS v2 work. This repository therefore does not claim to access that protocol-level marketplace. Actual peer discovery, chat, worker security/isolation, GPU execution, result verification, cleanup, and arbitration remain to be implemented and operated.

Never enter secrets, confidential prompts, or proprietary workload data. Wallet addresses and on-chain activity are public; pseudonymity is not anonymity.

## QMS Testnet

- Network: QMS Testnet
- Chain ID: `19480` (`0x4c18`)
- RPC: `https://rpc.testnet.qms.finance`
- Explorer: `https://testnet.qmsscan.io`
- Native currency: QMS

See [QMS developer documentation](https://docs.qms.finance/for-developers/) for the current network and compatibility details. Testnet can reset and tokens have no value.

## Development

This is a Manus-managed React/Vite/Express/tRPC/Drizzle project using pnpm 10.18.0.

```bash
pnpm install
pnpm dev
```

Checks:

```bash
pnpm check
pnpm test
pnpm build
```

## Contract warning

The Solidity file is for review and further development only. It has no audit, deployment address, dispute mechanism, or worker integration. Do not use it with funds. Before deployment, add Solidity compilation and automated contract tests, security review, explicit dispute/timeouts policy, and a confirmed deployment workflow.
