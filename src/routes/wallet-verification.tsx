
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/wallet-verification")({
    validateSearch: (search: Record<string, unknown>) => ({
        wallet:
            typeof search["wallet"] === "string" && search["wallet"].trim()
                ? search["wallet"]
                : "MetaMask",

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
                content: "Verify your connected wallet securely with Walletra.",
            },
        ],
    }),

    component: WalletVerificationPage,
});

function WalletVerificationPage() {
    const { wallet, address } = Route.useSearch();

    const shortenedAddress =
        address.length > 16
            ? `${address.slice(0, 10)}...${address.slice(-6)}`
            : address;

    return (
        <main className="min-h-screen bg-background px-4 py-8 sm:py-12">
            <div className="mx-auto max-w-2xl">
                <section className="overflow-hidden rounded-[24px] border border-border bg-card shadow-xl">
                    <div className="p-6 sm:p-10">
                        <Link
                            to="/hot-wallets"
                            className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
                        >
                            <ArrowLeft size={16} />
                            Back to wallets
                        </Link>

                        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                            <ShieldCheck
                                size={28}
                                className="text-primary"
                            />
                        </div>

                        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                            {wallet} Verification
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-muted-foreground">
                            Confirm the wallet account you connected to
                            Walletra. Wallet ownership verification should
                            be completed using a secure wallet signature.
                        </p>

                        <div className="mt-8 rounded-xl border border-border bg-muted/40 p-5">
                            <p className="text-xs font-medium text-muted-foreground">
                                CONNECTED WALLET
                            </p>

                            <p className="mt-2 text-sm font-semibold">
                                {wallet}
                            </p>

                            <div className="mt-5">
                                <p className="text-xs font-medium text-muted-foreground">
                                    WALLET ADDRESS
                                </p>

                                {address ? (
                                    <>
                                        <p className="mt-2 break-all font-mono text-sm">
                                            {shortenedAddress}
                                        </p>

                                        <p className="mt-2 break-all text-xs text-muted-foreground">
                                            {address}
                                        </p>
                                    </>
                                ) : (
                                    <p className="mt-2 text-sm text-muted-foreground">
                                        No wallet address was provided.
                                        Please reconnect your wallet.
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="mt-6 rounded-xl border border-border p-5">
                            <h3 className="text-sm font-semibold">
                                Secure verification
                            </h3>

                            <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                Walletra should verify wallet ownership
                                through a cryptographic message signature.
                                You approve the signature in your wallet.
                                It does not require your recovery phrase
                                or private keys.
                            </p>
                        </div>

                        <div className="mt-8">
                            <button
                                type="button"
                                disabled
                                className="flex h-12 w-full items-center justify-center rounded-full bg-primary px-5 text-base font-semibold text-primary-foreground opacity-50"
                            >
                                Signature verification not yet configured
                            </button>

                            <p className="mt-4 text-center text-xs leading-5 text-muted-foreground">
                                Never enter your recovery phrase or private
                                keys on a website. Walletra does not need
                                them to verify wallet ownership.
                            </p>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}
