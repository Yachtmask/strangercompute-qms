# StrangerCompute on QMS — Architecture & Design

## Product and technical boundary

A wallet-connected, pseudonymous compute-sharing MVP inspired by StrangerCompute. It targets the documented QMS Testnet (chain ID 19480, `https://rpc.testnet.qms.finance`) and uses the standard EVM JSON-RPC interface. It is not a deployment or a claim that QMS's native client-compute marketplace is live: QMS docs identify client-submitted marketplace jobs as a future QMS v2 feature. The app's own optional escrow contract is an application contract, separate from QMS consensus mining.

The first milestone includes a real wallet connection and network identity check, a read-only testnet status endpoint, requester/provider intake screens, explicit consent states and a prepared Solidity escrow contract. Contract transactions stay disabled until a reviewed contract is deployed and its address is configured. GPU execution, isolated containers, live matchmaking, chat/voice, result verification and automatic wipe are not active without separately operated services. Do not imply that a form submission executes or broadcasts a job.

A wallet address is visible on-chain and may be linkable; pseudonymity is not anonymity. Workload text may reveal secrets or intellectual property; the UI must advise against entering sensitive payloads. No GPU worker should receive raw input until sandboxing, access controls, retention and deletion are actually implemented.

## Architecture

- Frontend: React 19 + Vite + Tailwind in `client/`, with a single responsive home/product page, wallet/network state, local-only demo forms and explicit disabled/coming-soon integration states.
- Backend: existing Express + tRPC server in `server/`; `qms.status` performs a bounded JSON-RPC read of chain ID and latest block over the documented public QMS Testnet endpoint. No credentials or user payloads are sent to the public RPC.
- Wallet: browser EIP-1193 provider. Request accounts only on user action; read `eth_chainId`; offer wallet switch/add-chain only on user action; no key custody.
- On-chain: Solidity source under `contracts/` for native-QMS escrow, to be reviewed and deployed separately. Frontend only sends transactions when a valid contract address and matching chain are explicitly configured. QMS app config is chain 19480.
- Persistence / marketplace: not represented as production matchmaking in this milestone. Request and provider submissions are clearly device-local demo state, not broadcast or stored server-side. Next step: real service/API for matching, consent chat and immutable job status plus a separate worker gateway.
- Test and build: Vitest for chain helper rules; TypeScript, Vite production build, and HTTP readiness. No writes to the shared managed database during verification.

## Project structure

- `client/src/pages/Home.tsx`: app landing/dashboard and interactive role forms.
- `client/src/lib/qms.ts`: network constants, EIP-1193 wallet helpers, explorer links, browser-local demo state.
- `client/src/index.css`: tokenized visual system and responsive custom styles.
- `server/routers.ts` and `server/qms.ts`: read-only QMS status.
- `contracts/ComputeJobEscrow.sol`: starter escrow contract source.
- `public/manus-routes.json`: route inventory.
- `requirements.md`: product and safety requirements.

## Design

### Considered directions
- **Instrument-panel brutalism (chosen):** 0.075 probability — a calm, technical instrument panel that feels like a protocol console rather than a crypto casino.
- Swiss editorial utility: 0.055 probability — restrained type hierarchy and generous whitespace for trust and clarity.
- Friendly workshop poster: 0.035 probability — warmer illustrations and rounded utility panels focused on collaboration.

### Design Movement
Neo-industrial editorial interface: precise telemetry, human-paced collaboration, and visible safety boundaries. Avoid generic DeFi neon, token-price motifs, and deceptive live counters.

### Core Principles
1. Consent is the primary state transition: offers and acceptance are explicit, never implied.
2. Distinguish verified network facts, illustrative examples, and unavailable integrations.
3. Put safety and privacy caveats beside the decisions they affect.
4. Make the product approachable without pretending an unconnected worker or marketplace exists.

### Color Philosophy
Warm paper (#F3F1E8) is the working surface, charcoal (#17211F) anchors structure, and electric chartreuse (#D7F36A) marks actionable/confirmed states. Muted teal and rust identify provider/requester roles. Avoid red/green-only status encoding.

### Layout Paradigm
Asymmetric two-column dashboard at desktop: narrow editorial rail and a broad workbench; on mobile, a vertical sequence with the network state first. A slim utility header keeps chain/wallet context persistent. Cards use open borders and fine dividers instead of heavy dashboard tiles.

### Signature Elements
- A compact network instrument showing chain label, latest block, and connection freshness.
- A two-person “meet / agree / run” progress spine with the real state called out.
- Small monospace technical labels paired with large editorial headlines.

### Interaction Philosophy
User-initiated wallet access only. Every submit action states whether it is local preview, a server request, or an on-chain transaction. Acceptance is a deliberate separate action. Disable unavailable actions with explanatory copy rather than silently simulating work.

### Animation
Use short 140–220 ms opacity/position transitions for menus and tabs; subtle telemetry pulse only when a live RPC response is fresh. Respect `prefers-reduced-motion`. No looping hero motion or fake processing progress.

### Typography System
Use system sans for readable UI, system serif for editorial headings, and system monospace for chain/transaction data. Strong labels use medium weight and short uppercase eyebrow text; avoid all-uppercase long paragraphs.

### Brand Essence
“Shared compute with consent, anchored to QMS.” Personality: candid, capable, human.

### Brand Voice
Headlines are direct and compact; CTAs describe the next real action; copy names the boundary rather than vague promises. Examples: “Meet compute, not a black box.” “Nothing runs until both sides agree.”

### Wordmark & Logo
A distinctive linked-bracket mark: two offset rounded rectangular terminals facing a small joining dot, suggesting a handshake between two machines. Use CSS/SVG geometry, not a stock icon.

### Signature Brand Color
Electric chartreuse `#D7F36A`.
