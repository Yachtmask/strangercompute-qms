# StrangerCompute on QMS

A consent-first GPU-sharing MVP UI targeting the official QMS Testnet.

## Current status

This is a testnet development preview, not a production compute marketplace. The web app reads QMS Testnet status and connects to an injected EVM wallet. The escrow compiles with Solidity 0.8.30 for the Prague EVM target and has local EVM lifecycle/authorization tests, but is unaudited. The app offers wallet-controlled deployment and—only after the user verifies contract code on chain—testnet job creation/funding, named-provider acceptance, requester-authorized payment, pre-accept cancel, and expiry refund. Each transaction is explicit and wallet-signed. Share the same verified contract address with another tester to browse its public on-chain job events. No private key is collected or stored. No deployment transaction has been submitted by this project session.

The QMS developer docs currently describe the current Testnet release; the protocol-native client-compute marketplace remains future protocol work. This repository does not claim access to that marketplace. Automated peer matching, chat, GPU worker service, sandboxing, result verification, data cleanup, and dispute arbitration still require separate implementation and operational infrastructure. The on-chain contract cannot verify whether compute ran; requester completion directly releases payment to the provider. Never use valuable funds or real confidential workload data.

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

The Solidity file, deployment option, and job UI are for testnet experimentation only. The contract has no audit, dispute/arbitration mechanism, or worker integration. Deployment and job actions consume QMS Testnet gas; testnet is public and may reset. Expiry refunds are not a dispute resolution system. Review contract code and accept the risks before signing; do not use it with valuable funds.
