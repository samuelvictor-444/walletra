
export interface EthereumProvider {
  isMetaMask?: boolean;
  isTrust?: boolean;
  isCoinbaseWallet?: boolean;
  isExodus?: boolean;
  isPhantom?: boolean;

  providers?: EthereumProvider[];

  request: (args: {
    method: string;
    params?: unknown[];
  }) => Promise<unknown>;

  on?: (
    event: string,
    listener: (...args: unknown[]) => void,
  ) => void;

  removeListener?: (
    event: string,
    listener: (...args: unknown[]) => void,
  ) => void;
}

interface EIP6963ProviderInfo {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
}

interface EIP6963ProviderDetail {
  info: EIP6963ProviderInfo;
  provider: EthereumProvider;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;

    trustwallet?: {
      ethereum?: EthereumProvider;
    };

    coinbaseWalletExtension?: EthereumProvider;

    exodus?: {
      ethereum?: EthereumProvider;
    };

    phantom?: {
      ethereum?: EthereumProvider;
    };

    addEventListener(
      type: "eip6963:announceProvider",
      listener: (event: CustomEvent<EIP6963ProviderDetail>) => void,
    ): void;

    removeEventListener(
      type: "eip6963:announceProvider",
      listener: (event: CustomEvent<EIP6963ProviderDetail>) => void,
    ): void;
  }
}

export interface ConnectedWallet {
  address: string;
  chainId: string;
  walletName: string;
}

export type HotWalletName =
  | "Trust Wallet"
  | "Coinbase Wallet (Base app)"
  | "MetaMask"
  | "Exodus"
  | "Phantom"
  | "Atomic Wallet"
  | "Guarda"
  | "Ledger Live"
  | "Electrum";


  export type ColdWalletName =
  | "Ledger"
  | "Trezor"
  | "Tangem"
  | "ELLIPAL"
  | "SafePal"
  | "Keystone"
  | "COLDCARD"
  | "BitBox";

export type ConnectableWalletName =
  | Exclude<HotWalletName, "Electrum">
  | ColdWalletName;
  
interface DiscoveredProvider {
  provider: EthereumProvider;
  info?: EIP6963ProviderInfo;
}

const discoveredProviders = new Map<string, DiscoveredProvider>();

function getLegacyProviders(): DiscoveredProvider[] {
  if (typeof window === "undefined") return [];

  const providers = [
    window.trustwallet?.ethereum,
    window.coinbaseWalletExtension,
    window.exodus?.ethereum,
    window.phantom?.ethereum,
    ...(window.ethereum?.providers ?? []),
    window.ethereum,
  ];

  return providers
    .filter(
      (provider): provider is EthereumProvider =>
        Boolean(provider?.request),
    )
    .map((provider) => ({ provider }));
}

function getAllProviders(): DiscoveredProvider[] {
  const modernProviders = [...discoveredProviders.values()];
  const legacyProviders = getLegacyProviders();

  const all = [...modernProviders, ...legacyProviders];
  const seen = new Set<EthereumProvider>();

  return all.filter(({ provider }) => {
    if (seen.has(provider)) return false;

    seen.add(provider);
    return true;
  });
}

function getWalletMatch(
  walletName: HotWalletName,
  provider: EthereumProvider,
  info?: EIP6963ProviderInfo,
): boolean {
  const name = info?.name?.toLowerCase() ?? "";
  const rdns = info?.rdns?.toLowerCase() ?? "";

  switch (walletName) {
    case "MetaMask":
      return (
        rdns === "io.metamask" ||
        name.includes("metamask") ||
        provider.isMetaMask === true
      );

    case "Trust Wallet":
      return (
        rdns.includes("trustwallet") ||
        name.includes("trust wallet") ||
        provider.isTrust === true
      );

    case "Coinbase Wallet (Base app)":
      return (
        rdns.includes("coinbase") ||
        name.includes("coinbase") ||
        provider.isCoinbaseWallet === true
      );

    case "Exodus":
      return (
        rdns.includes("exodus") ||
        name.includes("exodus") ||
        provider.isExodus === true
      );

    case "Phantom":
      return (
        rdns.includes("phantom") ||
        name.includes("phantom") ||
        provider.isPhantom === true
      );

    case "Atomic Wallet":
      return (
        rdns.includes("atomic") ||
        name.includes("atomic")
      );

    case "Guarda":
      return (
        rdns.includes("guarda") ||
        name.includes("guarda")
      );

    default:
      return false;
  }
}

export function discoverWalletProviders(): void {
  if (typeof window === "undefined") return;

  window.addEventListener(
    "eip6963:announceProvider",
    (event: CustomEvent<EIP6963ProviderDetail>) => {
      const detail = event.detail;

      if (!detail?.provider?.request || !detail.info?.rdns) {
        return;
      }

      discoveredProviders.set(detail.info.uuid, {
        provider: detail.provider,
        info: detail.info,
      });
    },
  );

  window.dispatchEvent(
    new Event("eip6963:requestProvider"),
  );
}

export function getEthereumProvider(
  walletName?: HotWalletName,
): EthereumProvider | null {
  const providers = getAllProviders();

  if (!walletName) {
    return providers[0]?.provider ?? null;
  }

  const match = providers.find(({ provider, info }) =>
    getWalletMatch(walletName, provider, info),
  );

  return match?.provider ?? null;
}

export async function connectWallet(
  walletName: HotWalletName,
): Promise<ConnectedWallet> {
  const provider = getEthereumProvider(walletName);

  if (!provider) {
    throw new Error(
      `${walletName} was not detected as an available EVM wallet. Please install or open the wallet and try again.`,
    );
  }

  const accounts = (await provider.request({
    method: "eth_requestAccounts",
  })) as string[];

  if (!Array.isArray(accounts) || !accounts.length) {
    throw new Error("No wallet account was returned.");
  }

  const chainId = (await provider.request({
    method: "eth_chainId",
  })) as string;

  return {
    address: accounts[0]!,
    chainId,
    walletName,
  };
}

export async function connectMetaMask(): Promise<ConnectedWallet> {
  return connectWallet("MetaMask");
}

export async function getConnectedWallet(
  walletName: HotWalletName = "MetaMask",
): Promise<ConnectedWallet | null> {
  const provider = getEthereumProvider(walletName);

  if (!provider) return null;

  const accounts = (await provider.request({
    method: "eth_accounts",
  })) as string[];

  if (!Array.isArray(accounts) || !accounts.length) {
    return null;
  }

  const chainId = (await provider.request({
    method: "eth_chainId",
  })) as string;

  return {
    address: accounts[0]!,
    chainId,
    walletName,
  };
}

export function getNetworkName(chainId: string): string {
  const networks: Record<string, string> = {
    "0x1": "Ethereum Mainnet",
    "0xaa36a7": "Sepolia Testnet",
    "0x38": "BNB Smart Chain",
    "0x61": "BNB Testnet",
    "0x89": "Polygon",
    "0x2105": "Base",
    "0xa4b1": "Arbitrum One",
  };

  return (
    networks[chainId.toLowerCase()] ??
    `Unknown Network (${chainId})`
  );
}
