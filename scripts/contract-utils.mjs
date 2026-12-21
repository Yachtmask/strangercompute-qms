import { readFileSync } from "node:fs";
import solc from "solc";

export function compileEscrow() {
  const source = readFileSync(new URL("../contracts/ComputeJobEscrow.sol", import.meta.url), "utf8");
  const input = {
    language: "Solidity",
    sources: { "contracts/ComputeJobEscrow.sol": { content: source } },
    settings: {
      optimizer: { enabled: true, runs: 200 },
      evmVersion: "prague",
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object", "evm.deployedBytecode.object", "metadata"] } },
    },
  };
  const output = JSON.parse(solc.compile(JSON.stringify(input)));
  const diagnostics = output.errors ?? [];
  const errors = diagnostics.filter(item => item.severity === "error");
  for (const warning of diagnostics.filter(item => item.severity !== "error")) {
    console.warn(`[solc warning] ${warning.formattedMessage.trim()}`);
  }
  if (errors.length) throw new Error(errors.map(item => item.formattedMessage).join("\n"));
  const artifact = output.contracts?.["contracts/ComputeJobEscrow.sol"]?.ComputeJobEscrow;
  if (!artifact?.evm?.bytecode?.object || !artifact.evm.deployedBytecode?.object || !artifact.abi) throw new Error("Solidity compiler did not produce creation/runtime bytecode and ABI.");
  return { abi: artifact.abi, bytecode: `0x${artifact.evm.bytecode.object}`, deployedBytecode: `0x${artifact.evm.deployedBytecode.object}`, metadata: artifact.metadata };
}
