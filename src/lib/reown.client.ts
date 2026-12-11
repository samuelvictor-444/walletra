
import { createAppKit } from "@reown/appkit/react";
import { WagmiAdapter } from "@reown/appkit-adapter-wagmi";
import { SolanaAdapter } from "@reown/appkit-adapter-solana/react";

import {
  mainnet,
  sepolia,
  polygon,
  bsc,
  base,
  arbitrum,
  solana,
  solanaTestnet,
  solanaDevnet,
  type AppKitNetwork,
} from "@reown/appkit/networks";

const projectId = import.meta.env["VITE_REOWN_PROJECT_ID"];

if (!projectId) {
  throw new Error(
    "Missing VITE_REOWN_PROJECT_ID. Check your .env file.",
  );
}

// EVM networks
export const evmNetworks: [AppKitNetwork, ...AppKitNetwork[]] = [
  mainnet,
  sepolia,
  polygon,
  bsc,
  base,
  arbitrum,
];

// Solana + EVM networks
export const networks: [AppKitNetwork, ...AppKitNetwork[]] = [
  ...evmNetworks,
  solana,
  solanaTestnet,
  solanaDevnet,
];

// EVM adapter
export const wagmiAdapter = new WagmiAdapter({
  projectId,
  networks: evmNetworks,
  ssr: true,
});

export const wagmiConfig = wagmiAdapter.wagmiConfig;

// Solana adapter
export const solanaAdapter = new SolanaAdapter();

const appUrl =
  import.meta.env["VITE_APP_URL"] || "http://localhost:3000";

// Initialise AppKit with both adapters
export const appKit = createAppKit({
  adapters: [wagmiAdapter, solanaAdapter],
  projectId,
  networks,

  metadata: {
    name: "Walletra",
    description: "Your wallet. Your Web3.",
    url: appUrl,
    icons: [`${appUrl}/favicon.ico`],
  },

  features: {
    analytics: true,
  },

  themeMode: "dark",
});
