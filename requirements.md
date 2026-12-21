# Product Requirements — StrangerCompute on QMS

## User goal
Build a QMS Testnet-connected MVP inspired by StrangerCompute, allowing a GPU requester and provider to meet, negotiate exact compute time, and proceed only with mutual consent.

## Requirements
- Target the official documented QMS Testnet: chain ID 19480 (`0x4c18`), RPC `https://rpc.testnet.qms.finance`, currency QMS, explorer `https://testnet.qmsscan.io`.
- Connect an EVM wallet only after user action; display the address in shortened form and accurately indicate whether the wallet is on QMS Testnet.
- Show read-only network status without implying transaction or marketplace readiness.
- Offer a requester path to describe a workload at a high level and specify duration/requirements; offer a GPU provider path to describe capacity and availability.
- Show that automated matchmaking, chat, live GPU job execution, result checking, and wipe-after-run are not implemented until their supporting services are connected. Users may discover jobs by sharing a verified contract address and job transaction.
- Keep demo submissions device-local and label them as not broadcast/not stored on-chain. Never send workload contents to QMS RPC or expose them to a GPU owner in the prototype.
- Include app-level Solidity escrow source for review; native QMS is the payment asset. The contract is separate from QMS's future protocol-level client-compute marketplace.
- Allow an explicit, user-controlled wallet deployment flow for the app-level escrow: verify chain 19480, estimate gas/fee and balance, show a review step, then request wallet signature. Never custody a private key or auto-send transactions.
- Keep job creation/acceptance/settlement unavailable in the app until deployment is confirmed and the address is verified. Never present an unverified address; show a QMSScan link only after code is verified at the deployed address.
- After verification, expose testnet-only create/fund, named-provider accept, requester-confirmed completion/payment, pre-acceptance cancellation, and expired-job refund actions. Every state change requires explicit wallet signature and clear fee/transfer review. Never claim the contract verifies compute or results.
- State that wallet addresses and transactions are public, so pseudonymity is not anonymity. Warn users not to enter secrets or confidential data.
- Respect QMS compatibility: ordinary EVM JSON-RPC is available; blob/type-3 transactions are unsupported; gas is paid in QMS. No QMS v2-native client compute marketplace is assumed.

## Out of scope for this milestone
- Automated matchmaking, persistent profiles, chat/voice, GPU worker agent, isolated execution, output validation, automatic cleanup/deletion, arbitration, security audit, mainnet use, token rewards, or production operation.
- No publication or public contract deployment unless explicitly requested.
