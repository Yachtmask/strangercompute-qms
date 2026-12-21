import { afterEach, beforeEach, describe, expect, it } from "vitest";
import ganache from "ganache";
import { BrowserProvider, ContractFactory, parseEther, keccak256, toUtf8Bytes } from "ethers";
import { compileEscrow } from "../scripts/contract-utils.mjs";

let ganacheProvider: ReturnType<typeof ganache.provider>;
let provider: BrowserProvider;
let requester: Awaited<ReturnType<BrowserProvider["getSigner"]>>;
let gpuOwner: Awaited<ReturnType<BrowserProvider["getSigner"]>>;
let stranger: Awaited<ReturnType<BrowserProvider["getSigner"]>>;
let contract: any;

const workloadCommitment = keccak256(toUtf8Bytes("non-sensitive-test-commitment"));

beforeEach(async () => {
  ganacheProvider = ganache.provider({ logging: { quiet: true }, chain: { hardfork: "shanghai" }, wallet: { totalAccounts: 3, defaultBalance: 100 } });
  provider = new BrowserProvider(ganacheProvider as never);
  requester = await provider.getSigner(0);
  gpuOwner = await provider.getSigner(1);
  stranger = await provider.getSigner(2);
  const artifact = compileEscrow();
  const factory = new ContractFactory(artifact.abi, artifact.bytecode, requester);
  contract = await factory.deploy();
  await contract.waitForDeployment();
});

afterEach(async () => {
  await ganacheProvider.disconnect();
});

describe("ComputeJobEscrow", () => {
  it("locks native value, accepts only the named provider, and pays provider on requester completion", async () => {
    const providerAddress = await gpuOwner.getAddress();
    const amount = parseEther("1");
    const create = await contract.createJob(providerAddress, workloadCommitment, 5, { value: amount });
    await create.wait();
    const opened = await contract.jobs(1);
    expect(opened.requester).toBe(await requester.getAddress());
    expect(opened.provider).toBe(providerAddress);
    expect(opened.escrowAmount).toBe(amount);
    expect(opened.status).toBe(0n);

    await expect(contract.connect(stranger).acceptJob(1)).rejects.toThrow();
    await (await contract.connect(gpuOwner).acceptJob(1)).wait();
    expect((await contract.jobs(1)).status).toBe(1n);

    const balanceBefore = await provider.getBalance(providerAddress);
    const completionReceipt = await (await contract.completeJob(1)).wait();
    expect(completionReceipt).not.toBeNull();
    expect(await provider.getBalance(providerAddress, completionReceipt!.blockNumber)).toBe(balanceBefore + amount);
    const completed = await contract.jobs(1);
    expect(completed.status).toBe(2n);
    expect(completed.escrowAmount).toBe(0n);
  });

  it("refunds the requester when cancelled before provider acceptance", async () => {
    const amount = parseEther("0.25");
    await (await contract.createJob(await gpuOwner.getAddress(), workloadCommitment, 2, { value: amount })).wait();
    await (await contract.cancelBeforeAcceptance(1)).wait();
    const job = await contract.jobs(1);
    expect(job.status).toBe(3n);
    expect(job.escrowAmount).toBe(0n);
  });

  it("allows an expired accepted job to be refunded once and only once", async () => {
    const amount = parseEther("0.5");
    await (await contract.createJob(await gpuOwner.getAddress(), workloadCommitment, 1, { value: amount })).wait();
    await (await contract.connect(gpuOwner).acceptJob(1)).wait();
    await ganacheProvider.request({ method: "evm_increaseTime", params: [4000] });
    await ganacheProvider.request({ method: "evm_mine", params: [] });
    await (await contract.connect(stranger).refundExpired(1)).wait();
    const job = await contract.jobs(1);
    expect(job.status).toBe(3n);
    expect(job.escrowAmount).toBe(0n);
    await expect(contract.refundExpired(1)).rejects.toThrow();
  });

  it("rejects zero provider, zero commitment, and zero escrow", async () => {
    const requesterAddress = await requester.getAddress();
    await expect(contract.createJob("0x0000000000000000000000000000000000000000", workloadCommitment, 2, { value: 1 })).rejects.toThrow();
    await expect(contract.createJob(await gpuOwner.getAddress(), `0x${"00".repeat(32)}`, 2, { value: 1 })).rejects.toThrow();
    await expect(contract.createJob(await gpuOwner.getAddress(), workloadCommitment, 2)).rejects.toThrow();
    await expect(contract.createJob(requesterAddress, workloadCommitment, 2, { value: 1 })).rejects.toThrow();
  });

  it("rejects settlement by non-requesters", async () => {
    await (await contract.createJob(await gpuOwner.getAddress(), workloadCommitment, 3, { value: parseEther("0.1") })).wait();
    await (await contract.connect(gpuOwner).acceptJob(1)).wait();
    await expect(contract.connect(stranger).completeJob(1)).rejects.toThrow();
  });
});
