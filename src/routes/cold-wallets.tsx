import { createFileRoute } from "@tanstack/react-router";

import { WalletDirectory } from "@/components/wallet-directory";
import { WalletraHeader } from "@/components/walletra-header";
import { coldWallets } from "@/lib/walletra-data";

export const Route = createFileRoute("/cold-wallets")({
  head: () => ({
    meta: [
      { title: "Explore Cold Wallets | Walletra" },
      { name: "description", content: "Search hardware wallets and offline storage options in Walletra’s cold wallet directory." },
      { property: "og:title", content: "Explore Cold Wallets | Walletra" },
      { property: "og:description", content: "Browse and search supported hardware wallet providers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ColdWalletsPage,
});

function ColdWalletsPage() {
  return (
    <>
      <WalletraHeader backTo="/connect" />
      <WalletDirectory
        title="Explore Cold Wallets"
        description="Discover supported hardware wallets and offline storage solutions."
        placeholder="Search hardware wallet..."
        wallets={coldWallets}
      />
    </>
  );
}