import { mkdirSync, writeFileSync } from "node:fs";
import { compileEscrow } from "./contract-utils.mjs";

const compiled = compileEscrow();
const destination = new URL("../contracts/artifacts/ComputeJobEscrow.json", import.meta.url);
mkdirSync(new URL("../contracts/artifacts/", import.meta.url), { recursive: true });
writeFileSync(destination, `${JSON.stringify({ contractName: "ComputeJobEscrow", sourceName: "contracts/ComputeJobEscrow.sol", compiler: "0.8.30", evmVersion: "prague", abi: compiled.abi, bytecode: compiled.bytecode, deployedBytecode: compiled.deployedBytecode }, null, 2)}\n`);
console.log(`Compiled ComputeJobEscrow with solc 0.8.30 for Prague EVM; bytecode bytes: ${(compiled.bytecode.length - 2) / 2}`);
