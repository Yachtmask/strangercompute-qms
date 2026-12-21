const QMS_RPC_URL = process.env.QMS_RPC_URL ?? "https://rpc.testnet.qms.finance";
const QMS_CHAIN_ID = 19480;

export type QmsNetworkStatus = {
  chainId: number;
  latestBlock: string;
  explorerUrl: string;
  rpcUrl: string;
  observedAt: string;
};

async function rpcRequest(method: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(QMS_RPC_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: [] }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`QMS RPC returned HTTP ${response.status}`);
    const payload = await response.json() as {
      result?: unknown;
      error?: { message?: string };
    };
    if (payload.error) throw new Error(payload.error.message ?? "QMS RPC error");
    if (typeof payload.result !== "string") throw new Error(`Invalid ${method} response`);
    return payload.result;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getQmsNetworkStatus(): Promise<QmsNetworkStatus> {
  const [chainHex, blockHex] = await Promise.all([
    rpcRequest("eth_chainId"),
    rpcRequest("eth_blockNumber"),
  ]);
  const chainId = Number.parseInt(chainHex, 16);
  const blockNumber = BigInt(blockHex);
  if (!Number.isSafeInteger(chainId) || chainId !== QMS_CHAIN_ID) {
    throw new Error(`Unexpected QMS RPC chain ID: ${chainHex}`);
  }
  return {
    chainId,
    latestBlock: blockNumber.toString(),
    explorerUrl: "https://testnet.qmsscan.io",
    rpcUrl: QMS_RPC_URL,
    observedAt: new Date().toISOString(),
  };
}
