import {
  createFileRoute,
  ClientOnly,
} from "@tanstack/react-router";

import {
  lazy,
  Suspense,
} from "react";

import type { HotWalletName } from "@/lib/wallet";

const WalletConnectPage = lazy(() =>
  import("@/components/wallet-connect-page.client").then(
    (module) => ({
      default: module.WalletConnectPage,
    }),
  ),
);

const SUPPORTED_HOT_WALLETS = [
  "Trust Wallet",
  "Coinbase Wallet (Base app)",
  "MetaMask",
  "Exodus",
  "Phantom",
  "Atomic Wallet",
  "Guarda",
] as const satisfies readonly HotWalletName[];

function isHotWalletName(
  value: unknown,
): value is HotWalletName {
  return (
    typeof value === "string" &&
    SUPPORTED_HOT_WALLETS.some(
      (wallet) => wallet === value,
    )
  );
}

function WalletConnectRoute() {
  const { wallet } = Route.useSearch();

  return (
    <ClientOnly
      fallback={
        <main className="flex min-h-screen items-center justify-center">
          Loading wallet connection...
        </main>
      }
    >
      <Suspense
        fallback={
          <main className="flex min-h-screen items-center justify-center">
            Loading wallet connection...
          </main>
        }
      >
        <WalletConnectPage selectedWallet={wallet} />
      </Suspense>
    </ClientOnly>
  );
}

export const Route = createFileRoute("/wallet-connect")({
  validateSearch: (search: Record<string, unknown>) => ({
    wallet: isHotWalletName(search.wallet)
      ? search.wallet
      : "MetaMask",
  }),

  head: () => ({
    meta: [
      { title: "Connect Wallet | Walletra" },
      {
        name: "description",
        content:
          "Connect your crypto wallet securely with Walletra.",
      },
    ],
  }),

  component: WalletConnectRoute,
});