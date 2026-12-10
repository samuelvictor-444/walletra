import { createFileRoute } from "@tanstack/react-router";

import { WalletDirectory } from "@/components/wallet-directory";
import { WalletraHeader } from "@/components/walletra-header";
import { hotWallets } from "@/lib/walletra-data";

export const Route = createFileRoute("/hot-wallets")({
  head: () => ({
    meta: [
      { title: "Explore Hot Wallets | Walletra" },
      { name: "description", content: "Search mobile and browser-based wallets in Walletra’s hot wallet directory." },
      { property: "og:title", content: "Explore Hot Wallets | Walletra" },
      { property: "og:description", content: "Browse and search supported hot wallet providers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HotWalletsPage,
});

function HotWalletsPage() {
  return (
    <>
      <WalletraHeader backTo="/connect" />
      <WalletDirectory
        title="Explore Hot Wallets"
        description="Choose your preferred wallet from our supported wallet directory."
        placeholder="Search your wallet..."
        wallets={hotWallets}
      />
    </>
  );
}