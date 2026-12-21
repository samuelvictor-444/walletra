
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
import { useEffect, useState, type ReactNode } from "react";

import { WalletMark } from "@/components/wallet-mark";
import type { Wallet as WalletRecord } from "@/lib/walletra-data";

import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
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
   WALLET PROVIDER TYPES
------------------------------------------------------- */

interface WalletProvider {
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

interface EIP6963ProviderInfo {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
}

interface EIP6963AnnounceEvent extends Event {
  detail: {
    info: EIP6963ProviderInfo;
    provider: WalletProvider;
  };
}

declare global {
  interface Window {
    safepalProvider?: WalletProvider;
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
   SMALL UI HELPERS
------------------------------------------------------- */

type StatusTone = "success" | "warning" | "neutral" | "pending";

function StatusPill({
  tone,
  children,
}: {
  tone: StatusTone;
  children: ReactNode;
}) {
  const tones: Record<StatusTone, string> = {
    success:
      "border-green-500/25 bg-green-500/10 text-green-600 dark:text-green-400",
    warning:
      "border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-400",
    pending:
      "border-primary/25 bg-primary/10 text-primary",
    neutral:
      "border-border bg-muted text-muted-foreground",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

function InfoTile({
  label,
  children,
  mono = false,
}: {
  label: string;
  children: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-muted/40 p-3.5 text-left sm:p-4">
      <p className="text-xs font-medium text-muted-foreground">
        {label}
      </p>
      <p
        className={`mt-1.5 wrap-break-word text-sm font-semibold ${mono ? "font-mono" : ""}`}
      >
        {children}
      </p>
    </div>
  );
}

const PRIMARY_BUTTON =
  "flex min-h-12 w-full items-center justify-center gap-2.5 lg:min-h-11 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60";

const SECONDARY_BUTTON =
  "flex min-h-12 w-full items-center justify-center gap-2 lg:min-h-11 rounded-xl border border-border bg-background px-4 py-3 text-sm font-medium text-foreground transition hover:bg-muted active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60";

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

  const [copied, setCopied] = useState(false);

  const [hasAttemptedConnection, setHasAttemptedConnection] =
    useState(false);

  const [leftBrowserForWallet, setLeftBrowserForWallet] =
    useState(false);

  const [returnedFromWallet, setReturnedFromWallet] =
    useState(false);

  /* -------------------------------------------------------
     SAFEPAL STATE
  ------------------------------------------------------- */

  const [safePalExtensionAddress, setSafePalExtensionAddress] =
    useState("");

  const [safePalExtensionChainId, setSafePalExtensionChainId] =
    useState("");

  /* -------------------------------------------------------
     ATOMIC WALLET STATE
  ------------------------------------------------------- */

  const [atomicExtensionProvider, setAtomicExtensionProvider] =
    useState<WalletProvider | null>(null);

  const [atomicExtensionAddress, setAtomicExtensionAddress] =
    useState("");

  const [atomicExtensionChainId, setAtomicExtensionChainId] =
    useState("");

  /* -------------------------------------------------------
     ATOMIC WALLET EIP-6963 PROVIDER DISCOVERY

     Atomic Wallet identifies itself with:
     rdns: io.atomicwallet

     We intentionally do not use window.ethereum because
     multiple extensions may compete for that property.
  ------------------------------------------------------- */

  useEffect(() => {
    let active = true;

    const handleAnnounceProvider = (event: Event) => {
      const announcement =
        (event as EIP6963AnnounceEvent).detail;

      if (
        announcement?.info?.rdns !== "io.atomicwallet"
      ) {
        return;
      }

      if (!active) return;

      console.log(
        "[Walletra] Atomic Wallet detected:",
        announcement.info,
      );

      setAtomicExtensionProvider(
        announcement.provider,
      );
    };

    window.addEventListener(
      "eip6963:announceProvider",
      handleAnnounceProvider,
    );

    // Ask installed extensions to announce their providers.
    window.dispatchEvent(
      new Event("eip6963:requestProvider"),
    );

    return () => {
      active = false;

      window.removeEventListener(
        "eip6963:announceProvider",
        handleAnnounceProvider,
      );
    };
  }, []);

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
     ATOMIC WALLET ACCOUNT SUBSCRIPTION
  ------------------------------------------------------- */

  useEffect(() => {
    if (selectedWallet !== "Atomic Wallet") return;

    const provider = atomicExtensionProvider;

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

      setAtomicExtensionAddress(account);
    };

    const handleChainChanged = (...args: unknown[]) => {
      const chain = args[0];

      if (active && typeof chain === "string") {
        setAtomicExtensionChainId(chain);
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
            setAtomicExtensionAddress(
              typeof accounts[0] === "string"
                ? accounts[0]
                : "",
            );
          }
        })
        .catch((err: unknown) => {
          console.warn(
            "[Walletra] Could not restore Atomic Wallet account:",
            err,
          );
        });

      void provider
        .request({ method: "eth_chainId" })
        .then((chain) => {
          if (active && typeof chain === "string") {
            setAtomicExtensionChainId(chain);
          }
        })
        .catch((err: unknown) => {
          console.warn(
            "[Walletra] Could not retrieve Atomic Wallet network:",
            err,
          );
        });
    } else {
      setAtomicExtensionAddress("");
      setAtomicExtensionChainId("");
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
  }, [
    selectedWallet,
    atomicExtensionProvider,
    disconnectStorageKey,
  ]);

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

  const activeNamespace =
    atomicExtensionAddress || safePalExtensionAddress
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
    Boolean(atomicExtensionAddress) ||
    Boolean(safePalExtensionAddress) ||
    evmAccount.isConnected ||
    solanaAccount.isConnected;

  const address =
    atomicExtensionAddress ||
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
    atomicExtensionAddress
      ? "Atomic Wallet"
      : safePalExtensionAddress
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

  // const chainIdHex =
  //   activeNamespace === "eip155"
  //     ? atomicExtensionChainId ||
  //     safePalExtensionChainId ||
  //     (chainId ? `0x${chainId.toString(16)}` : "")
  //     : "";

  // const solanaNetworkReference =
  //   activeNetworkId.startsWith("solana:")
  //     ? activeNetworkId.slice("solana:".length)
  //     : String(caipNetwork?.id ?? activeNetworkId);

  // const solanaClusterName =
  //   solanaNetworkReference ===
  //     "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp"
  //     ? "Mainnet"
  //     : solanaNetworkReference ===
  //       "EtWTRABZaYq6iMfeYKouRu166VU2xqa1"
  //       ? "Devnet"
  //       : solanaNetworkReference ===
  //         "4uhcVJyU9pJkvQyS88uRDiswHXSCkY3z"
  //         ? "Testnet"
  //         : "Unknown cluster";

  // const networkName =
  //   activeNamespace === "solana"
  //     ? "Solana"
  //     : chainIdHex
  //       ? getNetworkName(chainIdHex)
  //       : caipNetwork?.name ?? "Unknown Network";

  // const displayedChainId =
  //   activeNamespace === "solana"
  //     ? solanaClusterName
  //     : atomicExtensionChainId
  //       ? Number.parseInt(atomicExtensionChainId, 16)
  //       : safePalExtensionChainId
  //         ? Number.parseInt(safePalExtensionChainId, 16)
  //         : chainId ?? "Unknown";



  /* -------------------------------------------------------
   NETWORK INFORMATION
------------------------------------------------------- */
/* -------------------------------------------------------
   NETWORK INFORMATION
------------------------------------------------------- */

const chainIdHex =
  activeNamespace === "eip155"
    ? atomicExtensionChainId ||
      safePalExtensionChainId ||
      (chainId ? `0x${chainId.toString(16)}` : "") ||
      (caipNetwork?.id
        ? `0x${Number(caipNetwork.id).toString(16)}`
        : "")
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

const numericChainId = chainIdHex
  ? Number.parseInt(chainIdHex, 16)
  : undefined;

const evmNetworkNames: Record<number, string> = {
  1: "Ethereum Mainnet",
  11155111: "Ethereum Sepolia",
  56: "BNB Smart Chain",
  97: "BNB Smart Chain Testnet",
  137: "Polygon",
  80002: "Polygon Amoy",
  42161: "Arbitrum One",
  10: "Optimism",
  8453: "Base",
  43114: "Avalanche",
};

const networkName =
  activeNamespace === "solana"
    ? `Solana (${solanaClusterName})`
    : numericChainId
      ? evmNetworkNames[numericChainId] ??
        getNetworkName(chainIdHex)
      : caipNetwork?.name ?? "Unknown Network";

const displayedChainId =
  activeNamespace === "solana"
    ? solanaClusterName
    : numericChainId ?? "Unknown";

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

      /* -----------------------------------------------
         ATOMIC WALLET DIRECT CONNECTION
      ----------------------------------------------- */

      if (selectedWallet === "Atomic Wallet") {
        const provider = atomicExtensionProvider;

        if (!provider) {
          throw new Error(
            "Atomic Wallet was not detected. Please unlock the Atomic Wallet extension, refresh Walletra, and try again.",
          );
        }

        console.log(
          "[Walletra] Connecting to Atomic Wallet...",
        );

        const accounts = await provider.request({
          method: "eth_requestAccounts",
        });

        console.log(
          "[Walletra] Atomic Wallet accounts:",
          accounts,
        );

        if (
          !Array.isArray(accounts) ||
          typeof accounts[0] !== "string"
        ) {
          throw new Error(
            "Atomic Wallet did not return a valid Ethereum address.",
          );
        }

        setAtomicExtensionAddress(accounts[0]);

        try {
          const network = await provider.request({
            method: "eth_chainId",
          });

          if (typeof network === "string") {
            setAtomicExtensionChainId(network);
          }
        } catch (networkError) {
          console.warn(
            "[Walletra] Could not retrieve Atomic Wallet network:",
            networkError,
          );
        }

        console.log(
          "[Walletra] Atomic Wallet connected successfully.",
        );

        return;
      }

      /* -----------------------------------------------
         SAFEPAL DIRECT CONNECTION
      ----------------------------------------------- */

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

          console.log(
            "[Walletra] SafePal connected successfully.",
          );

          return;
        }

        console.log(
          "[Walletra] SafePal extension not detected. Opening AppKit.",
        );
      }

      /* -----------------------------------------------
         REOWN APPKIT CONNECTION
      ----------------------------------------------- */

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

      // Clear Atomic Wallet state in Walletra.
      setAtomicExtensionAddress("");
      setAtomicExtensionChainId("");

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
     COPY ADDRESS
  ------------------------------------------------------- */

  async function handleCopyAddress() {
    if (!address) return;

    try {
      await navigator.clipboard.writeText(String(address));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be unavailable.
    }
  }

  /* -------------------------------------------------------
     PAGE UI
  ------------------------------------------------------- */

  const backTo = isColdWallet ? "/cold-wallets" : "/hot-wallets";

  const statusPill = isSelectedWalletConnected ? (
    <StatusPill tone="success">
      <CheckCircle2 size={13} aria-hidden="true" />
      Connected
    </StatusPill>
  ) : anotherWalletIsConnected ? (
    <StatusPill tone="warning">
      <AlertCircle size={13} aria-hidden="true" />
      Different wallet connected
    </StatusPill>
  ) : loading ? (
    <StatusPill tone="pending">
      <LoaderCircle
        size={13}
        className="animate-spin motion-reduce:animate-none"
        aria-hidden="true"
      />
      Waiting for wallet
    </StatusPill>
  ) : (
    <StatusPill tone="neutral">Not connected</StatusPill>
  );

  const steps = [
    "Choose how to connect in the window that opens.",
    "Approve the request inside your wallet.",
    "Come back here to verify your wallet.",
  ];

  return (
    <div className="wallet-connect-page min-h-screen bg-background">
      <WalletraHeader backTo={backTo} />

      <main className="px-4 pb-10 pt-6 sm:px-6 sm:pt-8 lg:flex lg:min-h-[calc(100vh-4.5rem)] lg:items-center lg:py-4">
        <div className="mx-auto w-full max-w-4xl">
          <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            {/* LEFT: identity + how it works */}
            <section
              aria-labelledby="wallet-title"
              className="flex flex-col border-b border-border bg-muted/30 p-6 sm:p-8 lg:border-b-0 lg:border-r lg:p-7"
            >
              <div className="flex items-center gap-4 lg:flex-col lg:items-start lg:gap-3">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-background lg:h-14 lg:w-14">
                  <WalletMark
                    wallet={getSelectedWalletMark(selectedWallet)}
                    size={40}
                  />
                </div>

                <div className="min-w-0">
                  <h1
                    id="wallet-title"
                    className="text-2xl font-semibold tracking-tight lg:text-2xl"
                  >
                    Connect {selectedWallet}
                  </h1>

                  <div className="mt-2">{statusPill}</div>
                </div>
              </div>

              <p className="mt-4 max-w-sm text-sm leading-relaxed lg:mt-3 text-muted-foreground">
                Link your wallet to Walletra. You approve the
                request in your own wallet, and you can
                disconnect at any time.
              </p>

              <ol className="mt-5 hidden space-y-3 sm:block lg:mt-4">
                {steps.map((step, index) => (
                  <li
                    key={step}
                    className="flex items-start gap-3 text-sm"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-background text-xs font-semibold">
                      {index + 1}
                    </span>
                    <span className="pt-0.5 leading-snug text-muted-foreground">
                      {step}
                    </span>
                  </li>
                ))}
              </ol>

              <Link
                to={backTo}
                className="mt-4 hidden items-center gap-2 self-start rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:inline-flex"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Back to wallets
              </Link>
            </section>

            {/* RIGHT: state + actions */}
            <section
              aria-live="polite"
              className="p-6 sm:p-8 lg:p-7"
            >
              {isSelectedWalletConnected ? (
                <div className="space-y-4 lg:space-y-3">
                  <div>
                    <h2 className="text-lg font-semibold">
                      Wallet connected
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Your {selectedWallet} wallet is linked.
                      Verify it to continue.
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/40 p-4 text-left">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-medium text-muted-foreground">
                        Wallet address
                      </p>

                      <button
                        type="button"
                        onClick={() => {
                          void handleCopyAddress();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {copied ? (
                          <>
                            <Check size={13} aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy size={13} aria-hidden="true" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>

                    <p className="mt-2 break-all font-mono text-sm leading-relaxed">
                      {address}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                    <InfoTile label="Network">{networkName}</InfoTile>

                    <InfoTile
                      label={
                        activeNamespace === "solana"
                          ? "Cluster"
                          : "Chain ID"
                      }
                      mono
                    >
                      {displayedChainId}
                    </InfoTile>
                  </div>

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Walletra can see your public address and
                    network through the connection you approved.
                    It cannot move funds without a request you
                    confirm in your wallet.
                  </p>

                  <div className="flex flex-col gap-3 pt-1 lg:flex-row">
                    <button
                      type="button"
                      onClick={() => {
                        void navigate({
                          to: "/wallet-verification",
                          search: {
                            wallet: selectedWallet,
                            address: String(address),
                            network: networkName,
                          },
                        });
                      }}
                      className={PRIMARY_BUTTON}
                    >
                      <ShieldCheck size={18} aria-hidden="true" />
                      Verify wallet
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        void handleDisconnect();
                      }}
                      disabled={disconnecting}
                      className={SECONDARY_BUTTON}
                    >
                      {disconnecting ? (
                        <>
                          <LoaderCircle
                            size={17}
                            className="animate-spin motion-reduce:animate-none"
                            aria-hidden="true"
                          />
                          Disconnecting...
                        </>
                      ) : (
                        "Disconnect wallet"
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 lg:space-y-3">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {anotherWalletIsConnected
                        ? "Another wallet is connected"
                        : "Ready to connect"}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {anotherWalletIsConnected
                        ? "Disconnect it before connecting a different wallet."
                        : `Select Connect ${selectedWallet} to open the connection window.`}
                    </p>
                  </div>

                  {/* ANOTHER WALLET CONNECTED */}

                  {anotherWalletIsConnected && (
                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-left">
                      <div className="flex items-center gap-2">
                        <AlertCircle
                          size={18}
                          className="shrink-0 text-amber-500"
                          aria-hidden="true"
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
                        onClick={() => {
                          void handleDisconnect();
                        }}
                        disabled={disconnecting}
                        className={`${SECONDARY_BUTTON} mt-4`}
                      >
                        {disconnecting ? (
                          <>
                            <LoaderCircle
                              size={17}
                              className="animate-spin motion-reduce:animate-none"
                              aria-hidden="true"
                            />
                            Disconnecting...
                          </>
                        ) : (
                          "Disconnect current wallet"
                        )}
                      </button>
                    </div>
                  )}

                  {/* RETURNED FROM MOBILE WALLET */}

                  {returnedFromWallet &&
                    !isConnected &&
                    !isConnecting && (
                      <div
                        role="status"
                        className="rounded-xl border border-border bg-muted/50 p-4 text-left"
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

                  {/* ERROR MESSAGE */}

                  {error && (
                    <div
                      role="alert"
                      className="flex gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 p-3.5 text-left text-sm text-destructive"
                    >
                      <AlertCircle
                        size={17}
                        className="mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 wrap-break-word">
                        {error}
                      </span>
                    </div>
                  )}

                  {/* CONNECT BUTTON */}

                  {!anotherWalletIsConnected && (
                    <button
                      type="button"
                      onClick={() => {
                        void handleConnect();
                      }}
                      disabled={loading || disconnecting}
                      aria-label={
                        loading
                          ? "Connecting wallet"
                          : `Connect ${selectedWallet}`
                      }
                      className={`${PRIMARY_BUTTON} pt-3`}
                    >
                      {loading ? (
                        <>
                          <LoaderCircle
                            size={19}
                            className="animate-spin motion-reduce:animate-none"
                            aria-hidden="true"
                          />
                          Connecting...
                        </>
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

                          <span>Connect {selectedWallet}</span>
                        </>
                      )}
                    </button>
                  )}

                  <p className="text-center text-xs text-muted-foreground">
                    Powered by Reown AppKit
                  </p>
                </div>
              )}
            </section>
          </div>

          <Link
            to={backTo}
            className="mt-6 inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to wallets
          </Link>
        </div>
      </main>
    </div>
  );
}
