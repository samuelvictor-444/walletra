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



/*
  In wallet-mark.tsx, replace the existing WalletHeroArt function with this one.
  The lucide imports it needs (Wallet, Layers3, CircleDollarSign, Shield,
  ArrowDownToLine) are already at the top of that file.
*/

export function WalletHeroArt() {
  const coin =
    "absolute flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card text-primary shadow-md sm:h-14 sm:w-14";

  return (
    <div
      className="relative mx-auto h-[250px] w-full max-w-[420px] sm:h-[300px]"
      aria-hidden="true"
    >
      {/* Orbit rings */}
      <span className="absolute left-1/2 top-1/2 h-[62%] w-[94%] -translate-x-1/2 -translate-y-1/2 -rotate-12 rounded-[50%] border border-primary/25" />
      <span className="absolute left-1/2 top-1/2 h-[44%] w-[72%] -translate-x-1/2 -translate-y-1/2 rotate-12 rounded-[50%] border border-primary/15" />

      {/* Ground shadow */}
      <span className="absolute bottom-[16%] left-1/2 h-4 w-40 -translate-x-1/2 rounded-[50%] bg-primary/25 blur-md" />

      {/* Wallet device */}
      <span className="absolute left-1/2 top-1/2 flex h-28 w-44 -translate-x-1/2 -translate-y-[55%] items-center justify-between rounded-3xl bg-gradient-to-br from-primary to-primary/70 px-4 shadow-xl sm:h-32 sm:w-52">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white">
          <Shield size={18} strokeWidth={2.1} />
        </span>

        <span className="flex h-10 w-8 items-center justify-center rounded-xl bg-white/90">
          <span className="h-2.5 w-2.5 rounded-full bg-primary" />
        </span>
      </span>

      {/* Floating coins */}
      <span className={`${coin} left-[4%] top-[46%]`}>
        <Wallet size={24} strokeWidth={1.7} />
      </span>

      <span className={`${coin} left-1/2 top-[2%] -translate-x-1/2`}>
        <Layers3 size={22} strokeWidth={1.7} />
      </span>

      <span className={`${coin} right-[4%] top-[44%]`}>
        <CircleDollarSign size={25} strokeWidth={1.7} />
      </span>

      {/* Status pill */}
      <span className="absolute bottom-0 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm">
        <ArrowDownToLine size={13} />
        Securely connected
      </span>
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