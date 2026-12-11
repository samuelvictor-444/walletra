import { createAppKit } from "@reown/appkit/react";
import { WagmiAdapter } from "@reown/appkit-adapter-wagmi";

import {
  mainnet,
  sepolia,
  polygon,
  bsc,
  base,
  arbitrum,
  type AppKitNetwork,
} from "@reown/appkit/networks";


const projectId = import.meta.env["VITE_REOWN_PROJECT_ID"];

if (!projectId) {
  throw new Error(
    "Missing VITE_REOWN_PROJECT_ID. Check your .env file.",
  );
}

export const networks: [AppKitNetwork, ...AppKitNetwork[]] = [
  mainnet,
  sepolia,
  polygon,
  bsc,
  base,
  arbitrum,
];


export const wagmiAdapter = new WagmiAdapter({
  projectId,
  networks,
  ssr: true,
});

export const wagmiConfig = wagmiAdapter.wagmiConfig;

const appUrl =
  import.meta.env["VITE_APP_URL"] || "http://localhost:3000";

export const appKit = createAppKit({
  adapters: [wagmiAdapter],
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