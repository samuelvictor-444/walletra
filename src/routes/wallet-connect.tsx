
import {
  createFileRoute,
  ClientOnly,
} from "@tanstack/react-router";

import {
  lazy,
  Suspense,
} from "react";

import { LoaderCircle } from "lucide-react";

import type { ConnectableWalletName } from "@/lib/wallet";

const WalletConnectPage = lazy(() =>
  import("@/components/wallet-connect-page.client").then(
    (module) => ({
      default: module.WalletConnectPage,
    }),
  ),
);

const SUPPORTED_WALLETS = [
  "Trust Wallet",
  "Coinbase Wallet (Base app)",
  "MetaMask",
  "Exodus",
  "Phantom",
  "Atomic Wallet",
  "Guarda",
  "Ledger Live",
  "Ledger",
  "Trezor",
  "Tangem",
  "ELLIPAL",
  "SafePal",
  "Keystone",
  "COLDCARD",
  "BitBox",
] as const satisfies readonly ConnectableWalletName[];

function isConnectableWalletName(
  value: unknown,
): value is ConnectableWalletName {
  return (
    typeof value === "string" &&
    SUPPORTED_WALLETS.some(
      (wallet) => wallet === value,
    )
  );
}

function WalletLoadingSpinner() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <LoaderCircle
        size={32}
        className="animate-spin text-primary"
        aria-label="Loading"
      />
    </main>
  );
}

function WalletConnectRoute() {
  const { wallet } = Route.useSearch();

  return (
    <ClientOnly fallback={<WalletLoadingSpinner />}>
      <Suspense fallback={<WalletLoadingSpinner />}>
        <WalletConnectPage selectedWallet={wallet} />
      </Suspense>
    </ClientOnly>
  );
}

export const Route = createFileRoute("/wallet-connect")({
  validateSearch: (search: Record<string, unknown>) => ({
    wallet: isConnectableWalletName(search["wallet"])
      ? search["wallet"]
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
