
import { useMemo, useState } from "react";
import { ArrowRight, Search, SearchX } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { Input } from "@/components/ui/input";
import { WalletMark } from "@/components/wallet-mark";
import type { Wallet } from "@/lib/walletra-data";

import type {
  HotWalletName,
  ColdWalletName,
} from "@/lib/wallet";

/* -------------------------------------------------------
   SUPPORTED HOT WALLETS

   Electrum has its own connection page, so it is
   intentionally excluded from this list.
------------------------------------------------------- */

type ConnectableHotWalletName = Exclude<
  HotWalletName,
  "Electrum"
>;

// const SUPPORTED_HOT_WALLETS = [
//   "Trust Wallet",
//   "Coinbase Wallet (Base app)",
//   "MetaMask",
//   "Exodus",
//   "Phantom",
//   "Atomic Wallet",
//   "Guarda",
//   "Ledger Live",
// ] as const satisfies readonly ConnectableHotWalletName[];

const SUPPORTED_HOT_WALLETS = [
  "Trust Wallet",
  "Coinbase Wallet (Base app)",
  "MetaMask",
  "Phantom",
  "Atomic Wallet",
  "Guarda",
] as const satisfies readonly ConnectableHotWalletName[];

/* -------------------------------------------------------
   SUPPORTED COLD WALLETS
------------------------------------------------------- */

const SUPPORTED_COLD_WALLETS = [
  "Ledger",
  "Trezor",
  "Tangem",
  "ELLIPAL",
  "SafePal",
  "Keystone",
  "COLDCARD",
  "BitBox",
] as const satisfies readonly ColdWalletName[];

/* -------------------------------------------------------
   WALLET TYPE GUARDS
------------------------------------------------------- */

function isHotWalletName(
  name: string,
): name is ConnectableHotWalletName {
  return SUPPORTED_HOT_WALLETS.some(
    (wallet) => wallet === name,
  );
}

function isColdWalletName(
  name: string,
): name is ColdWalletName {
  return SUPPORTED_COLD_WALLETS.some(
    (wallet) => wallet === name,
  );
}

/* -------------------------------------------------------
   WALLET DIRECTORY
------------------------------------------------------- */

export function WalletDirectory({
  title,
  description,
  placeholder,
  wallets,
}: {
  title: string;
  description: string;
  placeholder: string;
  wallets: Wallet[];
}) {
  const [search, setSearch] = useState("");

  const filteredWallets = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    if (!query) return wallets;

    return wallets.filter((wallet) =>
      [
        wallet.name,
        wallet.description,
        wallet.category,
      ].some((value) =>
        value?.toLocaleLowerCase().includes(query),
      ),
    );
  }, [search, wallets]);

  return (
    <main className="directory-main">
      <div className="page-container">
        <header className="page-intro">
          <span className="section-eyebrow">
            SUPPORTED WALLET DIRECTORY
          </span>

          <h1>{title}</h1>

          <p>{description}</p>
        </header>

        <div className="directory-toolbar">
          <div className="search-wrap">
            <Search
              className="search-icon"
              size={18}
              aria-hidden="true"
            />

            <Input
              className="directory-search"
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder={placeholder}
              aria-label={placeholder}
            />
          </div>

          <p
            className="result-count"
            aria-live="polite"
          >
            {filteredWallets.length}{" "}
            {filteredWallets.length === 1
              ? "wallet"
              : "wallets"}
          </p>
        </div>

        {filteredWallets.length > 0 ? (
          <div className="wallet-grid">
            {filteredWallets.map((wallet) => {
              const walletCard = (
                <>
                  <WalletMark wallet={wallet} />

                  <div className="wallet-card-content">
                    <h2>{wallet.name}</h2>

                    <p>{wallet.description}</p>

                    {wallet.category && (
                      <span className="wallet-category">
                        {wallet.category}
                      </span>
                    )}
                  </div>

                  <ArrowRight
                    className="wallet-card-arrow"
                    size={17}
                    aria-hidden="true"
                  />
                </>
              );

              /* ELECTRUM HAS ITS OWN CONNECTION PAGE */

              if (wallet.name === "Electrum") {
                return (
                  <Link
                    to="/electrum-connect"
                    className="wallet-card"
                    key={wallet.name}
                  >
                    {walletCard}
                  </Link>
                );
              }

              /* COLD WALLETS */

              if (isColdWalletName(wallet.name)) {
                return (
                  <Link
                    to="/wallet-connect"
                    search={{
                      wallet: wallet.name,
                    }}
                    className="wallet-card"
                    key={wallet.name}
                  >
                    {walletCard}
                  </Link>
                );
              }

              /* HOT WALLETS */

              if (isHotWalletName(wallet.name)) {
                return (
                  <Link
                    to="/wallet-connect"
                    search={{
                      wallet: wallet.name,
                    }}
                    className="wallet-card"
                    key={wallet.name}
                  >
                    {walletCard}
                  </Link>
                );
              }

              /* UNSUPPORTED WALLETS */

              return (
                <div
                  className="wallet-card"
                  key={wallet.name}
                >
                  {walletCard}
                </div>
              );
            })}
          </div>
        ) : (
          <div
            className="empty-state"
            role="status"
          >
            <div>
              <SearchX
                size={28}
                aria-hidden="true"
              />

              <h2>No wallets found</h2>

              <p>
                Try another wallet name or search term.
              </p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
