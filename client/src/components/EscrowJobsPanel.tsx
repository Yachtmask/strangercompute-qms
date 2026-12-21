import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BrowserProvider, Contract, JsonRpcProvider, formatEther, hexlify, keccak256, parseEther, randomBytes, type InterfaceAbi } from "ethers";
import { ArrowRight, CircleAlert, ExternalLink, RefreshCw, ShieldCheck, Wallet } from "lucide-react";
import { toast } from "sonner";
import escrowArtifact from "../../../contracts/artifacts/ComputeJobEscrow.json";
import { connectWallet, getWalletProvider, isQmsTestnet, QMS_TESTNET, switchToQmsTestnet } from "@/lib/qms";

type EscrowJob = {
  id: string;
  requester: string;
  provider: string;
  commitment: string;
  minutes: number;
  deadline: number;
  amountWei: bigint;
  status: number;
  txHash: string;
};

type ActionRequest = { kind: "accept" | "complete" | "cancel" | "refund"; job: EscrowJob };

const statusLabel = ["Open · awaiting provider", "Accepted · awaiting requester", "Paid · requester confirmed", "Refunded / cancelled"];
const short = (value: string) => `${value.slice(0, 6)}…${value.slice(-4)}`;

export default function EscrowJobsPanel({ contractAddress }: { contractAddress: string }) {
  const [jobs, setJobs] = useState<EscrowJob[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [actionRequest, setActionRequest] = useState<ActionRequest | null>(null);
  const [providerAddress, setProviderAddress] = useState("");
  const [minutes, setMinutes] = useState("10");
  const [amountQms, setAmountQms] = useState("0.001");
  const [activeAddress, setActiveAddress] = useState("");

  const readProvider = useCallback(() => new JsonRpcProvider(QMS_TESTNET.rpcUrls[0], QMS_TESTNET.chainId), []);

  const refreshJobs = useCallback(async () => {
    if (!contractAddress) return;
    setLoading(true);
    try {
      const provider = readProvider();
      const contract = new Contract(contractAddress, escrowArtifact.abi as InterfaceAbi, provider);
      const latestBlock = await provider.getBlockNumber();
      const deploymentBlock = Number(localStorage.getItem(`strangerq-qms-escrow-deployment-block:${contractAddress.toLowerCase()}`) ?? 0);
      const events = await contract.queryFilter("JobCreated", deploymentBlock, latestBlock);
      const loaded: EscrowJob[] = [];
      for (const event of events) {
        if (!("args" in event) || !event.args) continue;
        const args = event.args;
        const id = BigInt(args[0]).toString();
        const record = await contract.getFunction("jobs").staticCall(id) as readonly unknown[];
        loaded.push({
          id,
          requester: String(record[0]),
          provider: String(record[1]),
          commitment: String(record[2]),
          minutes: Number(record[3]),
          deadline: Number(record[4]),
          amountWei: BigInt(record[5] as string | number | bigint),
          status: Number(record[6]),
          txHash: event.transactionHash,
        });
      }
      setJobs(loaded.reverse());
    } catch (error) {
      toast.error("Could not read escrow jobs", { description: error instanceof Error ? error.message : "QMS RPC query failed." });
    } finally {
      setLoading(false);
    }
  }, [contractAddress, readProvider]);

  useEffect(() => {
    void refreshJobs();
    const timer = window.setInterval(() => void refreshJobs(), 20_000);
    return () => window.clearInterval(timer);
  }, [refreshJobs]);

  useEffect(() => {
    const injected = getWalletProvider();
    if (!injected) return;
    void injected.request({ method: "eth_accounts" }).then(accounts => {
      if (Array.isArray(accounts)) setActiveAddress(String(accounts[0] ?? ""));
    }).catch(() => undefined);
    const onAccounts = (...args: unknown[]) => setActiveAddress(Array.isArray(args[0]) ? String(args[0][0] ?? "") : "");
    injected.on?.("accountsChanged", onAccounts);
    return () => injected.removeListener?.("accountsChanged", onAccounts);
  }, []);

  async function getQmsSigner() {
    const account = await connectWallet();
    let chainId = account.chainId;
    if (!isQmsTestnet(chainId)) {
      await switchToQmsTestnet();
      chainId = String(await getWalletProvider()?.request({ method: "eth_chainId" }) ?? "");
    }
    if (!isQmsTestnet(chainId)) throw new Error("Connect your wallet to QMS Testnet (chain 19480).");
    const injected = getWalletProvider();
    if (!injected) throw new Error("No injected EVM wallet is available.");
    const browserProvider = new BrowserProvider(injected as never);
    const code = await browserProvider.getCode(contractAddress);
    if (code === "0x" || keccak256(code) !== keccak256(escrowArtifact.deployedBytecode)) throw new Error("This address no longer has the compiled escrow code on QMS Testnet. Verify the address again after any testnet reset.");
    return browserProvider.getSigner(account.address);
  }

  async function createJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    try {
      if (!/^0x[a-fA-F0-9]{40}$/.test(providerAddress)) throw new Error("Enter a valid provider wallet address.");
      const duration = Math.min(360, Math.max(1, Number(minutes) || 0));
      const amount = parseEther(amountQms);
      if (amount <= 0n) throw new Error("Escrow amount must be greater than zero.");
      const signer = await getQmsSigner();
      setActiveAddress(await signer.getAddress());
      const contract = new Contract(contractAddress, escrowArtifact.abi as InterfaceAbi, signer);
      const tx = await contract.getFunction("createJob")(providerAddress, hexlify(randomBytes(32)), duration, { value: amount });
      toast.info("Escrow job submitted", { description: "Approve the transaction in your wallet; the QMSScan receipt will appear after confirmation." });
      const receipt = await tx.wait();
      if (!receipt || receipt.status !== 1) throw new Error(`Transaction failed: ${tx.hash}`);
      toast.success("Escrow job created", { description: `Transaction ${tx.hash}` });
      setProviderAddress("");
      await refreshJobs();
    } catch (error) {
      toast.error("Could not create escrow job", { description: error instanceof Error ? error.message : "The wallet rejected or failed the transaction." });
    } finally {
      setSending(false);
    }
  }

  async function performAction() {
    if (!actionRequest) return;
    setSending(true);
    try {
      const signer = await getQmsSigner();
      setActiveAddress(await signer.getAddress());
      const contract = new Contract(contractAddress, escrowArtifact.abi as InterfaceAbi, signer);
      const method = {
        accept: "acceptJob",
        complete: "completeJob",
        cancel: "cancelBeforeAcceptance",
        refund: "refundExpired",
      }[actionRequest.kind];
      const tx = await contract.getFunction(method)(actionRequest.job.id);
      toast.info("Escrow action submitted", { description: "Approve in your wallet; waiting for QMS Testnet confirmation." });
      const receipt = await tx.wait();
      if (!receipt || receipt.status !== 1) throw new Error(`Transaction failed: ${tx.hash}`);
      toast.success("Escrow status updated", { description: `Transaction ${tx.hash}` });
      setActionRequest(null);
      await refreshJobs();
    } catch (error) {
      toast.error("Escrow action failed", { description: error instanceof Error ? error.message : "The wallet rejected or failed the transaction." });
    } finally {
      setSending(false);
    }
  }

  return <section className="escrow-jobs" aria-labelledby="escrow-jobs-title">
    <div className="escrow-jobs-heading"><div><span className="eyebrow"><span className="eyebrow-line" /> ON-CHAIN TESTNET FLOW</span><h2 id="escrow-jobs-title">Escrow jobs</h2><p>Only available after the escrow address is verified. Every state-changing action requires your wallet signature.</p></div><button className="secondary-button refresh-jobs" onClick={() => void refreshJobs()} disabled={loading}><RefreshCw size={14} /> {loading ? "Refreshing…" : "Refresh"}</button></div>
    <div className="escrow-warning"><CircleAlert size={16} /><span>Testnet-only and unaudited. “Complete” means the requester authorizes payment—it does not prove GPU work happened or validate a result. Use only test tokens; do not attach private data.</span></div>
    <form className="escrow-create-form" onSubmit={createJob}>
      <label className="field-label">Provider wallet address<input value={providerAddress} onChange={event => setProviderAddress(event.target.value.trim())} placeholder="0x… (provider must accept from this address)" required /></label>
      <div className="escrow-fields"><label className="field-label">Duration <span className="field-hint">1–360 min</span><input type="number" min="1" max="360" value={minutes} onChange={event => setMinutes(event.target.value)} required /></label><label className="field-label">Escrow amount<input type="number" min="0.000000000000000001" step="any" value={amountQms} onChange={event => setAmountQms(event.target.value)} required /></label></div>
      <button className="primary-button" type="submit" disabled={sending || !contractAddress}>{sending ? "Waiting for wallet…" : "Create & fund test job"} <Wallet size={15} /></button>
      <p className="escrow-form-note">Sends a native-QMS transaction to the verified contract. Workload data is not sent; the contract stores a random commitment only.</p>
    </form>
    <div className="escrow-job-list-head"><h3>Recent on-chain jobs</h3><span>{jobs.length} found</span></div>
    {jobs.length === 0 ? <p className="empty-jobs">No job creation events found for this contract yet.</p> : <div className="escrow-job-list">{jobs.map(job => {
      const now = Math.floor(Date.now() / 1000);
      const expired = now >= job.deadline;
      const isRequester = activeAddress.toLowerCase() === job.requester.toLowerCase();
      const isProvider = activeAddress.toLowerCase() === job.provider.toLowerCase();
      const actionFor = job.status === 0 && expired ? "refund" : job.status === 0 && isRequester ? "cancel" : job.status === 0 && isProvider ? "accept" : job.status === 1 && expired ? "refund" : job.status === 1 && isRequester ? "complete" : null;
      const actionLabel = actionFor === "accept" ? "Accept job" : actionFor === "cancel" ? "Cancel & refund" : actionFor === "complete" ? "Confirm completion & pay" : actionFor === "refund" ? "Refund expired job" : "Final";
      return <article className="escrow-job-card" key={job.id}>
        <div className="escrow-job-top"><strong>Job #{job.id}</strong><span className={`job-status status-${job.status}`}>{statusLabel[job.status] ?? "Unknown"}</span></div>
        <div className="escrow-job-data"><span>{formatEther(job.amountWei)} QMS</span><span>{job.minutes} minutes</span><span>Requester {short(job.requester)}</span><span>Provider {short(job.provider)}</span></div>
        <div className="escrow-job-meta"><span>{expired ? "Deadline passed" : `Deadline ${new Date(job.deadline * 1000).toLocaleString()}`}</span><a href={`https://testnet.qmsscan.io/tx/${job.txHash}`} target="_blank" rel="noreferrer">Creation tx <ExternalLink size={11} /></a></div>
        {actionFor && <div className="job-action-row"><span>{actionFor === "complete" ? "Only the requester should confirm completion." : actionFor === "accept" ? "Only the named provider can accept." : "Anyone may trigger the expiry refund to the requester."}</span><button className="secondary-button" onClick={() => setActionRequest({ kind: actionFor, job })} disabled={sending}>{actionLabel} <ArrowRight size={13} /></button></div>}
      </article>;
    })}</div>}
    {actionRequest && <div className="modal-backdrop" role="presentation"><section className="request-modal deploy-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="job-action-title"><div className="modal-top"><span className="eyebrow"><span className="eyebrow-line" /> REVIEW TESTNET TRANSACTION</span><button className="icon-button" onClick={() => setActionRequest(null)} disabled={sending} aria-label="Cancel action">×</button></div><h2 id="job-action-title">{actionRequest.kind === "complete" ? "Release escrow payment?" : actionRequest.kind === "accept" ? "Accept this escrow job?" : actionRequest.kind === "cancel" ? "Cancel and refund?" : "Refund expired escrow?"}</h2><p className="modal-intro">Job #{actionRequest.job.id} · {formatEther(actionRequest.job.amountWei)} QMS · {actionRequest.job.minutes} minutes. Your wallet will show the final transaction details.</p><div className="modal-notice"><CircleAlert size={16} /><span>{actionRequest.kind === "complete" ? "This pays the named provider. The contract does not verify work or results." : "This is a public, irreversible testnet transaction. Ensure this is the intended job and actor before signing."}</span></div><div className="deploy-actions"><button className="secondary-button" onClick={() => setActionRequest(null)} disabled={sending}>Cancel</button><button className="primary-button" onClick={() => void performAction()} disabled={sending}>{sending ? "Waiting for wallet…" : "Request wallet signature"} <Wallet size={15} /></button></div></section></div>}
    <p className="escrow-footnote"><ShieldCheck size={13} /> Escrow event status is public and permanent. The requester and provider should independently agree to terms outside this app.</p>
  </section>;
}
