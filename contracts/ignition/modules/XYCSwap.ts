import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("XYCSwapModule", (m) => {
  //const aquaAddress = m.getParameter("aquaAddress");

  const xycSwap = m.contract("XYCSwap", ["0x499943e74fb0ce105688beee8ef2abec5d936d31"]);

  return { xycSwap };
});