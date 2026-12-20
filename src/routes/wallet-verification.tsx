import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  Copy,
  ShieldCheck,
  Wallet,
} from "lucide-react";

export const Route = createFileRoute("/wallet-verification")({
  validateSearch: (search: Record<string, unknown>) => ({
    wallet:
      typeof search["wallet"] === "string" &&
      search["wallet"].trim()
        ? search["wallet"]
        : "Wallet",
    address:
      typeof search["address"] === "string"
        ? search["address"]
        : "",
  }),

  head: () => ({
    meta: [
      { title: "Wallet Verification | Walletra" },
      {
        name: "description",
        content:
          "Review your connected wallet address in Walletra.",
      },
    ],
  }),

  component: WalletVerificationPage,
});

function WalletVerificationPage() {
  const { wallet, address } = Route.useSearch();
  const [copied, setCopied] = useState(false);

  async function handleCopyAddress() {
    if (!address) return;

    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  const hasAddress = address.trim().length > 0;

  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-2xl">
        <section className="overflow-hidden rounded-3xl border border-border bg-card">
          <div className="p-6 sm:p-10">
            <Link
              to="/hot-wallets"
              className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back to wallets
            </Link>

            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-muted/40">
              <ShieldCheck
                size={28}
                className="text-primary"
                aria-hidden="true"
              />
            </div>

            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Wallet Verification
            </h1>

            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Review the public address connected through your wallet.
              Walletra will never ask you to provide your recovery phrase
              or private key.
            </p>

            <div className="mt-8 rounded-2xl border border-border bg-muted/30 p-5">
              <div className="flex items-center gap-3">
                <Wallet
                  size={20}
                  className="text-muted-foreground"
                  aria-hidden="true"
                />

                <div>
                  <p className="text-xs text-muted-foreground">
                    Connected wallet
                  </p>
                  <p className="mt-1 font-semibold">{wallet}</p>
                </div>
              </div>

              <div className="mt-6 border-t border-border pt-5">
                <p className="text-xs font-medium text-muted-foreground">
                  Public wallet address
                </p>

                {hasAddress ? (
                  <>
                    <p className="mt-2 break-all rounded-lg border border-border bg-background p-3 font-mono text-sm leading-6">
                      {address}
                    </p>

                    <button
                      type="button"
                      onClick={handleCopyAddress}
                      className="mt-3 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium transition hover:bg-muted"
                    >
                      {copied ? (
                        <>
                          <Check size={16} aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy size={16} aria-hidden="true" />
                          Copy address
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
                    No wallet address was received. Return to the wallet
                    connection page and connect your wallet again.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-border p-4">
              <p className="text-sm font-semibold">
                Security reminder
              </p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Your public address can be shared to identify your wallet.
                Never share your recovery phrase, seed phrase, or private
                key with any website or person.
              </p>
            </div>

            <p className="mt-6 text-xs leading-5 text-muted-foreground">
              This page currently displays the connected wallet address.
              It does not perform cryptographic ownership verification.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
