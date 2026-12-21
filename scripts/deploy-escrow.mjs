import { JsonRpcProvider, Wallet, formatEther } from "ethers";
import { compileEscrow } from "./contract-utils.mjs";

const RPC_URL = "https://rpc.testnet.qms.finance";
const EXPECTED_CHAIN_ID = 19480n;
const key = process.env.QMS_DEPLOYER_PRIVATE_KEY;
if (!key || !/^0x[0-9a-fA-F]{64}$/.test(key)) {
  throw new Error("QMS_DEPLOYER_PRIVATE_KEY is missing or malformed. Provide a throwaway Testnet-only key through the secure input flow.");
}

const { abi, bytecode } = compileEscrow();
const provider = new JsonRpcProvider(RPC_URL, Number(EXPECTED_CHAIN_ID), { staticNetwork: true });
const network = await provider.getNetwork();
if (network.chainId !== EXPECTED_CHAIN_ID) throw new Error(`Refusing to continue: expected QMS Testnet ${EXPECTED_CHAIN_ID}, got ${network.chainId}.`);
const wallet = new Wallet(key, provider);
const [balance, feeData, gasEstimate] = await Promise.all([
  provider.getBalance(wallet.address),
  provider.getFeeData(),
  provider.estimateGas({ from: wallet.address, data: bytecode }),
]);
const maxFee = feeData.maxFeePerGas ?? feeData.gasPrice;
if (maxFee === null) throw new Error("QMS RPC did not provide a gas price estimate.");
const maxCost = gasEstimate * maxFee;
console.log(JSON.stringify({
  mode: process.argv.includes("--broadcast") ? "broadcast-requested" : "preflight-only",
  network: "QMS Testnet",
  chainId: network.chainId.toString(),
  rpcUrl: RPC_URL,
  deployer: wallet.address,
  balanceQms: formatEther(balance),
  estimatedGas: gasEstimate.toString(),
  maxEstimatedFeeQms: formatEther(maxCost),
  bytecodeBytes: (bytecode.length - 2) / 2,
}, null, 2));

if (!process.argv.includes("--broadcast")) {
  console.log("Preflight only: no transaction was sent. Use --broadcast only after explicit user confirmation.");
  await provider.destroy();
  process.exit(0);
}
if (balance < maxCost) throw new Error("The deployer balance is below the estimated maximum deployment fee.");
const factory = new (await import("ethers")).ContractFactory(abi, bytecode, wallet);
const contract = await factory.deploy({ gasLimit: gasEstimate * 120n / 100n, maxFeePerGas: maxFee });
const txHash = contract.deploymentTransaction()?.hash;
if (!txHash) throw new Error("Deployment transaction was not created.");
console.log(JSON.stringify({ submittedTransaction: txHash, explorerUrl: `https://testnet.qmsscan.io/tx/${txHash}` }));
const receipt = await contract.deploymentTransaction().wait();
if (!receipt || receipt.status !== 1) throw new Error(`Deployment transaction failed: ${txHash}`);
const address = await contract.getAddress();
const deployedCode = await provider.getCode(address);
if (deployedCode === "0x") throw new Error(`Receipt succeeded but no code was found at ${address}.`);
console.log(JSON.stringify({
  status: "deployed",
  network: "QMS Testnet",
  chainId: network.chainId.toString(),
  address,
  transactionHash: txHash,
  blockNumber: receipt.blockNumber,
  explorerContractUrl: `https://testnet.qmsscan.io/address/${address}`,
  explorerTransactionUrl: `https://testnet.qmsscan.io/tx/${txHash}`,
}, null, 2));
await provider.destroy();
