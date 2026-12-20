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

export const evmNetworks: [AppKitNetwork, ...AppKitNetwork[]] = [
  mainnet,
  sepolia,
  polygon,
  bsc,
  base,
  arbitrum,
];

// Solana network definitions are compatible at runtime,
// but their TypeScript definitions can conflict with AppKitNetwork.
const solanaNetworks = [
  solana as unknown as AppKitNetwork,
  solanaTestnet as unknown as AppKitNetwork,
  solanaDevnet as unknown as AppKitNetwork,
];

export const networks: [AppKitNetwork, ...AppKitNetwork[]] = [
  ...evmNetworks,
  ...solanaNetworks,
];

export const wagmiAdapter = new WagmiAdapter({
  projectId,
  networks: evmNetworks,
  ssr: true,
});

export const wagmiConfig = wagmiAdapter.wagmiConfig;

export const solanaAdapter = new SolanaAdapter();

const appUrl =
  import.meta.env["VITE_APP_URL"] ||
  (import.meta.env.DEV
    ? "http://localhost:8080"
    : "https://waletra.vercel.app");

export const appKit = createAppKit({
  adapters: [wagmiAdapter, solanaAdapter],
  projectId,
  networks,

  featuredWalletIds: [
    // Coinbase Wallet
    "fd20dc426fb37566d803205b19bbc1d4096b248ac04548e3cfb6b3a38bd033aa",

    // SafePal
    "0b415a746fb9ee99cce155c2ceca0c6f6061b1dbca2d722b3ba16381d0562150",
  ],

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
