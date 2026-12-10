export type Wallet = {
  name: string;
  description: string;
  category?: string;
  icon: string;
};

export const hotWallets: Wallet[] = [
  { name: "Trust Wallet", description: "Secure and simple crypto wallet.", icon: "trust" },
  {
    name: "Coinbase Wallet (Base app)",
    description: "Explore your digital assets.",
    icon: "coinbase",
  },
  { name: "MetaMask", description: "Your gateway to Web3.", icon: "metamask" },
  { name: "Exodus", description: "Manage your crypto assets.", icon: "exodus" },
  { name: "Phantom", description: "Explore the Solana ecosystem and more.", icon: "phantom" },
  { name: "Atomic Wallet", description: "Manage multiple digital assets.", icon: "atomic" },
  { name: "Guarda", description: "Your multi-currency crypto wallet.", icon: "guarda" },
  {
    name: "Ledger Live",
    description: "Manage your Ledger hardware wallet.",
    category: "Hardware wallet companion app",
    icon: "ledger",
  },
  { name: "Electrum", description: "Lightweight Bitcoin wallet.", icon: "electrum" },
];

export const coldWallets: Wallet[] = [
  { name: "Ledger", description: "Hardware wallet security for your crypto.", icon: "ledger" },
  { name: "Trezor", description: "Secure hardware wallet storage.", icon: "trezor" },
  { name: "Tangem", description: "Simple hardware wallet security.", icon: "tangem" },
  { name: "ELLIPAL", description: "Air-gapped cryptocurrency security.", icon: "ellipal" },
  { name: "SafePal", description: "Manage and protect digital assets.", icon: "safepal" },
  { name: "Keystone", description: "Air-gapped hardware wallet.", icon: "keystone" },
  { name: "COLDCARD", description: "Bitcoin hardware security.", icon: "coldcard" },
  { name: "BitBox", description: "Swiss-made hardware wallet security.", icon: "bitbox" },
];

export const featuredWalletNames = ["Trust Wallet", "MetaMask", "Coinbase Wallet", "Exodus", "Phantom", "Bybit"];