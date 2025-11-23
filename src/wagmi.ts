import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { http } from 'wagmi';
import { sepolia } from 'wagmi/chains';

export const config = getDefaultConfig({
  appName: 'My RainbowKit App',
  projectId: 'b26540466cf20b08f30a6c34fca2231d',
  chains: [sepolia],
  transports: {
    [sepolia.id]: http('https://0xrpc.io/sep'),
  },
  ssr: false
});