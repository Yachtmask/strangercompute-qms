import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowDownRight, ArrowRight, Check, CircleAlert, Cpu, ExternalLink, Fingerprint, Handshake, LockKeyhole, Radio, ShieldCheck, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { connectWallet, getWalletProvider, isQmsTestnet, readLocalDemoEntries, saveLocalDemoEntry, shortAddress, switchToQmsTestnet, type LocalDemoEntry } from "@/lib/qms";

type Role = "requester" | "provider";

const workloadTypes = ["AI inference", "Rendering", "Model testing", "Other"];
const gpuTypes = ["Any available GPU", "NVIDIA RTX 4090 / equivalent", "NVIDIA A100 / equivalent", "Describe in chat"];

export default function Home() {
  const [walletAddress, setWalletAddress] = useState("");
  const [walletChain, setWalletChain] = useState("");
  const [modalRole, setModalRole] = useState<Role | null>(null);
  const [entries, setEntries] = useState<LocalDemoEntry[]>([]);
  const [requestType, setRequestType] = useState(workloadTypes[0]);
  const [gpuType, setGpuType] = useState(gpuTypes[0]);
  const [minutes, setMinutes] = useState("10");
  const [busy, setBusy] = useState(false);
  const network = trpc.qms.status.useQuery(undefined, { refetchInterval: 15_000, retry: 1 });

  useEffect(() => setEntries(readLocalDemoEntries()), []);
  useEffect(() => {
    const provider = getWalletProvider();
    if (!provider?.on) return;
    const onAccounts = (...args: unknown[]) => setWalletAddress(Array.isArray(args[0]) ? String(args[0][0] ?? "") : "");
    const onChain = (...args: unknown[]) => setWalletChain(String(args[0] ?? ""));
    provider.on("accountsChanged", onAccounts);
    provider.on("chainChanged", onChain);
    return () => {
      provider.removeListener?.("accountsChanged", onAccounts);
      provider.removeListener?.("chainChanged", onChain);
    };
  }, []);

  const networkUp = network.data?.chainId === 19480;
  const walletOnQms = isQmsTestnet(walletChain);
  const localRuns = useMemo(() => entries.filter(entry => entry.role === "requester").length, [entries]);

  async function handleConnect() {
    try {
      const account = await connectWallet();
      setWalletAddress(account.address);
      setWalletChain(account.chainId);
      toast.success("Wallet connected", { description: isQmsTestnet(account.chainId) ? "Connected to QMS Testnet." : "Switch to QMS Testnet before any future contract action." });
    } catch (error) {
      toast.error("Wallet connection unavailable", { description: error instanceof Error ? error.message : "Please try again." });
    }
  }

  async function handleSwitchNetwork() {
    try {
      await switchToQmsTestnet();
      const provider = getWalletProvider();
      const chainId = await provider?.request({ method: "eth_chainId" });
      setWalletChain(String(chainId ?? ""));
      toast.success("QMS Testnet selected");
    } catch (error) {
      toast.error("Could not switch network", { description: error instanceof Error ? error.message : "The wallet declined the network change." });
    }
  }

  function submitDemo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const duration = Math.min(360, Math.max(1, Number(minutes) || 1));
    const entry: LocalDemoEntry = {
      id: crypto.randomUUID(),
      role: modalRole ?? "requester",
      summary: modalRole === "requester" ? `Request preview · ${requestType}` : `Provider preview · ${gpuType}`,
      minutes: duration,
      createdAt: new Date().toISOString(),
    };
    saveLocalDemoEntry(entry);
    setEntries(previous => [entry, ...previous].slice(0, 8));
    setModalRole(null);
    toast.success("Preview saved on this device", { description: "No workload text was saved or sent. This did not broadcast a job or start GPU work." });
  }

  async function handleRoleClick(role: Role) {
    setModalRole(role);
    setBusy(false);
  }

  const latestBlock = network.data?.latestBlock ? Number(network.data.latestBlock).toLocaleString() : "—";

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="StrangerCompute home">
          <span className="brand-mark" aria-hidden="true"><span /><i /></span>
          <span>stranger<span className="brand-light">compute</span><small>ON QMS</small></span>
        </a>
        <nav className="topnav" aria-label="Main navigation">
          <a href="#how">How it works</a><a href="#safety">Safety & privacy</a>
        </nav>
        <div className="top-actions">
          <div className={`network-pill ${networkUp ? "is-live" : "is-waiting"}`} title={network.error?.message}>
            <span className="status-dot" />
            <span>{networkUp ? "QMS TESTNET" : "NETWORK CHECK"}</span>
          </div>
          {walletAddress ? <button className="wallet-button connected" onClick={walletOnQms ? undefined : handleSwitchNetwork} title={walletOnQms ? "Wallet is connected to QMS Testnet" : "Switch to QMS Testnet"}>
            <Wallet size={15} />{shortAddress(walletAddress)}{!walletOnQms && <span className="wallet-wrong">Switch</span>}
          </button> : <button className="wallet-button" onClick={handleConnect}><Wallet size={15} /> Connect wallet</button>}
        </div>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> COMPUTE, BY AGREEMENT</div>
          <h1>Borrow a stranger’s GPU<span className="hero-period">.</span></h1>
          <p className="hero-subtitle">Meet a GPU owner. Agree on a few free minutes.<br className="desktop-break" /> Give your agent room to run.</p>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => void handleRoleClick("requester")}>Bring an agent <ArrowRight size={17} /></button>
            <button className="secondary-button" onClick={() => void handleRoleClick("provider")}>Share my GPU <ArrowDownRight size={17} /></button>
          </div>
          <div className="hero-assurance"><Fingerprint size={15} /> No sign-up in this preview. Your wallet address is public on-chain.</div>
        </div>
        <div className="hero-art" aria-label="Illustration of two computers meeting through a consent handshake">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="node-card node-left"><span className="node-eyebrow">YOUR AGENT</span><div className="node-terminal"><i /><i /><i /></div><strong>checked result</strong><small>requester</small></div>
          <div className="meet-mark"><Handshake size={28} strokeWidth={1.6} /></div>
          <div className="node-card node-right"><span className="node-eyebrow">THEIR GPU</span><div className="gpu-glyph"><Cpu size={36} strokeWidth={1.4} /></div><strong>10 minutes</strong><small>offer · awaiting yes</small></div>
          <div className="hero-art-note">NOTHING RUNS<br />WITHOUT CONSENT</div>
          <span className="orbit-caption caption-a">REQUEST</span><span className="orbit-caption caption-b">AGREE</span>
        </div>
      </section>

      <section className="network-strip" aria-label="QMS Testnet and app status">
        <div className="network-strip-title"><Radio size={15} /><span>THE NETWORK, RIGHT NOW</span><span className={`live-label ${networkUp ? "" : "dim"}`}><i />{networkUp ? "RPC CONNECTED" : network.isLoading ? "CHECKING" : "RPC UNAVAILABLE"}</span></div>
        <div className="telemetry">
          <div className="metric"><strong>{latestBlock}</strong><span>latest QMS block</span></div>
          <div className="metric"><strong>{String(localRuns).padStart(2, "0")}</strong><span>your local previews</span></div>
          <div className="metric"><strong>—</strong><span>GPU workers connected</span></div>
        </div>
        <a className="explorer-link" href="https://testnet.qmsscan.io" target="_blank" rel="noreferrer">Open QMS explorer <ExternalLink size={13} /></a>
      </section>

      {network.error && <div className="inline-warning"><CircleAlert size={16} /><span>Could not read QMS Testnet right now. The app is still available in preview mode; no chain action is enabled.</span><button onClick={() => void network.refetch()}>Retry</button></div>}

      <section className="workbench" id="how">
        <div className="section-heading">
          <div><span className="eyebrow"><span className="eyebrow-line" /> FOUR STEPS. TWO PEOPLE.</span><h2>Small compute.<br /><em>Shared on purpose.</em></h2></div>
          <p>Meet someone with spare capacity. Talk through what you need. Agree on the exact time before anything runs.</p>
        </div>
        <div className="steps-grid">
          <article className="step-card"><span className="step-num">01</span><div className="step-icon"><Fingerprint size={20} /></div><h3>Prepare</h3><p>Describe a workload at a high level and set a time limit. Keep private data out of this preview.</p><span className="step-tag">REQUEST, NOT UPLOAD</span></article>
          <article className="step-card"><span className="step-num">02</span><div className="step-icon"><Cpu size={20} /></div><h3>Meet</h3><p>Find a compatible GPU owner. Matching and chat are shown as a planned integration, not a live service yet.</p><span className="step-tag muted-tag">WORKER NOT CONNECTED</span></article>
          <article className="step-card"><span className="step-num">03</span><div className="step-icon"><Handshake size={20} /></div><h3>Agree</h3><p>The owner offers exact minutes. Nothing proceeds until the requester accepts the offer.</p><span className="step-tag">EXPLICIT CONSENT</span></article>
          <article className="step-card"><span className="step-num">04</span><div className="step-icon"><ShieldCheck size={20} /></div><h3>Run</h3><p>Isolated execution, result checks, and cleanup require a separate worker service before this is real.</p><span className="step-tag muted-tag">EXECUTION INACTIVE</span></article>
        </div>
      </section>

      <section className="qms-band">
        <div className="qms-band-copy"><span className="eyebrow"><span className="eyebrow-line" /> BUILT FOR QMS TESTNET</span><h2>Wallet connected.<br /><em>Compute not yet on-chain.</em></h2><p>This MVP reads QMS Testnet and checks your wallet network. The escrow contract is prepared for review, but is not deployed. QMS docs describe its protocol-level client-compute marketplace as a future QMS v2 feature.</p><a href="https://docs.qms.finance/for-developers/" target="_blank" rel="noreferrer" className="text-link">QMS developer docs <ExternalLink size={14} /></a></div>
        <div className="qms-status-card">
          <div className="status-card-head"><span>NETWORK CONFIG</span><span className="chain-badge">CHAIN 19480</span></div>
          <div className="config-row"><span>Network</span><strong>QMS Testnet</strong></div>
          <div className="config-row"><span>Wallet</span><strong className={walletAddress ? (walletOnQms ? "good-text" : "warn-text") : "muted-text"}>{walletAddress ? (walletOnQms ? "Connected · correct chain" : "Connected · switch needed") : "Not connected"}</strong></div>
          <div className="config-row"><span>Escrow contract</span><strong className="warn-text">Not deployed</strong></div>
          <div className="config-row"><span>Worker service</span><strong className="warn-text">Not connected</strong></div>
          <div className="status-card-foot"><LockKeyhole size={14} /> No transaction will be sent in this preview.</div>
        </div>
      </section>

      <section className="safety-section" id="safety">
        <div className="safety-heading"><div className="safety-icon"><ShieldCheck size={20} /></div><div><span className="eyebrow">CLEAR BOUNDARIES</span><h2>Share compute.<br /><em>Not your secrets.</em></h2></div></div>
        <div className="safety-copy"><p>A fresh app pseudonym can reduce profile friction, but your wallet address and transactions are public. Pseudonymous does not mean anonymous.</p><p>This preview does not launch jobs, isolate code, verify results, or wipe data. Never paste credentials, confidential prompts, or proprietary files. Those protections must be implemented and tested in a separate worker before real compute is offered.</p><div className="safety-foot"><span><Check size={14} /> User-controlled wallet</span><span><Check size={14} /> No workload text persisted</span><span><CircleAlert size={14} /> Worker not connected</span></div></div>
      </section>

      {entries.length > 0 && <section className="local-preview-log" aria-live="polite"><div><span className="eyebrow"><span className="eyebrow-line" /> THIS DEVICE ONLY</span><h2>Your preview activity</h2><p>These entries are local to this browser and are not shared with another person.</p></div><div className="local-entry-list">{entries.slice(0, 3).map(entry => <div className="local-entry" key={entry.id}><span className="entry-mark">{entry.role === "requester" ? "R" : "P"}</span><span><strong>{entry.summary}</strong><small>{entry.minutes} min · local preview only</small></span><span className="entry-state">NOT BROADCAST</span></div>)}</div></section>}

      <footer className="footer"><a className="brand footer-brand" href="#top"><span className="brand-mark" aria-hidden="true"><span /><i /></span><span>stranger<span className="brand-light">compute</span><small>ON QMS</small></span></a><span>Shared compute, with consent.</span><div className="footer-links"><a href="https://qms.finance/" target="_blank" rel="noreferrer">QMS <ExternalLink size={12} /></a><a href="https://docs.qms.finance/" target="_blank" rel="noreferrer">Docs <ExternalLink size={12} /></a></div></footer>

      {modalRole && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setModalRole(null); }}>
        <section className="request-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="modal-top"><span className="eyebrow"><span className="eyebrow-line" /> {modalRole === "requester" ? "REQUESTER PREVIEW" : "PROVIDER PREVIEW"}</span><button className="icon-button" aria-label="Close dialog" onClick={() => setModalRole(null)}><X size={18} /></button></div>
          <h2 id="modal-title">{modalRole === "requester" ? "What do you need to run?" : "What can you share?"}</h2>
          <p className="modal-intro">{modalRole === "requester" ? "Keep this high-level. The preview only saves your selected category and duration on this device." : "Describe a broad capacity category. This preview does not publish your machine or accept workloads."}</p>
          <form onSubmit={submitDemo}>
            {modalRole === "requester" ? <label className="field-label">Workload category<select value={requestType} onChange={event => setRequestType(event.target.value)}>{workloadTypes.map(type => <option key={type}>{type}</option>)}</select></label> : <label className="field-label">GPU capacity<select value={gpuType} onChange={event => setGpuType(event.target.value)}>{gpuTypes.map(type => <option key={type}>{type}</option>)}</select></label>}
            <label className="field-label">Time window <span className="field-hint">1–360 minutes</span><div className="input-with-suffix"><input type="number" min="1" max="360" value={minutes} onChange={event => setMinutes(event.target.value)} required /><span>minutes</span></div></label>
            {modalRole === "requester" && <label className="field-label">Maximum budget <span className="field-hint">Future escrow amount</span><div className="input-with-suffix"><input type="number" min="0" step="any" placeholder="Not enabled" disabled /><span>QMS</span></div></label>}
            <div className="modal-notice"><CircleAlert size={16} /><span>Preview only: no matchmaking, wallet transaction, job execution, or broadcast. Do not enter a prompt, secret, or file.</span></div>
            <button className="primary-button modal-submit" type="submit" disabled={busy}>{busy ? "Saving…" : "Save local preview"} <ArrowRight size={16} /></button>
          </form>
          <div className="modal-contract-note"><LockKeyhole size={14} /> Escrow is unavailable until a reviewed contract is deployed on QMS Testnet.</div>
        </section>
      </div>}
    </main>
  );
}
