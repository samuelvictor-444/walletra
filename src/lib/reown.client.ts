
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

export const networks: [AppKitNetwork, ...AppKitNetwork[]] = [
  ...evmNetworks,
  solana,
  solanaTestnet,
  solanaDevnet,
];

export const wagmiAdapter = new WagmiAdapter({
  projectId,
  networks: evmNetworks,
  ssr: true,
});

export const wagmiConfig = wagmiAdapter.wagmiConfig;

export const solanaAdapter = new SolanaAdapter();

const appUrl = import.meta.env["VITE_APP_URL"] ||
  (import.meta.env.DEV
    ? "http://localhost:8080"
    : "https://waletra.vercel.app");
    

export const appKit = createAppKit({
  adapters: [wagmiAdapter, solanaAdapter],
  projectId,
  networks,

  // Promote Coinbase Wallet in the wallet selector.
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
