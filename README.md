# StrangerCompute on QMS

A consent-first GPU-sharing MVP UI targeting the official QMS Testnet.

## Current status

This is a development preview, not a production compute marketplace. The web app can read the documented QMS Testnet chain status and connect to an injected EVM wallet. Requester/provider submissions are device-local previews and are not broadcast. `contracts/ComputeJobEscrow.sol` is an unaudited starter application contract; it compiles with Solidity 0.8.30 for the Prague EVM target and has local EVM lifecycle/authorization tests. It has not been audited or deployed. The app now offers a user-controlled deployment flow: it checks chain 19480, estimates gas and balance, shows a review step, and asks the injected wallet to sign only after the user requests it. No private key is collected or stored. No deployment transaction has been sent by this project session.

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

This is a Manus-managed React/Vite/Express/tRPC/Drizzle project using pnpm 10.18.0. `ethers` is used client-side for wallet-mediated contract deployment; `solc` and Ganache support artifact generation and local contract tests.

```bash
pnpm install
pnpm dev
```

Checks:

```bash
pnpm check
pnpm test
pnpm build
pnpm contract:compile
```

## Contract warning

The Solidity file and the browser deployment option are for testnet experimentation only. The contract has no audit, dispute/arbitration mechanism, or worker integration. Deployment consumes QMS Testnet gas; testnet is public and may reset. The app does not yet create or settle escrow jobs. Review contract code and accept the risks before signing; do not use this contract with valuable funds.
