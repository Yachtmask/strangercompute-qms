import { describe, expect, it } from "vitest";
import { explorerTransactionUrl, isQmsTestnet, QMS_TESTNET, shortAddress } from "../client/src/lib/qms";

describe("QMS Testnet helpers", () => {
  it("uses the official documented chain identity", () => {
    expect(QMS_TESTNET.chainId).toBe(19480);
    expect(QMS_TESTNET.chainIdHex).toBe("0x4c18");
    expect(isQmsTestnet("0x4c18")).toBe(true);
    expect(isQmsTestnet("0x1")).toBe(false);
    expect(isQmsTestnet(undefined)).toBe(false);
  });

  it("builds a transaction explorer link", () => {
    expect(explorerTransactionUrl("0xabc")).toBe("https://testnet.qmsscan.io/tx/0xabc");
    expect(explorerTransactionUrl("a/b")).toContain("a%2Fb");
  });

  it("shortens an address without hiding the ends", () => {
    expect(shortAddress("0x1234567890abcdef12345678")).toBe("0x1234…5678");
  });
});
