import {
  WalletAtomic,
  WalletBitbox,
  WalletCoinbase,
  WalletExodus,
  WalletLedger,
  WalletMetamask,
  WalletPhantom,
  WalletTrezor,
  WalletTrust,
} from "@web3icons/react";
import { ArrowDownToLine, CircleDollarSign, Cpu, Layers3, Shield, Sparkles, Wallet } from "lucide-react";

import type { Wallet as WalletRecord } from "@/lib/walletra-data";

const walletIcons = {
  trust: WalletTrust,
  coinbase: WalletCoinbase,
  metamask: WalletMetamask,
  exodus: WalletExodus,
  phantom: WalletPhantom,
  atomic: WalletAtomic,
  ledger: WalletLedger,
  trezor: WalletTrezor,
  bitbox: WalletBitbox,
} as const;

const fallbackMarks = {
  guarda: Shield,
  tangem: Cpu,
  ellipal: Shield,
  keystone: Shield,
  safepal: Wallet,
  coldcard: Cpu,
  electrum: CircleDollarSign,
  bybit: Layers3,
} as const;

export function WalletMark({
  wallet,
  className = "",
  size = 24,
}: {
  wallet: WalletRecord;
  className?: string;
  size?: number;
}) {
  const OfficialIcon = walletIcons[wallet.icon as keyof typeof walletIcons];
  const FallbackIcon = fallbackMarks[wallet.icon as keyof typeof fallbackMarks];

  return (
    <span className={`wallet-mark ${className}`} aria-hidden="true">
      {OfficialIcon ? (
        <OfficialIcon size={size} variant="branded" />
      ) : FallbackIcon ? (
        <FallbackIcon size={size} strokeWidth={1.8} />
      ) : (
        <Sparkles size={size} />
      )}
    </span>
  );
}

const previewWallets: WalletRecord[] = [
  { name: "Trust Wallet", description: "", icon: "trust" },
  { name: "MetaMask", description: "", icon: "metamask" },
  { name: "Coinbase Wallet", description: "", icon: "coinbase" },
  { name: "Exodus", description: "", icon: "exodus" },
  { name: "Phantom", description: "", icon: "phantom" },
  { name: "Bybit", description: "", icon: "bybit" },
];

export function WalletLogoStrip() {
  return (
    <div className="wallet-logo-strip" aria-label="Featured wallet providers">
      {previewWallets.map((wallet) => (
        <span className="wallet-logo-item" key={wallet.name} title={wallet.name}>
          <WalletMark wallet={wallet} />
        </span>
      ))}
    </div>
  );
}

export function WalletHeroArt() {
  return (
    <div className="wallet-art-frame" aria-hidden="true">
      <span className="wallet-art-orbit wallet-art-orbit-back" />
      <span className="wallet-art-orbit wallet-art-orbit-front" />
      <span className="wallet-art-shadow" />
      <span className="wallet-art-device"><span className="wallet-art-clasp" /></span>
      <span className="wallet-art-coin wallet-art-coin-left"><Wallet size={27} strokeWidth={1.7} /></span>
      <span className="wallet-art-coin wallet-art-coin-top"><Layers3 size={25} strokeWidth={1.7} /></span>
      <span className="wallet-art-coin wallet-art-coin-right"><CircleDollarSign size={28} strokeWidth={1.7} /></span>
      <span className="wallet-art-secure"><Shield size={18} strokeWidth={2.1} /></span>
      <span className="wallet-art-label"><ArrowDownToLine size={13} /> Securely connected</span>
    </div>
  );
}

export function WalletTypeArt({ type }: { type: "hot" | "cold" }) {
  return (
    <span className={`type-art type-art-${type}`} aria-hidden="true">
      <span className="type-art-orbit" />
      <span className="type-art-device">
        {type === "hot" ? <Wallet size={43} strokeWidth={1.45} /> : <Cpu size={43} strokeWidth={1.45} />}
      </span>
      <span className="type-art-accent">{type === "hot" ? <Sparkles size={18} /> : <Shield size={18} />}</span>
    </span>
  );
}