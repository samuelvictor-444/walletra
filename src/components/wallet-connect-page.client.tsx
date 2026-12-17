
import {
  useAppKit,
  useAppKitAccount,
  useAppKitNetwork,
  useDisconnect as useAppKitDisconnect,
  useWalletInfo,
} from "@reown/appkit/react";

import {
  useConnection,
  WagmiProvider,
} from "wagmi";

import {
  appKit,
  wagmiConfig,
} from "@/lib/reown.client";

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
  type ColdWalletName,
  type ConnectableWalletName,
} from "@/lib/wallet";

/* -------------------------------------------------------
   SAFEPAL PROVIDER
------------------------------------------------------- */

interface SafePalProvider {
  request(args: {
    method: string;
    params?: unknown[];
  }): Promise<unknown>;

  on?(
    event: string,
    listener: (...args: unknown[]) => void,
  ): void;

  removeListener?(
    event: string,
    listener: (...args: unknown[]) => void,
  ): void;
}

declare global {
  interface Window {
    safepalProvider?: SafePalProvider;
  }
}

/* -------------------------------------------------------
   SUPPORTED COLD WALLETS
------------------------------------------------------- */

const COLD_WALLET_NAMES = [
  "Ledger",
  "Trezor",
  "Tangem",
  "ELLIPAL",
  "SafePal",
  "Keystone",
  "COLDCARD",
  "BitBox",
] as const satisfies readonly ColdWalletName[];

function isColdWalletName(
  name: string,
): name is ColdWalletName {
  return COLD_WALLET_NAMES.some(
    (wallet) => wallet === name,
  );
}

/* -------------------------------------------------------
   WALLET ICONS
------------------------------------------------------- */

const WALLET_ICON_MAP: Record<string, string> = {
  "Trust Wallet": "trust",
  MetaMask: "metamask",
  "Coinbase Wallet": "coinbase",
  "Coinbase Wallet (Base app)": "coinbase",
  Exodus: "exodus",
  Phantom: "phantom",
  "Atomic Wallet": "atomic",
  Guarda: "guarda",

  "Ledger Live": "ledger",
  Ledger: "ledger",
  Trezor: "trezor",
  Tangem: "tangem",
  ELLIPAL: "ellipal",
  SafePal: "safepal",
  Keystone: "keystone",
  COLDCARD: "coldcard",
  BitBox: "bitbox",

  Bybit: "bybit",
  Electrum: "electrum",
};

/* -------------------------------------------------------
   WALLET NAME NORMALIZATION
------------------------------------------------------- */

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
  if (value.includes("ledger")) return "ledger";
  if (value.includes("trezor")) return "trezor";
  if (value.includes("tangem")) return "tangem";
  if (value.includes("ellipal")) return "ellipal";
  if (value.includes("safepal")) return "safepal";
  if (value.includes("keystone")) return "keystone";
  if (value.includes("coldcard")) return "coldcard";
  if (value.includes("bitbox")) return "bitbox";
  if (value.includes("electrum")) return "electrum";

  return value;
}

/* -------------------------------------------------------
   WALLET MARK
------------------------------------------------------- */

function getSelectedWalletMark(
  name: string,
): WalletRecord {
  return {
    name,
    description: "",
    icon: WALLET_ICON_MAP[name] ?? "",
  } as WalletRecord;
}

/* -------------------------------------------------------
   WALLET CONNECT PAGE
------------------------------------------------------- */

export function WalletConnectPage({
  selectedWallet,
}: {
  selectedWallet: ConnectableWalletName;
}) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <WalletConnectContent
        selectedWallet={selectedWallet}
      />
    </WagmiProvider>
  );
}

/* -------------------------------------------------------
   WALLET CONNECT CONTENT
------------------------------------------------------- */

function WalletConnectContent({
  selectedWallet,
}: {
  selectedWallet: ConnectableWalletName;
}) {
  const { open } = useAppKit();

  const { walletInfo } = useWalletInfo();

  const { caipNetwork, caipNetworkId } =
    useAppKitNetwork();

  const evmAccount = useAppKitAccount({
    namespace: "eip155",
  });

  const solanaAccount = useAppKitAccount({
    namespace: "solana",
  });

  const {
    address: wagmiAddress,
    chainId,
    isConnecting,
    connector,
  } = useConnection();

  const {
    disconnect: disconnectAppKit,
  } = useAppKitDisconnect();

  const navigate = useNavigate();

  const isColdWallet = isColdWalletName(selectedWallet);

  /* -------------------------------------------------------
     PERSISTENT DISCONNECT STATE
  ------------------------------------------------------- */

  const disconnectStorageKey =
    `walletra:manually-disconnected:${normalizeWalletName(selectedWallet)}`;

  const [openingWallet, setOpeningWallet] =
    useState(false);

  const [disconnecting, setDisconnecting] =
    useState(false);

  const [error, setError] = useState("");

  const [hasAttemptedConnection, setHasAttemptedConnection] =
    useState(false);

  const [leftBrowserForWallet, setLeftBrowserForWallet] =
    useState(false);

  const [returnedFromWallet, setReturnedFromWallet] =
    useState(false);

  const [safePalExtensionAddress, setSafePalExtensionAddress] =
    useState("");

  const [safePalExtensionChainId, setSafePalExtensionChainId] =
    useState("");

  /* -------------------------------------------------------
     SAFEPAL EXTENSION SUBSCRIPTION
  ------------------------------------------------------- */

  useEffect(() => {
    if (selectedWallet !== "SafePal") return;

    const provider = window.safepalProvider;

    if (!provider) return;

    let active = true;

    const wasDisconnected =
      localStorage.getItem(disconnectStorageKey) === "true";

    const handleAccountsChanged = (...args: unknown[]) => {
      if (
        !active ||
        localStorage.getItem(disconnectStorageKey) === "true"
      ) {
        return;
      }

      const accounts = args[0];

      if (!Array.isArray(accounts)) return;

      const account =
        typeof accounts[0] === "string"
          ? accounts[0]
          : "";

      setSafePalExtensionAddress(account);
    };

    const handleChainChanged = (...args: unknown[]) => {
      const chain = args[0];

      if (active && typeof chain === "string") {
        setSafePalExtensionChainId(chain);
      }
    };

    provider.on?.(
      "accountsChanged",
      handleAccountsChanged,
    );

    provider.on?.(
      "chainChanged",
      handleChainChanged,
    );

    if (!wasDisconnected) {
      void provider
        .request({ method: "eth_accounts" })
        .then((accounts) => {
          if (
            active &&
            localStorage.getItem(disconnectStorageKey) !== "true" &&
            Array.isArray(accounts)
          ) {
            setSafePalExtensionAddress(
              typeof accounts[0] === "string"
                ? accounts[0]
                : "",
            );
          }
        })
        .catch(() => { });

      void provider
        .request({ method: "eth_chainId" })
        .then((chain) => {
          if (active && typeof chain === "string") {
            setSafePalExtensionChainId(chain);
          }
        })
        .catch(() => { });
    } else {
      setSafePalExtensionAddress("");
      setSafePalExtensionChainId("");
    }

    return () => {
      active = false;

      provider.removeListener?.(
        "accountsChanged",
        handleAccountsChanged,
      );

      provider.removeListener?.(
        "chainChanged",
        handleChainChanged,
      );
    };
  }, [selectedWallet, disconnectStorageKey]);

  /* -------------------------------------------------------
     REOWN ACCOUNT SUBSCRIPTION
  ------------------------------------------------------- */

  useEffect(() => {
    const unsubscribe = appKit.subscribeAccount(
      (account) => {
        console.log(
          "[Walletra] Reown account update:",
          account,
        );
      },
    );

    return () => {
      unsubscribe();
    };
  }, []);

  /* -------------------------------------------------------
     ACTIVE NETWORK
  ------------------------------------------------------- */

  const activeNetworkId = String(
    caipNetworkId ?? caipNetwork?.id ?? "",
  );

  const activeNamespace = safePalExtensionAddress
    ? "eip155"
    : activeNetworkId.startsWith("solana:")
      ? "solana"
      : activeNetworkId.startsWith("eip155:")
        ? "eip155"
        : solanaAccount.isConnected &&
            !evmAccount.isConnected
          ? "solana"
          : "eip155";

  /* -------------------------------------------------------
     CONNECTION STATE
  ------------------------------------------------------- */

  const isConnected =
    Boolean(safePalExtensionAddress) ||
    evmAccount.isConnected ||
    solanaAccount.isConnected;

  const address =
    safePalExtensionAddress ||
    (activeNamespace === "solana"
      ? solanaAccount.address
      : evmAccount.address ?? wagmiAddress);

  const loading = openingWallet || isConnecting;

  /* -------------------------------------------------------
     MOBILE WALLET RETURN DETECTION
  ------------------------------------------------------- */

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

    window.addEventListener(
      "focus",
      handleWindowFocus,
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );

      window.removeEventListener(
        "focus",
        handleWindowFocus,
      );
    };
  }, [
    hasAttemptedConnection,
    leftBrowserForWallet,
  ]);

  /* -------------------------------------------------------
     RESET AFTER SUCCESSFUL CONNECTION
  ------------------------------------------------------- */

  useEffect(() => {
    if (!isConnected || !address) return;

    setHasAttemptedConnection(false);
    setLeftBrowserForWallet(false);
    setReturnedFromWallet(false);
    setOpeningWallet(false);
  }, [isConnected, address]);

  /* -------------------------------------------------------
     DETECT CONNECTED WALLET
  ------------------------------------------------------- */

  const detectedWalletName =
    safePalExtensionAddress
      ? "SafePal"
      : walletInfo?.name?.trim() ||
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

  /* -------------------------------------------------------
     NETWORK INFORMATION
  ------------------------------------------------------- */

  const chainIdHex =
    activeNamespace === "eip155"
      ? safePalExtensionChainId ||
        (chainId ? `0x${chainId.toString(16)}` : "")
      : "";

  const solanaNetworkReference =
    activeNetworkId.startsWith("solana:")
      ? activeNetworkId.slice("solana:".length)
      : String(caipNetwork?.id ?? activeNetworkId);

  const solanaClusterName =
    solanaNetworkReference ===
    "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp"
      ? "Mainnet"
      : solanaNetworkReference ===
          "EtWTRABZaYq6iMfeYKouRu166VU2xqa1"
        ? "Devnet"
        : solanaNetworkReference ===
            "4uhcVJyU9pJkvQyS88uRDiswHXSCkY3z"
          ? "Testnet"
          : "Unknown cluster";

  const networkName =
    activeNamespace === "solana"
      ? "Solana"
      : chainIdHex
        ? getNetworkName(chainIdHex)
        : caipNetwork?.name ?? "Unknown Network";

  const displayedChainId =
    activeNamespace === "solana"
      ? solanaClusterName
      : safePalExtensionChainId
        ? Number.parseInt(safePalExtensionChainId, 16)
        : chainId ?? "Unknown";

  /* -------------------------------------------------------
     CONNECT WALLET
  ------------------------------------------------------- */

  async function handleConnect() {
    if (loading || disconnecting) return;

    setHasAttemptedConnection(true);
    setLeftBrowserForWallet(false);
    setReturnedFromWallet(false);

    setOpeningWallet(true);
    setError("");

    try {
      // An explicit connection attempt allows reconnection.
      localStorage.removeItem(disconnectStorageKey);

      if (selectedWallet === "SafePal") {
        const provider = window.safepalProvider;

        if (provider) {
          console.log(
            "[Walletra] Connecting to SafePal extension...",
          );

          const accounts = await provider.request({
            method: "eth_requestAccounts",
          });

          console.log(
            "[Walletra] SafePal accounts:",
            accounts,
          );

          if (
            !Array.isArray(accounts) ||
            typeof accounts[0] !== "string"
          ) {
            throw new Error(
              "SafePal did not return a valid Ethereum address.",
            );
          }

          setSafePalExtensionAddress(accounts[0]);

          try {
            const network = await provider.request({
              method: "eth_chainId",
            });

            if (typeof network === "string") {
              setSafePalExtensionChainId(network);
            }
          } catch (networkError) {
            console.warn(
              "[Walletra] Could not retrieve SafePal network:",
              networkError,
            );
          }

          return;
        }

        console.log(
          "[Walletra] SafePal extension not detected. Opening AppKit.",
        );
      }

      await open({
        view: "Connect",
      });
    } catch (err: unknown) {
      console.error(
        "[Walletra] Wallet connection failed:",
        err,
      );

      const providerError = err as {
        message?: string;
        code?: number | string;
        data?: unknown;
      };

      const message =
        providerError?.message ||
        (typeof err === "string" ? err : "");

      const code = providerError?.code;

      if (code === 4001) {
        setError(
          "You rejected the wallet connection request.",
        );
      } else {
        setError(
          message
            ? `${message}${code !== undefined ? ` (Error code: ${code})` : ""}`
            : "Unknown wallet connection error. Check the browser console.",
        );
      }
    } finally {
      setOpeningWallet(false);
    }
  }

  /* -------------------------------------------------------
     DISCONNECT WALLET
  ------------------------------------------------------- */

  async function handleDisconnect() {
    if (disconnecting) return;

    setError("");
    setDisconnecting(true);

    try {
      // Persist the user's disconnect decision.
      localStorage.setItem(
        disconnectStorageKey,
        "true",
      );

      // Disconnect the Reown AppKit session.
      if (
        evmAccount.isConnected ||
        solanaAccount.isConnected
      ) {
        await disconnectAppKit();
      }

      // Clear SafePal extension state in Walletra.
      setSafePalExtensionAddress("");
      setSafePalExtensionChainId("");

      // Reset connection UI.
      setHasAttemptedConnection(false);
      setLeftBrowserForWallet(false);
      setReturnedFromWallet(false);
      setOpeningWallet(false);

      console.log(
        "[Walletra] Wallet disconnected from Walletra.",
      );
    } catch (err) {
      console.error(
        "[Walletra] Wallet disconnection failed:",
        err,
      );

      localStorage.removeItem(disconnectStorageKey);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to disconnect wallet.",
      );
    } finally {
      setDisconnecting(false);
    }
  }

  /* -------------------------------------------------------
     PAGE UI
  ------------------------------------------------------- */

  return (
    <div className="wallet-connect-page">
      <WalletraHeader
        backTo={
          isColdWallet
            ? "/cold-wallets"
            : "/hot-wallets"
        }
      />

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

            {/* CONNECTED WALLET */}

            {isSelectedWalletConnected ? (
              <>
                <div className="mt-6 flex justify-center">
                  <span className="inline-flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/10 px-3 py-1.5 text-xs font-medium text-green-600">
                    <CheckCircle2 size={15} />
                    Connected successfully
                  </span>
                </div>

                <div className="mt-6 rounded-xl border border-border bg-muted/40 p-4 text-left">
                  <p className="text-xs font-medium text-muted-foreground">
                    WALLET ADDRESS
                  </p>

                  <p className="mt-2 break-all font-mono text-sm leading-relaxed">
                    {address}
                  </p>
                </div>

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
                      {activeNamespace === "solana"
                        ? "CLUSTER"
                        : "CHAIN ID"}
                    </p>

                    <p className="mt-2 break-all font-mono text-sm font-semibold">
                      {displayedChainId}
                    </p>
                  </div>
                </div>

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

                <button
                  type="button"
                  onClick={() => {
                    void navigate({
                      to: "/wallet-verification",
                      search: {
                        wallet: selectedWallet,
                        address: String(address),
                      },
                    });
                  }}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <ShieldCheck size={17} />
                  Verify Wallet
                </button>

                <button
                  type="button"
                  onClick={handleDisconnect}
                  disabled={disconnecting}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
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
                {/* ANOTHER WALLET CONNECTED */}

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

                {/* RETURNED FROM MOBILE WALLET */}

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

                {/* CONNECT BUTTON */}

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

            {/* ERROR MESSAGE */}

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-left text-sm text-destructive"
              >
                {error}
              </div>
            )}

            {/* BACK TO WALLETS */}

            <Link
              to={
                isColdWallet
                  ? "/cold-wallets"
                  : "/hot-wallets"
              }
              className="mt-6 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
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
