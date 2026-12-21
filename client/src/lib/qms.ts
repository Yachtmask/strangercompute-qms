export const QMS_TESTNET = {
  chainId: 19480,
  chainIdHex: "0x4c18",
  chainName: "QMS Testnet",
  rpcUrls: ["https://rpc.testnet.qms.finance"],
  blockExplorerUrls: ["https://testnet.qmsscan.io"],
  nativeCurrency: { name: "QMS", symbol: "QMS", decimals: 18 },
} as const;

export type Eip1193Provider = {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
  on?(event: string, listener: (...args: unknown[]) => void): void;
  removeListener?(event: string, listener: (...args: unknown[]) => void): void;
};

declare global {
  interface Window { ethereum?: Eip1193Provider }
}

export function getWalletProvider(): Eip1193Provider | undefined {
  return typeof window === "undefined" ? undefined : window.ethereum;
}

export function shortAddress(address: string): string {
  return address.length > 12 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
}

export async function connectWallet(): Promise<{ address: string; chainId: string }> {
  const provider = getWalletProvider();
  if (!provider) throw new Error("No EVM wallet detected. Open this app in a browser with MetaMask or another injected wallet.");
  const accounts = await provider.request({ method: "eth_requestAccounts" }) as string[];
  if (!Array.isArray(accounts) || !accounts[0]) throw new Error("The wallet did not return an account.");
  const chainId = await provider.request({ method: "eth_chainId" }) as string;
  return { address: accounts[0], chainId };
}

export async function switchToQmsTestnet(): Promise<void> {
  const provider = getWalletProvider();
  if (!provider) throw new Error("No EVM wallet detected.");
  try {
    await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: QMS_TESTNET.chainIdHex }] });
  } catch (error) {
    const code = (error as { code?: number } | null)?.code;
    if (code !== 4902) throw error;
    await provider.request({ method: "wallet_addEthereumChain", params: [QMS_TESTNET] });
  }
}

export function explorerTransactionUrl(hash: string): string {
  return `${QMS_TESTNET.blockExplorerUrls[0]}/tx/${encodeURIComponent(hash)}`;
}

export function isQmsTestnet(chainId: string | null | undefined): boolean {
  return chainId?.toLowerCase() === QMS_TESTNET.chainIdHex;
}

export type LocalDemoEntry = {
  id: string;
  role: "requester" | "provider";
  summary: string;
  minutes: number;
  createdAt: string;
};

const DEMO_KEY = "strangerq-demo-entries-v1";
export function readLocalDemoEntries(): LocalDemoEntry[] {
  try {
    const stored = localStorage.getItem(DEMO_KEY);
    return stored ? JSON.parse(stored) as LocalDemoEntry[] : [];
  } catch {
    return [];
  }
}

export function saveLocalDemoEntry(entry: LocalDemoEntry): void {
  const previous = readLocalDemoEntries();
  localStorage.setItem(DEMO_KEY, JSON.stringify([entry, ...previous].slice(0, 8)));
}
