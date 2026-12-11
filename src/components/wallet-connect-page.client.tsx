
import { useAppKit, useWalletInfo } from "@reown/appkit/react";
import {
  useConnection,
  useDisconnect,
  WagmiProvider,
} from "wagmi";
import { wagmiConfig } from "@/lib/reown.client";

import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { WalletMark } from "@/components/wallet-mark";
import type { Wallet as WalletRecord } from "@/lib/walletra-data";

import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import { WalletraHeader } from "@/components/walletra-header";

import {
  getNetworkName,
  type HotWalletName,
} from "@/lib/wallet";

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
  "Ledger Live": "ledger",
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

function normalizeWalletName(name: string): string {
  const value = name.toLowerCase().replace(/[^a-z0-9]/g, "");

  if (value.includes("metamask")) return "metamask";
  if (value.includes("trust")) return "trustwallet";
  if (value.includes("coinbase")) return "coinbasewallet";
  if (value.includes("exodus")) return "exodus";
  if (value.includes("phantom")) return "phantom";
  if (value.includes("atomic")) return "atomicwallet";
  if (value.includes("guarda")) return "guarda";

  return value;
}

function getSelectedWalletMark(name: string): WalletRecord {
  return {
    name,
    description: "",
    icon: WALLET_ICON_MAP[name] ?? "",
  } as WalletRecord;
}

export function WalletConnectPage({
  selectedWallet,
}: {
  selectedWallet: HotWalletName;
}) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <WalletConnectContent selectedWallet={selectedWallet} />
    </WagmiProvider>
  );
}

function WalletConnectContent({
  selectedWallet,
}: {
  selectedWallet: HotWalletName;
}) {
  const navigate = useNavigate();

  const { open } = useAppKit();
  const { walletInfo } = useWalletInfo();

  const {
    address,
    chainId,
    isConnected,
    isConnecting,
    connector,
  } = useConnection();

  const {
    disconnect,
    isPending: disconnecting,
  } = useDisconnect();

  const [openingWallet, setOpeningWallet] = useState(false);
  const [error, setError] = useState("");

  // Android wallet return detection.
  const [hasAttemptedConnection, setHasAttemptedConnection] =
    useState(false);

  const [leftBrowserForWallet, setLeftBrowserForWallet] =
    useState(false);

  const [returnedFromWallet, setReturnedFromWallet] =
    useState(false);

  // Covers opening AppKit and the actual wallet connection.
  const loading = openingWallet || isConnecting;

  // Detect when Chrome is sent to the background
  // and when the user returns from the wallet app.
  useEffect(() => {
    if (!hasAttemptedConnection) return;

    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        setLeftBrowserForWallet(true);
        return;
      }

      if (
        document.visibilityState === "visible" &&
        leftBrowserForWallet
      ) {
        setReturnedFromWallet(true);
      }
    }

    function handleWindowFocus() {
      if (leftBrowserForWallet) {
        setReturnedFromWallet(true);
      }
    }

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange,
    );

    window.addEventListener("focus", handleWindowFocus);

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );

      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [hasAttemptedConnection, leftBrowserForWallet]);

  // Clear the return message once the connection succeeds.
  useEffect(() => {
    if (!isConnected || !address) return;

    setHasAttemptedConnection(false);
    setLeftBrowserForWallet(false);
    setReturnedFromWallet(false);
    setOpeningWallet(false);
  }, [isConnected, address]);

  const detectedWalletName =
    walletInfo?.name?.trim() ||
    connector?.name?.trim() ||
    "";

  const normalizedDetectedWallet =
    normalizeWalletName(detectedWalletName);

  const normalizedSelectedWallet =
    normalizeWalletName(selectedWallet);

  const isSelectedWalletConnected =
    isConnected &&
    Boolean(address) &&
    Boolean(detectedWalletName) &&
    normalizedDetectedWallet === normalizedSelectedWallet;

  const anotherWalletIsConnected =
    isConnected &&
    Boolean(address) &&
    !isSelectedWalletConnected;

  const walletIdentityUnknown =
    anotherWalletIsConnected &&
    (!detectedWalletName ||
      normalizedDetectedWallet === "walletconnect");

  async function handleConnect() {
    if (loading || disconnecting) return;

    setHasAttemptedConnection(true);
    setLeftBrowserForWallet(false);
    setReturnedFromWallet(false);

    setOpeningWallet(true);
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
      setOpeningWallet(false);
    }
  }

  function handleDisconnect() {
    if (disconnecting) return;

    setError("");

    disconnect(
      {},
      {
        onError: (err) => {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to disconnect wallet.",
          );
        },
      },
    );
  }

  function handleOpenVerification() {
    navigate({
      to: "/wallet-verification",
      search: {
        wallet: selectedWallet,
      },
    });
  }

  const chainIdHex = chainId
    ? `0x${chainId.toString(16)}`
    : "";

  const networkName = chainIdHex
    ? getNetworkName(chainIdHex)
    : "Unknown Network";

  return (
    <div className="wallet-connect-page">
      <WalletraHeader backTo="/hot-wallets" />

      <main className="selection-main">
        <div className="page-container">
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

          <div className="wallet-connect-card mx-auto w-full max-w-lg rounded-2xl border border-border bg-card p-5 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl">
              <WalletMark
                wallet={getSelectedWalletMark(selectedWallet)}
              />
            </div>

            <h2 className="text-lg font-semibold">
              {selectedWallet} Wallet
            </h2>

            {isSelectedWalletConnected ? (
              <>
                <CheckCircle2
                  size={28}
                  className="mx-auto mb-2 mt-3 text-green-500"
                />

                <h2 className="text-lg font-semibold">
                  {selectedWallet} Connected
                </h2>

                <p className="mt-3 text-xs text-muted-foreground">
                  Wallet Address
                </p>

                <p className="mt-1 break-all font-mono text-sm">
                  {address}
                </p>

                <p className="mt-3 text-xs text-muted-foreground">
                  Network
                </p>

                <p className="mt-1 font-mono text-sm">
                  {networkName}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  Chain ID: {chainId}
                </p>

                <div className="mt-4 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                  Your wallet is connected. Walletra only
                  accesses public account information through
                  the approved wallet connection.
                </div>

                <button
                  type="button"
                  onClick={handleOpenVerification}
                  className="mt-4 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Open Security Demonstration
                </button>

                <button
                  type="button"
                  onClick={handleDisconnect}
                  disabled={disconnecting}
                  className="mt-3 w-full rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {disconnecting ? (
                    <span className="inline-flex items-center justify-center gap-2">
                      <LoaderCircle
                        size={16}
                        className="animate-spin"
                      />
                      Disconnecting...
                    </span>
                  ) : (
                    "Disconnect Wallet"
                  )}
                </button>
              </>
            ) : (
              <>
                {anotherWalletIsConnected ? (
                  <div className="mt-3 rounded-lg border border-border bg-muted p-3 text-left">
                    <div className="flex items-center gap-2">
                      <AlertCircle
                        size={17}
                        className="shrink-0 text-amber-500"
                      />

                      <p className="text-sm font-medium">
                        {walletIdentityUnknown
                          ? "Connected wallet not identified"
                          : "A different wallet is connected"}
                      </p>
                    </div>

                    <p className="mt-2 text-xs text-muted-foreground">
                      Connected wallet:{" "}
                      <span className="font-medium text-foreground">
                        {walletIdentityUnknown
                          ? "WalletConnect"
                          : detectedWalletName}
                      </span>
                    </p>

                    <p className="mt-2 text-xs text-muted-foreground">
                      {walletIdentityUnknown
                        ? "AppKit has not supplied the actual mobile wallet name. We cannot confirm which wallet is connected yet."
                        : `You selected ${selectedWallet}. Disconnect the current wallet before connecting another.`}
                    </p>

                    <button
                      type="button"
                      onClick={handleDisconnect}
                      disabled={disconnecting}
                      className="mt-3 w-full rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {disconnecting ? (
                        <span className="inline-flex items-center justify-center gap-2">
                          <LoaderCircle
                            size={16}
                            className="animate-spin"
                          />
                          Disconnecting...
                        </span>
                      ) : (
                        "Disconnect Current Wallet"
                      )}
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Connect your {selectedWallet} wallet
                    to continue.
                  </p>
                )}

                {returnedFromWallet &&
                  !isConnected &&
                  !isConnecting && (
                    <p
                      role="status"
                      className="mt-4 rounded-lg border border-border bg-muted p-3 text-xs text-muted-foreground"
                    >
                      You're back in Chrome. If you approved
                      the connection in your wallet, Walletra
                      is waiting for the connection to
                      complete. If you cancelled, you can try
                      connecting again.
                    </p>
                  )}

                <button
                  type="button"
                  onClick={handleConnect}
                  disabled={
                    loading ||
                    disconnecting ||
                    anotherWalletIsConnected
                  }
                  aria-label={
                    loading
                      ? "Connecting wallet"
                      : `Connect ${selectedWallet}`
                  }
                  className="mt-5 mx-auto flex w-full max-w-xs items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <LoaderCircle
                      size={20}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <>
                      <span className="flex h-5 w-5 items-center justify-center overflow-hidden">
                        <WalletMark
                          wallet={getSelectedWalletMark(selectedWallet)}
                        />
                      </span>

                      <span>
                        {anotherWalletIsConnected
                          ? `Disconnect ${detectedWalletName || "Current Wallet"} First`
                          : `Connect ${selectedWallet}`}
                      </span>
                    </>
                  )}
                </button>

                <p className="mt-2 text-xs text-muted-foreground">
                  Powered by Reown AppKit.
                </p>
              </>
            )}

            {error && (
              <p
                role="alert"
                className="mt-3 text-sm text-destructive"
              >
                {error}
              </p>
            )}

            <Link
              to="/hot-wallets"
              className="mt-4 inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft size={15} />
              Back to wallets
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
