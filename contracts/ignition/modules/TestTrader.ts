import { buildModule } from '@nomicfoundation/ignition-core';

const TestTraderModule = buildModule('TestTraderModule', (m) => {
  // Replace with the actual Aqua contract address or deployment
  const aqua = m.getParameter('AQUA');
  const tokens = m.getParameter('TOKENS');

  const testTrader = m.contract('TestTrader', [aqua, tokens]);

  return { testTrader };
});

export default TestTraderModule;
