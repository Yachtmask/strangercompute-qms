# Product Requirements — StrangerCompute on QMS

## User goal
Build a QMS Testnet-connected MVP inspired by StrangerCompute, allowing a GPU requester and provider to meet, negotiate exact compute time, and proceed only with mutual consent.

## Requirements
- Target the official documented QMS Testnet: chain ID 19480 (`0x4c18`), RPC `https://rpc.testnet.qms.finance`, currency QMS, explorer `https://testnet.qmsscan.io`.
- Connect an EVM wallet only after user action; display the address in shortened form and accurately indicate whether the wallet is on QMS Testnet.
- Show read-only network status without implying transaction or marketplace readiness.
- Offer a requester path to describe a workload at a high level and specify duration/requirements; offer a GPU provider path to describe capacity and availability.
- Show that matchmaking, chat, live job execution, result checking, and wipe-after-run are not implemented until their supporting services are connected.
- Keep demo submissions device-local and label them as not broadcast/not stored on-chain. Never send workload contents to QMS RPC or expose them to a GPU owner in the prototype.
- Include app-level Solidity escrow source for review; native QMS is the payment asset. The contract is separate from QMS's future protocol-level client-compute marketplace.
- Keep escrow actions unavailable in the UI until contract deployment/address configuration and review are complete. Never present an unverified contract address or auto-send transactions.
- State that wallet addresses and transactions are public, so pseudonymity is not anonymity. Warn users not to enter secrets or confidential data.
- Respect QMS compatibility: ordinary EVM JSON-RPC is available; blob/type-3 transactions are unsupported; gas is paid in QMS. No QMS v2-native client compute marketplace is assumed.

## Out of scope for this milestone
- Production matchmaking, persistent public profiles, chat/voice, GPU worker agent, isolated execution, output validation, automatic cleanup/deletion, arbitration, security audit, contract deployment, real escrow transactions, token rewards, or production operation.
- No publication or public contract deployment unless explicitly requested.
