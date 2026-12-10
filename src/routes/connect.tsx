import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { WalletraHeader } from "@/components/walletra-header";
import { WalletTypeArt } from "@/components/wallet-mark";

export const Route = createFileRoute("/connect")({
  head: () => ({
    meta: [
      { title: "Choose a Wallet Type | Walletra" },
      { name: "description", content: "Choose between mobile and browser wallets or hardware wallets." },
      { property: "og:title", content: "Choose a Wallet Type | Walletra" },
      { property: "og:description", content: "Explore hot and cold wallet directories with Walletra." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WalletTypePage,
});

function WalletTypePage() {
  return (
    <>
      <WalletraHeader backTo="/" />
      <main className="selection-main">
        <div className="page-container">
          <header className="page-intro">
            <span className="section-eyebrow">ONE GATEWAY. MULTIPLE POSSIBILITIES.</span>
            <h1>Connect Your Wallet</h1>
            <p>Choose the type of wallet you want to explore with Walletra.</p>
          </header>
          <div className="type-grid">
            <Link className="type-card" to="/hot-wallets">
              <WalletTypeArt type="hot" />
              <h2 className="type-title">Hot Wallet</h2>
              <p className="type-description">Mobile and browser-based cryptocurrency wallets.</p>
              <span className="type-link">Explore hot wallets <ArrowRight size={17} aria-hidden="true" /></span>
            </Link>
            <Link className="type-card" to="/cold-wallets">
              <WalletTypeArt type="cold" />
              <h2 className="type-title">Cold Wallet</h2>
              <p className="type-description">Hardware wallets and offline storage devices.</p>
              <span className="type-link">Explore cold wallets <ArrowRight size={17} aria-hidden="true" /></span>
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}