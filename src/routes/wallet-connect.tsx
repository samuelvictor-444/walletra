
import { useAppKit, useWalletInfo } from "@reown/appkit/react";
import { useAccount } from "wagmi";

import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";

import { useState } from "react";

import { WalletMark } from "@/components/wallet-mark";
import type { Wallet as WalletRecord } from "@/lib/walletra-data";

import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { WalletraHeader } from "@/components/walletra-header";

import {
  getNetworkName,
  type HotWalletName,
} from "@/lib/wallet";

// Supported hot wallets
const SUPPORTED_HOT_WALLETS = [
  "Trust Wallet",
  "Coinbase Wallet (Base app)",
  "MetaMask",
  "Exodus",
  "Phantom",
  "Atomic Wallet",
  "Guarda",
] as const satisfies readonly HotWalletName[];

// Wallet icon mappings
const WALLET_ICON_MAP: Record<string, string> = {
  "Trust Wallet": "trust",
  MetaMask: "metamask",
  "Coinbase Wallet": "coinbase",
  "Coinbase Wallet (Base app)": "coinbase",
  Exodus: "exodus",
  Phantom: "phantom",
  "Atomic Wallet": "atomic",
  Guarda: "guarda",
  Ledger: "ledger",
  Trezor: "trezor",
  BitBox: "bitbox",
  SafePal: "safepal",
  Bybit: "bybit",
  Tangem: "tangem",
  Ellipal: "ellipal",
  Keystone: "keystone",
  Coldcard: "coldcard",
  Electrum: "electrum",
};

// Validate selected wallet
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

// Normalize wallet names for comparison
function normalizeWalletName(name: string): string {
  const value = name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  if (value.includes("metamask")) return "metamask";
  if (value.includes("trust")) return "trustwallet";
  if (value.includes("coinbase")) return "coinbasewallet";
  if (value.includes("exodus")) return "exodus";
  if (value.includes("phantom")) return "phantom";
  if (value.includes("atomic")) return "atomicwallet";
  if (value.includes("guarda")) return "guarda";

  return value;
}

// Route configuration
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

  component: WalletConnectPage,
});

function WalletConnectPage() {
  const { wallet: selectedWallet } = Route.useSearch();

  const navigate = useNavigate();

  // Reown AppKit
  const { open } = useAppKit();

  // Actual wallet metadata from AppKit
  const { walletInfo } = useWalletInfo();

  // Wagmi connection information
  const {
    address,
    chainId,
    isConnected,
    connector,
  } = useAccount();

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /*
   * Wallet identification priority:
   *
   * 1. AppKit wallet metadata (useful for WalletConnect/mobile).
   * 2. Wagmi connector name (useful for browser extensions).
   */
  const detectedWalletName =
    walletInfo?.name?.trim() ||
    connector?.name?.trim() ||
    "";

  const normalizedDetectedWallet =
    normalizeWalletName(detectedWalletName);

  const normalizedSelectedWallet =
    normalizeWalletName(selectedWallet);

  // Check whether the actual connected wallet matches the selection
  const isSelectedWalletConnected =
    isConnected &&
    Boolean(address) &&
    Boolean(detectedWalletName) &&
    normalizedDetectedWallet === normalizedSelectedWallet;

  // Check whether another wallet is connected
  const anotherWalletIsConnected =
    isConnected &&
    Boolean(address) &&
    !isSelectedWalletConnected;

  // Determine whether the actual mobile wallet could be identified
  const walletIdentityUnknown =
    anotherWalletIsConnected &&
    (
      !detectedWalletName ||
      normalizedDetectedWallet === "walletconnect"
    );

  // Get the selected wallet icon
  function getSelectedWalletMark(
    name: string,
  ): WalletRecord {
    return {
      name,
      description: "",
      icon: WALLET_ICON_MAP[name] ?? "",
    } as WalletRecord;
  }

  // Open Reown AppKit
  async function handleConnect() {
    if (loading) return;

    setLoading(true);
    setError("");

    try {
      await open({
        view: "Connect",
        namespace: "eip155",
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to open wallet connection.",
      );
    } finally {
      setLoading(false);
    }
  }

  // Open security demonstration
  function handleOpenVerification() {
    navigate({
      to: "/wallet-verification",
      search: {
        wallet: selectedWallet,
      },
    });
  }

  // Convert numeric chain ID to hexadecimal
  const chainIdHex = chainId
    ? `0x${chainId.toString(16)}`
    : "";

  // Get readable network name
  const networkName = chainIdHex
    ? getNetworkName(chainIdHex)
    : "Unknown Network";

  return (
    <>
      <WalletraHeader backTo="/hot-wallets" />

      <main className="selection-main">
        <div className="page-container">

          {/* Page introduction */}
          <header className="page-intro">
            <span className="section-eyebrow">
              WALLET CONNECTION
            </span>

            <h1>Connect {selectedWallet}</h1>

            <p>
              Connect your selected wallet to explore Web3
              with Walletra.
            </p>
          </header>

          {/* Wallet connection card */}
          <div className="mx-auto max-w-lg rounded-2xl border border-border bg-card p-6 text-center shadow-sm">

            {/* Selected wallet icon */}
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl">
              <WalletMark
                wallet={getSelectedWalletMark(selectedWallet)}
              />
            </div>

            <h2 className="text-xl font-semibold">
              {selectedWallet} Wallet
            </h2>

            {/* Selected wallet is connected */}
            {isSelectedWalletConnected ? (
              <>
                <CheckCircle2
                  size={32}
                  className="mx-auto mb-3 text-green-500"
                />

                <h2 className="text-xl font-semibold">
                  {selectedWallet} Connected
                </h2>

                <p className="mt-4 text-sm text-muted-foreground">
                  Wallet Address
                </p>

                <p className="mt-1 break-all font-mono text-sm">
                  {address}
                </p>

                <p className="mt-4 text-sm text-muted-foreground">
                  Network
                </p>

                <p className="mt-1 font-mono text-sm">
                  {networkName}
                </p>

                <p className="mt-2 text-xs text-muted-foreground">
                  Chain ID: {chainId}
                </p>

                <div className="mt-5 rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                  Your wallet is connected. Walletra only
                  accesses public account information through
                  the approved wallet connection.
                </div>

                <button
                  type="button"
                  onClick={handleOpenVerification}
                  className="mt-6 w-full rounded-lg bg-primary px-5 py-3 font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Open Security Demonstration
                </button>
              </>

            ) : (

              /* Another wallet is connected or no wallet is connected */
              <>
                {anotherWalletIsConnected ? (
                  <div className="mt-4 rounded-lg border border-border bg-muted p-4 text-left">

                    <div className="flex items-center gap-2">
                      <AlertCircle
                        size={18}
                        className="shrink-0 text-amber-500"
                      />

                      <p className="text-sm font-medium">
                        {walletIdentityUnknown
                          ? "Connected wallet not identified"
                          : "A different wallet is connected"}
                      </p>
                    </div>

                    <p className="mt-2 text-sm text-muted-foreground">
                      Connected wallet:{" "}
                      <span className="font-medium text-foreground">
                        {walletIdentityUnknown
                          ? "WalletConnect"
                          : detectedWalletName}
                      </span>
                    </p>

                    <p className="mt-2 text-sm text-muted-foreground">
                      {walletIdentityUnknown
                        ? "AppKit has not supplied the actual mobile wallet name. We cannot confirm which wallet is connected yet."
                        : `You selected ${selectedWallet}. Choose that wallet in AppKit to connect it.`}
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Connect your {selectedWallet} wallet
                    to continue.
                  </p>
                )}

                {/* Single connection button */}
                <button
                  type="button"
                  onClick={handleConnect}
                  disabled={loading}
                  className="mt-6 flex w-full items-center justify-center gap-3 rounded-lg bg-primary px-5 py-3 font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <WalletMark
                    wallet={getSelectedWalletMark(selectedWallet)}
                  />

                  <span>
                    {loading
                      ? "Opening wallet..."
                      : anotherWalletIsConnected
                        ? `Choose ${selectedWallet}`
                        : `Connect ${selectedWallet}`}
                  </span>
                </button>

                <p className="mt-3 text-xs text-muted-foreground">
                  Powered by Reown AppKit.
                </p>
              </>
            )}

            {/* Error message */}
            {error && (
              <p
                role="alert"
                className="mt-4 text-sm text-destructive"
              >
                {error}
              </p>
            )}

            {/* Back navigation */}
            <Link
              to="/hot-wallets"
              className="mt-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft size={16} />
              Back to wallets
            </Link>

          </div>
        </div>
      </main>
    </>
  );
}
