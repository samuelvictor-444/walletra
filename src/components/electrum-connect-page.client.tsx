import { useCallback, useEffect, useState } from "react";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  LoaderCircle,
  LockKeyhole,
  MonitorDown,
  ShieldCheck,
  Smartphone,
  Unplug,
} from "lucide-react";

import { Link } from "@tanstack/react-router";

import { WalletraHeader } from "@/components/walletra-header";
import { WalletMark } from "@/components/wallet-mark";

const BRIDGE_URL = "http://127.0.0.1:8765";
const SESSION_KEY = "walletra_electrum_session";

const BRIDGE_DOWNLOAD_URL =
  "https://github.com/samuelvictor-444/walletra/releases/download/v3.1.0/Walletra-Bridge-Setup.exe";

type ElectrumStatusResponse = {
  success: boolean;
  connected: boolean;
  network: string;
  version: string;
  blockchainHeight: number;
  serverHeight: number;
  walletLoaded: boolean;
  walletSynchronized: boolean;
  walletUnlocked: boolean;
};

type ElectrumWalletResponse = {
  success: boolean;
  network: string;
  addresses: string[];
  addressCount: number;
  balance: {
    confirmed?: string | number;
    unconfirmed?: string | number;
    unmatured?: string | number;
  };
  synchronized: boolean;
};

type SessionResponse = {
  success: boolean;
  sessionToken: string;
  expiresIn: number;
};

type PairResponse = {
  success: boolean;
  sessionId: string;
  browserToken: string;
  pairingToken: string;
  expiresIn: number;
};

type PairStatusResponse = {
  success: boolean;
  status: "waiting" | "approved" | "rejected" | "expired";
  walletInfo?: {
    walletType: "bitcoin";
    network: "mainnet" | "testnet";
    address: string;
    balanceSats: number;
  };
  expiresAt: number;
};

type ConnectedWallet = {
  address: string;
  addressCount: number;
  balance: string;
  synchronized: boolean;
  network: string;
  version: string;
  blockchainHeight: number;
  serverHeight: number;
};

type AndroidPairing = {
  sessionId: string;
  browserToken: string;
  expiresAt: number;
};

async function bridgeRequest<T>(
  endpoint: string,
  token: string,
  method: "GET" | "POST" | "DELETE" = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch(`${BRIDGE_URL}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.detail || "Unable to communicate with Electrum.",
    );
  }

  if (!data?.success) {
    throw new Error("The Electrum bridge returned an invalid response.");
  }

  return data as T;
}

async function getWalletInformation(
  token: string,
): Promise<ConnectedWallet> {
  const [status, wallet] = await Promise.all([
    bridgeRequest<ElectrumStatusResponse>(
      "/api/electrum/status",
      token,
    ),
    bridgeRequest<ElectrumWalletResponse>(
      "/api/electrum/wallet",
      token,
    ),
  ]);

  if (!status.connected || !status.walletLoaded) {
    throw new Error("Electrum wallet is no longer available.");
  }

  if (!wallet.addresses?.[0]) {
    throw new Error("No receiving address was returned by Electrum.");
  }

  return {
    address: wallet.addresses[0],
    addressCount: wallet.addressCount,
    balance: String(wallet.balance?.confirmed ?? "0"),
    synchronized: wallet.synchronized,
    network: status.network,
    version: status.version,
    blockchainHeight: status.blockchainHeight,
    serverHeight: status.serverHeight,
  };
}

export function ElectrumConnectPage() {
  const [pairingToken, setPairingToken] = useState("");
  const [sessionToken, setSessionToken] = useState("");

  const [connectedWallet, setConnectedWallet] =
    useState<ConnectedWallet | null>(null);

  const [connecting, setConnecting] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [bitcoinAddress, setBitcoinAddress] = useState("");
  const [bitcoinAmount, setBitcoinAmount] = useState("");

  const [androidPairing, setAndroidPairing] =
    useState<AndroidPairing | null>(null);

  const [androidWaiting, setAndroidWaiting] = useState(false);

  const isAndroid =
    typeof navigator !== "undefined" &&
    /Android/i.test(navigator.userAgent);

  // Restore existing Windows Bridge session.
  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      if (isAndroid) {
        setRestoring(false);
        return;
      }

      try {
        const savedToken = sessionStorage.getItem(SESSION_KEY);

        if (!savedToken) return;

        const wallet = await getWalletInformation(savedToken);

        if (cancelled) return;

        setSessionToken(savedToken);
        setConnectedWallet(wallet);
        setLastUpdated(new Date());
      } catch {
        if (!cancelled) {
          sessionStorage.removeItem(SESSION_KEY);
          setSessionToken("");
          setConnectedWallet(null);
        }
      } finally {
        if (!cancelled) {
          setRestoring(false);
        }
      }
    }

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, [isAndroid]);

  // Android: create pairing session and open Electrum.
  async function handleAndroidConnect() {
    if (connecting || androidWaiting) return;

    setConnecting(true);
    setError("");

    try {
      const response = await fetch("/api/electrum/pair", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
      });

      const result = (await response.json()) as PairResponse;

      if (
        !response.ok ||
        !result.success ||
        !result.sessionId ||
        !result.browserToken ||
        !result.pairingToken
      ) {
        throw new Error(
          "Could not create an Electrum pairing session.",
        );
      }

      setAndroidPairing({
        sessionId: result.sessionId,
        browserToken: result.browserToken,
        expiresAt: Date.now() + result.expiresIn * 1000,
      });

      setAndroidWaiting(true);

      const deepLink = new URL("walletra://connect");

      deepLink.searchParams.set("sessionId", result.sessionId);
      deepLink.searchParams.set("pairingToken", result.pairingToken);

      window.location.href = deepLink.toString();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start Electrum connection.",
      );

      setAndroidWaiting(false);
      setAndroidPairing(null);
    } finally {
      setConnecting(false);
    }
  }

  // Android: check pairing status until Electrum approves or rejects.
  useEffect(() => {
    if (androidPairing === null || !androidWaiting) return;

    // Capture the non-null pairing for the asynchronous polling function.
    const pairing = androidPairing;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let checking = false;

    async function checkPairing() {
      if (cancelled || checking) return;

      if (Date.now() >= pairing.expiresAt) {
        setAndroidWaiting(false);
        setAndroidPairing(null);
        setError(
          "The Electrum pairing request expired. Please try again.",
        );
        return;
      }

      checking = true;

      try {
        const response = await fetch(
          `/api/electrum/status?sessionId=${encodeURIComponent(
            pairing.sessionId,
          )}`,
          {
            headers: {
              Authorization: `Bearer ${pairing.browserToken}`,
            },
            cache: "no-store",
          },
        );

        const result =
          (await response.json()) as PairStatusResponse;

        if (!response.ok || !result.success) {
          throw new Error(
            "Unable to check Electrum connection.",
          );
        }

        if (
          result.status === "approved" &&
          result.walletInfo
        ) {
          const wallet = result.walletInfo;

          setConnectedWallet({
            address: wallet.address,
            addressCount: 1,
            balance: (wallet.balanceSats / 100000000).toFixed(8),
            synchronized: true,
            network: wallet.network,
            version: "Electrum Android",
            blockchainHeight: 0,
            serverHeight: 0,
          });

          setLastUpdated(new Date());
          setAndroidWaiting(false);
          setAndroidPairing(null);
          setError("");
          return;
        }

        if (
          result.status === "rejected" ||
          result.status === "expired"
        ) {
          setAndroidWaiting(false);
          setAndroidPairing(null);
          setError(
            "The Electrum connection request was not approved.",
          );
          return;
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to check Electrum connection.",
          );
        }
      } finally {
        checking = false;
      }

      if (!cancelled) {
        timer = setTimeout(checkPairing, 2000);
      }
    }

    checkPairing();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        if (timer) clearTimeout(timer);
        checkPairing();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;

      if (timer) clearTimeout(timer);

      document.removeEventListener(
        "visibilitychange",
        handleVisibility,
      );
    };
  }, [androidPairing, androidWaiting]);

  // Windows: connect through the existing desktop bridge.
  async function handleConnect() {
    if (!pairingToken.trim() || connecting) return;

    setConnecting(true);
    setError("");

    try {
      const result = await bridgeRequest<SessionResponse>(
        "/api/electrum/session",
        pairingToken.trim(),
        "POST",
        {
          pairingToken: pairingToken.trim(),
        },
      );

      if (!result.sessionToken) {
        throw new Error("The bridge did not return a session token.");
      }

      const wallet = await getWalletInformation(result.sessionToken);

      sessionStorage.setItem(SESSION_KEY, result.sessionToken);

      setSessionToken(result.sessionToken);
      setConnectedWallet(wallet);
      setLastUpdated(new Date());
      setPairingToken("");
    } catch (err) {
      setConnectedWallet(null);
      setSessionToken("");

      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to Electrum.",
      );
    } finally {
      setConnecting(false);
    }
  }

  // Refresh Windows wallet information.
  const refreshWallet = useCallback(async () => {
    if (!sessionToken) return;

    try {
      const wallet = await getWalletInformation(sessionToken);

      setConnectedWallet(wallet);
      setLastUpdated(new Date());
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to refresh Electrum wallet.",
      );
    }
  }, [sessionToken]);

  useEffect(() => {
    if (!sessionToken || !connectedWallet || isAndroid) return;

    let refreshing = false;

    async function refresh() {
      if (refreshing) return;

      refreshing = true;

      try {
        await refreshWallet();
      } finally {
        refreshing = false;
      }
    }

    const interval = window.setInterval(refresh, 15000);

    return () => window.clearInterval(interval);
  }, [sessionToken, connectedWallet?.address, refreshWallet, isAndroid]);

  // Disconnect wallet.
  async function handleDisconnect() {
    const token = sessionToken;

    setConnectedWallet(null);
    setSessionToken("");
    setPairingToken("");
    setAndroidPairing(null);
    setAndroidWaiting(false);
    setError("");
    setCopied(false);
    setLastUpdated(null);

    sessionStorage.removeItem(SESSION_KEY);

    if (token) {
      try {
        await bridgeRequest(
          "/api/electrum/session",
          token,
          "DELETE",
        );
      } catch {
        // The local session has already been cleared.
      }
    }
  }

  // Copy Bitcoin address.
  async function handleCopyAddress() {
    if (!connectedWallet?.address) return;

    try {
      await navigator.clipboard.writeText(
        connectedWallet.address,
      );

      setCopied(true);

      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy the receiving address.");
    }
  }

  // Existing Android Bitcoin payment URI functionality.
  function handleOpenElectrum() {
    const address = bitcoinAddress.trim();

    if (!address) {
      setError("Enter a Bitcoin receiving address first.");
      return;
    }

    if (
      bitcoinAmount &&
      (!Number.isFinite(Number(bitcoinAmount)) ||
        Number(bitcoinAmount) <= 0)
    ) {
      setError("Enter a valid Bitcoin amount.");
      return;
    }

    setError("");

    const params = new URLSearchParams();

    if (bitcoinAmount) {
      params.set("amount", bitcoinAmount);
    }

    const paymentUri = `bitcoin:${address}${params.toString() ? `?${params.toString()}` : ""
      }`;

    window.location.href = paymentUri;
  }

  const isConnected = connectedWallet !== null;

  return (
    <div className="wallet-connect-page">
      <WalletraHeader backTo="/hot-wallets" />

      <main className="selection-main">
        <div className="page-container">
          <header className="page-intro">
            <span className="section-eyebrow">
              BITCOIN WALLET CONNECTION
            </span>

            <h1>Connect Electrum</h1>

            <p>
              Connect your local Electrum Bitcoin wallet to
              Walletra using a secure, read-only connection.
            </p>
          </header>

          <div className="wallet-connect-card mx-auto w-full max-w-lg rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-muted/50">
              <WalletMark
                wallet={{
                  name: "Electrum",
                  description: "Lightweight Bitcoin wallet.",
                  icon: "electrum",
                }}
                size={36}
              />
            </div>

            <h2 className="text-xl font-semibold">
              Electrum Bitcoin Wallet
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {restoring
                ? "Checking your previous connection..."
                : isAndroid
                  ? isConnected
                    ? "Your Electrum wallet is connected."
                    : "Electrum mobile wallet integration."
                  : isConnected
                    ? "Your Electrum wallet is connected."
                    : "Connect to your running Electrum desktop wallet."}
            </p>

            {restoring ? (
              <div className="flex justify-center py-10">
                <LoaderCircle
                  size={28}
                  className="animate-spin text-primary"
                />
              </div>
            ) : isAndroid && connectedWallet === null ? (
              <>
                <div className="mt-6 rounded-xl border border-border bg-muted/30 p-4 text-left">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Smartphone size={23} />
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold">
                        Electrum Android
                      </h3>

                      <p className="text-xs text-muted-foreground">
                        Bitcoin mobile integration
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    Connect your installed Electrum wallet to Walletra.
                    Electrum will ask you to approve sharing your
                    public wallet information.
                  </p>

                  {androidWaiting && (
                    <div className="mt-4 flex items-center gap-3 rounded-lg border border-border bg-background p-3">
                      <LoaderCircle
                        size={20}
                        className="animate-spin text-primary"
                      />

                      <div>
                        <p className="text-sm font-medium">
                          Waiting for Electrum approval
                        </p>

                        <p className="text-xs text-muted-foreground">
                          Approve the connection in Electrum, then
                          return here.
                        </p>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleAndroidConnect}
                    disabled={connecting || androidWaiting}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {connecting || androidWaiting ? (
                      <>
                        <LoaderCircle
                          size={18}
                          className="animate-spin"
                        />
                        {androidWaiting
                          ? "Waiting for approval..."
                          : "Connecting..."}
                      </>
                    ) : (
                      <>
                        <Smartphone size={18} />
                        Connect Electrum
                      </>
                    )}
                  </button>

                  <a
                    href="https://electrum.org/#download"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 block text-center text-xs font-medium text-primary"
                  >
                    Get Electrum for Android
                  </a>
                </div>

                <div className="mt-4 rounded-xl border border-border bg-muted/30 p-4 text-left">
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      size={19}
                      className="text-primary"
                    />

                    <p className="text-sm font-medium">
                      Read-only wallet access
                    </p>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Walletra only receives your approved Bitcoin
                    network, receiving address and balance. Your
                    recovery phrase, private keys and wallet password
                    are never requested.
                  </p>
                </div>
              </>
            ) : isAndroid && connectedWallet !== null ? (
              <>
                <div className="mt-5 flex justify-center">
                  <span className="inline-flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/10 px-3 py-1.5 text-xs font-medium text-green-600">
                    <CheckCircle2 size={15} />
                    Connected successfully
                  </span>
                </div>

                <div className="mt-6 rounded-xl border border-border bg-muted/40 p-4 text-left">
                  <p className="text-xs font-medium text-muted-foreground">
                    BITCOIN RECEIVING ADDRESS
                  </p>

                  <p className="mt-2 break-all font-mono text-sm leading-relaxed">
                    {connectedWallet.address}
                  </p>

                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-primary"
                  >
                    <Copy size={14} />
                    {copied ? "Copied" : "Copy address"}
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-muted/40 p-4 text-left">
                    <p className="text-xs text-muted-foreground">
                      NETWORK
                    </p>

                    <p className="mt-2 text-sm font-semibold">
                      {connectedWallet.network === "testnet"
                        ? "Bitcoin Testnet"
                        : "Bitcoin Mainnet"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/40 p-4 text-left">
                    <p className="text-xs text-muted-foreground">
                      CONFIRMED BALANCE
                    </p>

                    <p className="mt-2 text-sm font-semibold">
                      {connectedWallet.balance} BTC
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-muted/40 p-4 text-left">
                    <p className="text-xs text-muted-foreground">
                      RECEIVING ADDRESSES
                    </p>

                    <p className="mt-2 text-sm font-semibold">
                      {connectedWallet.addressCount}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/40 p-4 text-left">
                    <p className="text-xs text-muted-foreground">
                      SYNCHRONIZATION
                    </p>

                    <p className="mt-2 text-sm font-semibold">
                      {connectedWallet.synchronized
                        ? "Synchronized"
                        : "Syncing"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-border bg-muted/30 p-4 text-left">
                  <p className="text-sm font-medium">
                    Electrum connection information
                  </p>

                  <p className="mt-2 text-xs text-muted-foreground">
                    Electrum version: {connectedWallet.version}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Blockchain height: {connectedWallet.blockchainHeight}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Server height: {connectedWallet.serverHeight}
                  </p>

                  {lastUpdated && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Last updated: {lastUpdated.toLocaleTimeString()}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex gap-3 rounded-xl border border-green-500/20 bg-green-500/5 p-4 text-left">
                  <ShieldCheck
                    size={20}
                    className="mt-0.5 shrink-0 text-green-600"
                  />

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Your wallet is connected through the approved
                    read-only connection.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <Unplug size={17} />
                  Disconnect Wallet
                </button>
              </>
            ) : connectedWallet === null ? (
              <>
                {/* WINDOWS BRIDGE DOWNLOAD */}
                <div className="mt-6 rounded-xl border border-border bg-muted/30 p-4 text-left">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <MonitorDown size={23} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold">
                          Walletra Bridge
                        </h3>

                        <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          v3.1.0
                        </span>
                      </div>

                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        Install the Windows desktop bridge to securely
                        connect your local Electrum Bitcoin wallet.
                      </p>
                    </div>
                  </div>

                  <a
                    href={BRIDGE_DOWNLOAD_URL}
                    download="Walletra-Bridge-Setup.exe"
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
                  >
                    <Download size={17} />
                    Download for Windows
                  </a>

                  <p className="mt-2 text-center text-[11px] text-muted-foreground">
                    Windows desktop · Electrum 4.8.4 compatible
                  </p>
                </div>

                {/* INSTALLATION INSTRUCTIONS */}
                <div className="mt-4 rounded-xl border border-border p-4 text-left">
                  <h3 className="text-sm font-semibold">
                    How to get started
                  </h3>

                  <div className="mt-3 space-y-3">
                    {[
                      "Download and install Walletra Bridge on your Windows computer.",
                      "Open Walletra Bridge and make sure it is running.",
                      "Copy the pairing token displayed in the application.",
                      "Enter the token below to connect your wallet.",
                    ].map((step, index) => (
                      <div key={step} className="flex gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                          {index + 1}
                        </span>

                        <p className="pt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {step}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* PAIRING TOKEN */}
                <div className="mt-4 rounded-xl border border-border bg-muted/30 p-4 text-left">
                  <div className="flex items-center gap-2">
                    <LockKeyhole size={18} className="text-primary" />

                    <p className="text-sm font-medium">
                      Bridge pairing token
                    </p>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Already installed Walletra Bridge? Open the
                    application and enter its temporary pairing token.
                  </p>

                  <input
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    value={pairingToken}
                    onChange={(event) =>
                      setPairingToken(event.target.value)
                    }
                    placeholder="Enter your pairing token"
                    className="mt-4 w-full rounded-lg border border-border bg-background px-3 py-3 text-sm outline-none transition focus:border-primary"
                  />
                </div>

                <div className="mt-4 flex gap-3 rounded-xl border border-border bg-muted/30 p-4 text-left">
                  <ShieldCheck
                    size={20}
                    className="mt-0.5 shrink-0 text-primary"
                  />

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Your pairing token creates a temporary
                    authenticated session with your local bridge.
                    Walletra does not request your recovery phrase
                    or private keys.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleConnect}
                  disabled={!pairingToken.trim() || connecting}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {connecting ? (
                    <>
                      <LoaderCircle
                        size={18}
                        className="animate-spin"
                      />
                      Connecting...
                    </>
                  ) : (
                    <>
                      <LockKeyhole size={18} />
                      Connect Electrum
                    </>
                  )}
                </button>
              </>
            ) : (
              <>
                <div className="mt-5 flex justify-center">
                  <span className="inline-flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/10 px-3 py-1.5 text-xs font-medium text-green-600">
                    <CheckCircle2 size={15} />
                    Connected successfully
                  </span>
                </div>

                <div className="mt-6 rounded-xl border border-border bg-muted/40 p-4 text-left">
                  <p className="text-xs font-medium text-muted-foreground">
                    BITCOIN RECEIVING ADDRESS
                  </p>

                  <p className="mt-2 break-all font-mono text-sm leading-relaxed">
                    {connectedWallet.address}
                  </p>

                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-primary"
                  >
                    <Copy size={14} />
                    {copied ? "Copied" : "Copy address"}
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-muted/40 p-4 text-left">
                    <p className="text-xs text-muted-foreground">
                      NETWORK
                    </p>

                    <p className="mt-2 text-sm font-semibold">
                      {connectedWallet.network === "testnet"
                        ? "Bitcoin Testnet"
                        : "Bitcoin Mainnet"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/40 p-4 text-left">
                    <p className="text-xs text-muted-foreground">
                      CONFIRMED BALANCE
                    </p>

                    <p className="mt-2 text-sm font-semibold">
                      {connectedWallet.balance} BTC
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-muted/40 p-4 text-left">
                    <p className="text-xs text-muted-foreground">
                      RECEIVING ADDRESSES
                    </p>

                    <p className="mt-2 text-sm font-semibold">
                      {connectedWallet.addressCount}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/40 p-4 text-left">
                    <p className="text-xs text-muted-foreground">
                      SYNCHRONIZATION
                    </p>

                    <p className="mt-2 text-sm font-semibold">
                      {connectedWallet.synchronized
                        ? "Synchronized"
                        : "Syncing"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-border bg-muted/30 p-4 text-left">
                  <p className="text-sm font-medium">
                    Electrum connection information
                  </p>

                  <p className="mt-2 text-xs text-muted-foreground">
                    Electrum version: {connectedWallet.version}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Blockchain height: {connectedWallet.blockchainHeight}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Server height: {connectedWallet.serverHeight}
                  </p>

                  {lastUpdated && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Last updated: {lastUpdated.toLocaleTimeString()}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex gap-3 rounded-xl border border-green-500/20 bg-green-500/5 p-4 text-left">
                  <ShieldCheck
                    size={20}
                    className="mt-0.5 shrink-0 text-green-600"
                  />

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Your wallet is connected through the local
                    read-only bridge. Disconnecting Walletra will
                    not close Electrum or unload your wallet.
                  </p>
                </div>

                {/* VERIFY WALLET BUTTON - PRESERVED */}
                <button
                  type="button"
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <Unplug size={17} />
                  Verify Wallet
                </button>

                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <Unplug size={17} />
                  Disconnect Wallet
                </button>
              </>
            )}

            {error && (
              <div
                role="alert"
                className="mt-4 flex gap-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-left text-sm text-destructive"
              >
                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0"
                />

                <span>{error}</span>
              </div>
            )}

            <Link
              to="/hot-wallets"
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
