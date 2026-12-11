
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
  ShieldCheck,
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
  const { open } = useAppKit();
  const { walletInfo } = useWalletInfo();
  const navigate = useNavigate();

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

  const [hasAttemptedConnection, setHasAttemptedConnection] =
    useState(false);

  const [leftBrowserForWallet, setLeftBrowserForWallet] =
    useState(false);

  const [returnedFromWallet, setReturnedFromWallet] =
    useState(false);

  const loading = openingWallet || isConnecting;

  // Detect when the user leaves the browser and returns from a wallet app.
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

  // Reset mobile return state after successful connection.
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
              Connect your wallet securely to explore Web3
              with Walletra.
            </p>
          </header>

          <div className="wallet-connect-card mx-auto w-full max-w-lg rounded-2xl border border-border bg-card p-6 text-center shadow-sm">

            {/* Wallet identity */}
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-muted/50">
              <WalletMark
                wallet={getSelectedWalletMark(selectedWallet)}
                size={36}
              />
            </div>

            <h2 className="text-xl font-semibold">
              {selectedWallet}
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {isSelectedWalletConnected
                ? "Your wallet is successfully connected."
                : "Connect your wallet to continue."}
            </p>

            {isSelectedWalletConnected ? (
              <>
                {/* Connected status */}
                <div className="mt-6 flex justify-center">
                  <span className="inline-flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/10 px-3 py-1.5 text-xs font-medium text-green-600">
                    <CheckCircle2 size={15} />
                    Connected successfully
                  </span>
                </div>

                {/* Wallet address */}
                <div className="mt-6 rounded-xl border border-border bg-muted/40 p-4 text-left">
                  <p className="text-xs font-medium text-muted-foreground">
                    WALLET ADDRESS
                  </p>

                  <p className="mt-2 break-all font-mono text-sm leading-relaxed">
                    {address}
                  </p>
                </div>

                {/* Network information */}
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-muted/40 p-4 text-left">
                    <p className="text-xs text-muted-foreground">
                      NETWORK
                    </p>

                    <p className="mt-2 text-sm font-semibold">
                      {networkName}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/40 p-4 text-left">
                    <p className="text-xs text-muted-foreground">
                      CHAIN ID
                    </p>

                    <p className="mt-2 font-mono text-sm font-semibold">
                      {chainId ?? "Unknown"}
                    </p>
                  </div>
                </div>

                {/* Security information */}
                <div className="mt-5 flex gap-3 rounded-xl border border-border bg-muted/30 p-4 text-left">
                  <ShieldCheck
                    size={20}
                    className="mt-0.5 shrink-0 text-primary"
                  />

                  <div>
                    <p className="text-sm font-medium">
                      Connection information
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      Walletra can access public wallet
                      information through your approved
                      connection.
                    </p>
                  </div>
                </div>

                {/* Security demonstration button */}
                <button
                  type="button"
                  onClick={() =>
                    navigate({
                      to: "/wallet-verification",
                      search: { wallet: selectedWallet },
                    })
                  }
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
                >
                  <ShieldCheck size={18} />
                  Verify Wallet
                </button>

                {/* Disconnect */}
                <button
                  type="button"
                  onClick={handleDisconnect}
                  disabled={disconnecting}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {disconnecting ? (
                    <>
                      <LoaderCircle
                        size={17}
                        className="animate-spin"
                      />
                      Disconnecting...
                    </>
                  ) : (
                    "Disconnect Wallet"
                  )}
                </button>
              </>
            ) : (
              <>
                {/* Different wallet warning */}
                {anotherWalletIsConnected ? (
                  <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-left">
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

                    <p className="mt-3 text-xs text-muted-foreground">
                      Connected wallet:{" "}
                      <span className="font-medium text-foreground">
                        {walletIdentityUnknown
                          ? "WalletConnect"
                          : detectedWalletName}
                      </span>
                    </p>

                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {walletIdentityUnknown
                        ? "AppKit has not supplied the actual mobile wallet name. We cannot confirm which wallet is connected yet."
                        : `You selected ${selectedWallet}. Disconnect the current wallet before connecting another.`}
                    </p>

                    <button
                      type="button"
                      onClick={handleDisconnect}
                      disabled={disconnecting}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-background disabled:opacity-60"
                    >
                      {disconnecting ? (
                        <>
                          <LoaderCircle
                            size={16}
                            className="animate-spin"
                          />
                          Disconnecting...
                        </>
                      ) : (
                        "Disconnect Current Wallet"
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="mt-5 rounded-xl border border-border bg-muted/30 p-4">
                    <p className="text-sm text-muted-foreground">
                      Your {selectedWallet} wallet is ready
                      to connect.
                    </p>
                  </div>
                )}

                {/* Mobile wallet return message */}
                {returnedFromWallet &&
                  !isConnected &&
                  !isConnecting && (
                    <div
                      role="status"
                      className="mt-4 rounded-xl border border-border bg-muted p-4 text-left"
                    >
                      <p className="text-sm font-medium">
                        Welcome back
                      </p>

                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        You're back in your browser. If you
                        approved the connection in your wallet,
                        Walletra is waiting for it to complete.
                        If you cancelled, you can try again.
                      </p>
                    </div>
                  )}

                {/* Connect button */}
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
                  className="mt-6 mx-auto flex w-full max-w-xs items-center justify-center gap-3 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <LoaderCircle
                      size={19}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <>
                      <span className="connect-wallet-icon flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white">
                        <WalletMark
                          wallet={getSelectedWalletMark(
                            selectedWallet,
                          )}
                          size={18}
                        />
                      </span>

                      <span>
                        {anotherWalletIsConnected
                          ? "Disconnect Current Wallet First"
                          : `Connect ${selectedWallet}`}
                      </span>
                    </>
                  )}
                </button>

                <p className="mt-3 text-xs text-muted-foreground">
                  Powered by Reown AppKit.
                </p>
              </>
            )}

            {/* Error message */}
            {error && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-left text-sm text-destructive"
              >
                {error}
              </div>
            )}

            {/* Back navigation */}
            <Link
              to="/hot-wallets"
              className="mt-6 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft size={15} />
              Back to wallets
            </Link>
          </div>

          {/* Bottom note */}
          {/* <p className="mx-auto mt-6 max-w-md text-center text-xs leading-relaxed text-muted-foreground">
            Walletra will never ask you to disclose your
            wallet recovery phrase or private keys.
          </p> */}
        </div>
      </main>
    </div>
  );
}
