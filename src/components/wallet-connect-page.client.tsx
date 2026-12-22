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
import { useEffect, useRef, useState, type ReactNode } from "react";

import { WalletMark } from "@/components/wallet-mark";
import type { Wallet as WalletRecord } from "@/lib/walletra-data";

import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Info,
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
   ANDROID INTENT URL BUILDER

   Shared by every wallet that launches an installed Android
   app directly, so the intent string is built the same way
   in exactly one place.
------------------------------------------------------- */

function buildAndroidIntentUrl(packageName: string): string {
  return (
    "intent://#Intent;" +
    "action=android.intent.action.MAIN;" +
    "category=android.intent.category.LAUNCHER;" +
    `package=${packageName};` +
    "end"
  );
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
    <div className="min-w-0 rounded-xl border border-border/70 bg-gradient-to-b from-muted/50 to-muted/20 p-3 text-left sm:p-4">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/80">
        {label}
      </p>

      <p
        className={`mt-1.5 wrap-break-word text-sm font-semibold tracking-tight text-foreground ${mono ? "font-mono tracking-normal" : ""}`}
      >
        {children}
      </p>
    </div>
  );
}

const PRIMARY_BUTTON =
  "flex min-h-[50px] w-full items-center justify-center gap-2.5 lg:min-h-11 rounded-xl bg-primary px-4 py-3 text-sm font-semibold tracking-tight text-primary-foreground shadow-md shadow-primary/25 transition-all duration-150 hover:shadow-lg hover:shadow-primary/30 hover:brightness-[1.04] active:scale-[0.99] active:brightness-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none";

const SECONDARY_BUTTON =
  "flex min-h-[50px] w-full items-center justify-center gap-2 lg:min-h-11 rounded-xl border border-border bg-background px-4 py-3 text-sm font-medium tracking-tight text-foreground transition-all duration-150 hover:border-foreground/20 hover:bg-muted active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60";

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

  // Informational copy (e.g. "COLDCARD needs Nunchuk") that is
  // NOT a failure, so it must never render in the red error box.
  const [notice, setNotice] = useState("");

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
     EXTERNAL APP LAUNCH TIMER

     Tracks the single pending fallback timeout used by
     attemptMobileAppLaunch, so a later attempt or an unmount
     can always cancel a stale one instead of leaving it to
     fire against unmounted state.
  ------------------------------------------------------- */

  const appLaunchTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (appLaunchTimeoutRef.current !== null) {
        window.clearTimeout(appLaunchTimeoutRef.current);
        appLaunchTimeoutRef.current = null;
      }
    };
  }, []);

  /* -------------------------------------------------------
     ATTEMPT TO LAUNCH AN EXTERNAL WALLET APP

     Used by any cold wallet that hands off to its own native
     app (ELLIPAL, Keystone, COLDCARD's Nunchuk companion)
     instead of using Reown's WalletConnect flow.

     - On Android: fires the intent URL, then waits briefly to
       see whether the tab is backgrounded (app opened) before
       deciding whether to show the fallback notice. The caller
       awaits this, so the "Connecting..." state on the button
       stays correct for the whole attempt instead of clearing
       the instant the redirect is kicked off.
     - On iOS: there is no confirmed custom URL scheme for these
       wallets, so this goes straight to the App Store listing
       rather than guessing at a scheme that may not exist.
     - Everywhere else (desktop, or an unrecognized platform):
       shows the fallback message as a neutral notice, since
       there is nothing meaningful to launch.

     This cannot be certain the app actually opened (no browser
     API confirms that), so a backgrounded tab is treated as
     "likely opened" and a tab that stays visible past the
     timeout is treated as "likely did not open."
  ------------------------------------------------------- */

  function attemptMobileAppLaunch({
    androidPackage,
    iosStoreUrl,
    fallbackMessage,
  }: {
    androidPackage?: string;
    iosStoreUrl?: string;
    fallbackMessage: string;
  }): Promise<void> {
    return new Promise((resolve) => {
      const userAgent = navigator.userAgent;
      const isAndroid = /Android/i.test(userAgent);
      const isIOS = /iPhone|iPad|iPod/i.test(userAgent);

      if (isAndroid && androidPackage) {
        let settled = false;

        const cleanup = () => {
          document.removeEventListener(
            "visibilitychange",
            handleVisibilityChange,
          );

          if (appLaunchTimeoutRef.current !== null) {
            window.clearTimeout(appLaunchTimeoutRef.current);
            appLaunchTimeoutRef.current = null;
          }
        };

        function handleVisibilityChange() {
          if (document.visibilityState === "hidden" && !settled) {
            settled = true;
            cleanup();
            resolve();
          }
        }

        document.addEventListener(
          "visibilitychange",
          handleVisibilityChange,
        );

        window.location.href =
          buildAndroidIntentUrl(androidPackage);

        appLaunchTimeoutRef.current = window.setTimeout(() => {
          if (!settled) {
            settled = true;
            cleanup();

            if (document.visibilityState === "visible") {
              setNotice(fallbackMessage);
            }

            resolve();
          }
        }, 1800);

        return;
      }

      if (isIOS && iosStoreUrl) {
        window.location.href = iosStoreUrl;
        resolve();
        return;
      }

      setNotice(fallbackMessage);
      resolve();
    });
  }

  /* -------------------------------------------------------
     ATOMIC WALLET EIP-6963 PROVIDER DISCOVERY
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
    setNotice("");

    try {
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
         LEDGER WALLET MOBILE / WALLETCONNECT
      ----------------------------------------------- */

      if (selectedWallet === "Ledger") {
        console.log(
          "[Walletra] Starting Ledger Wallet connection through Reown WalletConnect...",
        );

        await open({
          view: "Connect",
        });

        return;
      }

      // if (selectedWallet === "ELLIPAL") {
      //   const userAgent = navigator.userAgent;
      //   const isAndroid = /Android/i.test(userAgent);
      //   const isIOS = /iPhone|iPad|iPod/i.test(userAgent);

      //   if (isAndroid) {
      //     console.log("[Walletra] Opening ELLIPAL...");

      //     window.location.href =
      //       "intent://#Intent;" +
      //       "package=com.ellipal.wallet;" +
      //       "action=android.intent.action.MAIN;" +
      //       "category=android.intent.category.LAUNCHER;" +
      //       "end";

      //     return;
      //   }

      //   if (isIOS) {
      //     window.location.href =
      //       "https://apps.apple.com/app/ellipal/id1443677185";
      //     return;
      //   }

      //   await open({ view: "Connect" });
      //   return;
      // }

      if (selectedWallet === "ELLIPAL") {
  console.log(
    "[Walletra] Starting ELLIPAL connection through Reown WalletConnect...",
  );

  await open({ view: "Connect" });
  return;
}

      /* -----------------------------------------------
         TREZOR SUITE MOBILE / WALLETCONNECT
      ----------------------------------------------- */

      if (selectedWallet === "Trezor") {
        console.log(
          "[Walletra] Starting Trezor Suite connection through Reown WalletConnect...",
        );

        await open({
          view: "Connect",
        });

        return;
      }

      /* -----------------------------------------------
         TANGEM WALLET MOBILE / WALLETCONNECT
      ----------------------------------------------- */

      if (selectedWallet === "Tangem") {
        console.log(
          "[Walletra] Starting Tangem Wallet connection through Reown WalletConnect...",
        );

        await open({
          view: "Connect",
        });

        return;
      }


      /* -----------------------------------------------
         KEYSTONE NEXUS MOBILE APP HANDOFF
      ----------------------------------------------- */

      if (selectedWallet === "Keystone") {
        const userAgent = navigator.userAgent;
        const isAndroid = /Android/i.test(userAgent);
        const isIOS = /iPhone|iPad|iPod/i.test(userAgent);

        if (isAndroid || isIOS) {
          console.log(
            "[Walletra] Opening Keystone Nexus...",
          );

          window.location.href = "keystone-wallet://";
          return;
        }

        console.log(
          "[Walletra] Opening desktop wallet connection...",
        );

        await open({ view: "Connect" });
        return;
      }



      /* -----------------------------------------------
         COLDCARD + NUNCHUK MOBILE APP HANDOFF
      ----------------------------------------------- */

      if (selectedWallet === "COLDCARD") {
        const userAgent = navigator.userAgent;
        const isAndroid = /Android/i.test(userAgent);
        const isIOS = /iPhone|iPad|iPod/i.test(userAgent);

        if (isAndroid) {
          console.log(
            "[Walletra] Opening Nunchuk for COLDCARD...",
          );

          const intentUrl =
            "intent://#Intent;" +
            "scheme=bitcoin;" +
            "package=io.nunchuk.android;" +
            "action=android.intent.action.VIEW;" +
            "end";

          window.location.href = intentUrl;
          return;
        }

        if (isIOS) {
          window.location.href =
            "https://apps.apple.com/us/app/nunchuk-bitcoin-wallet/id1563190073";
          return;
        }

        setError(
          "COLDCARD is a Bitcoin-only air-gapped signer. Use Nunchuk or Sparrow to prepare Bitcoin PSBTs, then review and sign them on your COLDCARD hardware device.",
        );

        return;
      }

      if (selectedWallet === "BitBox") {
        const userAgent = navigator.userAgent;
        const isAndroid = /Android/i.test(userAgent);
        const isIOS = /iPhone|iPad|iPod/i.test(userAgent);

        if (isAndroid) {
          console.log("[Walletra] Opening BitBoxApp...");
          window.location.href = "aopp://";
          return;
        }

        if (isIOS) {
          window.location.href =
            "https://apps.apple.com/app/bitboxapp/id1446947799";
          return;
        }

        await open({ view: "Connect" });
        return;
      }

      /* -----------------------------------------------
         SAFEPAL EXTENSION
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
    setNotice("");
    setDisconnecting(true);

    try {
      localStorage.setItem(
        disconnectStorageKey,
        "true",
      );

      if (
        evmAccount.isConnected ||
        solanaAccount.isConnected
      ) {
        await disconnectAppKit();
      }

      setAtomicExtensionAddress("");
      setAtomicExtensionChainId("");

      setSafePalExtensionAddress("");
      setSafePalExtensionChainId("");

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

  const steps =
    selectedWallet === "Ledger"
      ? [
        "Choose Ledger from the wallet list in the Reown connection window.",
        "On mobile, Ledger Wallet should open so you can select an account and review the request.",
        "Approve the connection in Ledger Wallet, then return here to verify your wallet.",
      ]
      : selectedWallet === "Trezor"
        ? [
          "Tap Connect Trezor to open the Reown connection window and start a WalletConnect session.",
          "On mobile, open Trezor Suite and connect your Trezor device. Its WalletConnect controls are available after a compatible device is connected.",
          "In Trezor Suite, open Settings > Connections > Add WalletConnect, then scan the QR code or use the connection link when offered. Approve the request in Suite and on your device.",
        ]
        : selectedWallet === "Tangem"
          ? [
            "Tap Connect Tangem and choose WalletConnect in the connection window.",
            "On mobile, select Tangem from the WalletConnect wallet list. On desktop, open Tangem Wallet and scan the QR code using its QR scanner or WalletConnect connection screen.",
            "Review Walletra's name, domain, requested permissions, and networks in Tangem, then approve. A Tangem card or ring is required for hardware authorization and signing.",
          ]
          : selectedWallet === "ELLIPAL"
            ? [
              "Tap Connect ELLIPAL to attempt to open the installed ELLIPAL mobile app.",
              "If the app opens, return to Walletra afterward. This confirms only that the app handoff works.",
              "A compatible ELLIPAL cold wallet is required to connect a cold account and approve hardware-backed signing requests.",
            ]
            : selectedWallet === "Keystone"
              ? [
                "Tap Connect Keystone to attempt to open the installed Keystone Nexus app, or the official app listing if it isn't installed.",
                "On your Keystone hardware wallet, open the Keystone Nexus pairing option to display its QR code.",
                "In Nexus, choose Scan to connect and scan the QR code. App launch or pairing alone does not establish a Walletra dApp session.",
              ]
              : selectedWallet === "COLDCARD"
                ? [
                  "COLDCARD is a Bitcoin-only air-gapped signer. It does not use EVM WalletConnect.",
                  "Tap Connect COLDCARD to attempt to open the installed Nunchuk app, or its app listing if it isn't installed.",
                  "Use Nunchuk to coordinate a Bitcoin PSBT workflow with your COLDCARD. Verify transaction details on the hardware device before signing.",
                ]
                : selectedWallet === "BitBox"
                  ? [
                    "Tap Connect BitBox to open the Reown connection window.",
                    "In BitBoxApp, open your Ethereum account and choose WalletConnect. Scan the QR code or use the connection URI.",
                    "BitBox WalletConnect currently supports Ethereum mainnet. Approve the session in BitBoxApp and confirm hardware actions on your BitBox02.",
                  ]
                  : [
                    "Choose how to connect in the window that opens.",
                    "Approve the request inside your wallet.",
                    "Come back here to verify your wallet.",
                  ];

  return (
    <div className="wallet-connect-page min-h-screen bg-background">
      <WalletraHeader backTo={backTo} />

      <main className="flex min-h-[calc(100dvh-4.5rem)] items-center px-3.5 py-5 sm:px-6 sm:py-8 lg:min-h-[calc(100vh-4.5rem)] lg:py-6">
        <div className="mx-auto w-full max-w-4xl">
          <div className="flex min-h-[560px] flex-col overflow-hidden rounded-[22px] border border-border/80 bg-card shadow-lg shadow-black/[0.05] ring-1 ring-black/[0.02] sm:min-h-0 sm:rounded-[28px] sm:shadow-xl sm:shadow-black/[0.06] lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">

            {/* IDENTITY: icon + title + status */}

            <section
              aria-labelledby="wallet-title"
              className="flex flex-col border-b border-border bg-gradient-to-b from-muted/50 to-muted/10 p-5 sm:p-8 lg:border-b-0 lg:border-r lg:p-8"
            >
              <span className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70 lg:block">
                Wallet connection
              </span>

              <div className="flex items-center gap-3 lg:mt-4 lg:flex-col lg:items-start lg:gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-background shadow-sm ring-1 ring-black/[0.02] sm:h-16 sm:w-16 sm:rounded-2xl lg:h-14 lg:w-14">
                  <WalletMark
                    wallet={getSelectedWalletMark(selectedWallet)}
                    size={30}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <h1
                    id="wallet-title"
                    className="truncate text-lg font-bold tracking-tight sm:text-2xl"
                  >
                    Connect {selectedWallet}
                  </h1>

                  <div className="mt-1.5 sm:mt-2">
                    {statusPill}
                  </div>
                </div>
              </div>

              <p className="mt-4 max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-sm lg:mt-4">
                Link your wallet to Walletra. You approve the
                request in your own wallet, and you can
                disconnect at any time.
              </p>

              <ol className="mt-5 space-y-3.5 sm:mt-6 sm:space-y-4">
                {steps.map((step, index) => (
                  <li
                    key={step}
                    className="flex items-start gap-3 text-sm"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-foreground/[0.06] text-xs font-bold text-foreground ring-1 ring-border/60">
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
                className="mt-6 hidden items-center gap-2 self-start rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:inline-flex"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Back to wallets
              </Link>
            </section>

            {/* RIGHT: state + actions */}

            <section
              aria-live="polite"
              className="flex flex-1 flex-col justify-center p-5 sm:p-8 lg:justify-start lg:p-8"
            >
              {isSelectedWalletConnected ? (
                <div className="space-y-3.5 sm:space-y-4">
                  <div>
                    <h2 className="text-base font-bold tracking-tight sm:text-lg">
                      Wallet connected
                    </h2>

                    <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                      Your {selectedWallet} wallet is linked.
                      Verify it to continue.
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-left sm:p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground sm:text-[11px]">
                        Wallet address
                      </p>

                      <button
                        type="button"
                        onClick={() => {
                          void handleCopyAddress();
                        }}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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

                    <p className="mt-2 break-all font-mono text-xs leading-relaxed text-foreground sm:text-sm">
                      {address}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    <InfoTile label="Network">
                      {networkName}
                    </InfoTile>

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

                  <div className="flex flex-col gap-2.5 pt-1 sm:gap-3 sm:pt-2 lg:flex-row">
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
                <div className="space-y-3.5 sm:space-y-4">
                  <div>
                    <h2 className="text-base font-bold tracking-tight sm:text-lg">
                      {anotherWalletIsConnected
                        ? "Another wallet is connected"
                        : "Ready to connect"}
                    </h2>

                    <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                      {anotherWalletIsConnected
                        ? "Disconnect it before connecting a different wallet."
                        : selectedWallet === "Ledger"
                          ? "Select Connect Ledger, then choose Ledger in the Reown wallet list. On mobile, Ledger Wallet should open for approval."
                          : selectedWallet === "Trezor"
                            ? "Select Connect Trezor to start WalletConnect. Trezor Suite may require your hardware device to be connected before you can approve the session."
                            : selectedWallet === "Tangem"
                              ? "Select Connect Tangem to start WalletConnect. Choose Tangem on mobile or scan the QR code from the Tangem app on desktop. Your Tangem card or ring is needed to authorize hardware actions."
                              : selectedWallet === "ELLIPAL"
                                ? "Select Connect ELLIPAL to attempt to open the installed mobile app. Opening the app does not mean a wallet is connected; a compatible ELLIPAL cold wallet is needed for that."
                                : selectedWallet === "Keystone"
                                  ? "Select Connect Keystone to attempt to open Keystone Nexus, then pair your hardware wallet by scanning its pairing QR code. Opening the app does not connect it to Walletra."
                                  : selectedWallet === "COLDCARD"
                                    ? "COLDCARD uses Bitcoin PSBT workflows, not EVM WalletConnect. Select Connect COLDCARD to attempt to open Nunchuk."
                                    : selectedWallet === "BitBox"
                                      ? "Connect through WalletConnect in BitBoxApp. Its WalletConnect support is currently limited to Ethereum mainnet."
                                      : `Select Connect ${selectedWallet} to open the connection window.`}
                    </p>
                  </div>

                  {anotherWalletIsConnected && (
                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5 text-left sm:p-4">
                      <div className="flex items-center gap-2">
                        <AlertCircle
                          size={17}
                          className="shrink-0 text-amber-500"
                          aria-hidden="true"
                        />

                        <p className="text-xs font-medium sm:text-sm">
                          {walletIdentityUnknown
                            ? "Connected wallet not identified"
                            : "A different wallet is connected"}
                        </p>
                      </div>

                      <p className="mt-2.5 text-[11px] text-muted-foreground sm:mt-3 sm:text-xs">
                        Connected wallet:{" "}
                        <span className="font-medium text-foreground">
                          {walletIdentityUnknown
                            ? "WalletConnect"
                            : detectedWalletName}
                        </span>
                      </p>

                      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground sm:text-xs">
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
                        className={`${SECONDARY_BUTTON} mt-3.5 sm:mt-4`}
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

                  {returnedFromWallet &&
                    !isConnected &&
                    !isConnecting && (
                      <div
                        role="status"
                        className="rounded-xl border border-border bg-muted/50 p-3.5 text-left sm:p-4"
                      >
                        <p className="text-xs font-medium sm:text-sm">
                          Welcome back
                        </p>

                        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground sm:text-xs">
                          You're back in your browser. If you
                          approved the connection in your wallet,
                          Walletra is waiting for it to complete.
                          If you cancelled, you can try again.
                        </p>
                      </div>
                    )}

                  {/* NEUTRAL NOTICE: informational, never a failure */}

                  {notice && (
                    <div
                      role="status"
                      className="flex gap-2.5 rounded-xl border border-border bg-muted/50 p-3 text-left text-xs text-foreground sm:p-3.5 sm:text-sm"
                    >
                      <Info
                        size={16}
                        className="mt-0.5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 wrap-break-word text-muted-foreground">
                        {notice}
                      </span>
                    </div>
                  )}

                  {error && (
                    <div
                      role="alert"
                      className="flex gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-left text-xs text-destructive sm:p-3.5 sm:text-sm"
                    >
                      <AlertCircle
                        size={16}
                        className="mt-0.5 shrink-0"
                        aria-hidden="true"
                      />

                      <span className="min-w-0 wrap-break-word">
                        {error}
                      </span>
                    </div>
                  )}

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

                  <p className="text-center text-[11px] font-medium tracking-wide text-muted-foreground/60">
                    Powered by Reown AppKit
                  </p>
                </div>
              )}
            </section>
          </div>

          <Link
            to={backTo}
            className="mt-5 inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to wallets
          </Link>
        </div>
      </main>
    </div>
  );
}