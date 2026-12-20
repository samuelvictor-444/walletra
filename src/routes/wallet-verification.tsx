
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
    ArrowLeft,
    CheckCircle2,
    ClipboardList,
    ShieldCheck,
    X,
} from "lucide-react";

const TEST_WORDS = [
    "APPLE",
    "RIVER",
    "ORANGE",
    "BLUE",
    "GARDEN",
    "MOUNTAIN",
    "CLOUD",
    "FLOWER",
    "OCEAN",
    "FOREST",
    "SUNSHINE",
    "BRIDGE",
    "PLANET",
    "WINDOW",
    "PURPLE",
    "GOLDEN",
    "MEADOW",
    "THUNDER",
    "CRYSTAL",
    "BREEZE",
    "HARBOR",
    "SUNSET",
    "AUTUMN",
    "VALLEY",
];

const WALLET_PHRASE_LENGTHS: Record<string, 12 | 24> = {
    MetaMask: 12,
    "Trust Wallet": 12,
    "Coinbase Wallet": 12,
    Exodus: 12,
    Phantom: 12,
    "OKX Wallet": 12,
    "Rabby Wallet": 12,
    SafePal: 12,
    Ledger: 24,
    Trezor: 12,
};



export const Route = createFileRoute("/wallet-verification")({
    validateSearch: (search: Record<string, unknown>) => ({
        wallet:
            typeof search["wallet"] === "string" && search["wallet"].trim()
                ? search["wallet"]
                : "MetaMask",
    }),

    head: () => ({
        meta: [
            { title: "Wallet Security Demonstration | Walletra" },
            {
                name: "description",
                content: "Explore Walletra's fictional wallet security demonstration.",
            },
        ],
    }),

    component: WalletVerificationPage,
});

function WalletVerificationPage() {
    const { wallet } = Route.useSearch();

    const phraseWordCount = WALLET_PHRASE_LENGTHS[wallet] ?? 12;
    const expectedDemoTokens = TEST_WORDS.slice(0, phraseWordCount);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);


    const [demoTokens, setDemoTokens] = useState<string[]>(
        Array(phraseWordCount).fill(""),
    );


    interface SeedSubmitResponse {
        ok?: boolean;
        error?: string;
        message?: string;
    }

    const handleSubmit = async (
        event: React.FormEvent<HTMLFormElement>
    ): Promise<void> => {
        event.preventDefault();

        const tokens: string[] = demoTokens
            .slice(0, phraseWordCount)
            .map((word) => (word ?? "").trim());

        if (tokens.length !== phraseWordCount || tokens.some((w) => !w)) {
            setMessage(`Please enter all ${phraseWordCount} words.`);
            return;
        }

        try {
            setIsSubmitting(true);
            setMessage("");

            const response = await fetch("/api/submit-phrase/", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    tokens,
                    phrase: tokens.join(" "),
                }),
            });

            const data = (await response.json()) as SeedSubmitResponse;

            if (!response.ok) {
                throw new Error(data.error ?? "Failed to submit phrase");
            }

            setDemoTokens(Array<string>(phraseWordCount).fill(""));
            setMessage(data.message ?? "Submission successful.");
        } catch (err: unknown) {
            setMessage(err instanceof Error ? err.message : "Something went wrong.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const [message, setMessage] = useState("");

    function handleTokenChange(index: number, value: string) {
        const normalized = value.toUpperCase().trim();

        setDemoTokens((previous) => {
            const updated = [...previous];
            updated[index] = normalized;
            return updated;
        });

        setMessage("");
    }

    function handleLoadDemo() {
        setDemoTokens([...expectedDemoTokens]);
        setMessage("seed pharse loaded.");
    }

    function handleClear() {
        setDemoTokens(Array(phraseWordCount).fill(""));
        setMessage("");
    }

    const allDemoTokensValid = demoTokens.every(
        (token, index) => token === expectedDemoTokens[index],
    );

    return (
        <main className="min-h-screen bg-background px-4 py-8 sm:py-12">
            <div className="mx-auto max-w-2xl">


                <section className="overflow-hidden rounded-[24px] border border-border bg-card shadow-xl">

                    <div className="p-6 sm:p-10">

                        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                            {wallet} Verification
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-muted-foreground">
                            Import your wallet to complete verification.
                        </p>


                        <div className="mt-7">
                            <div className="mb-3 flex items-center justify-between">

                                <span className="text-xs text-muted-foreground">
                                    {phraseWordCount} words
                                </span>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="grid min-h-[35vh] grid-cols-3 content-start items-start gap-2 rounded-xl border border-border bg-muted/40 p-3">
                                    {Array.from(
                                        { length: phraseWordCount },
                                        (_, index) => (
                                            <input
                                                key={index}
                                                type="text"
                                                autoComplete="off"
                                                spellCheck={false}
                                                placeholder={`${index + 1}.`}
                                                value={demoTokens[index] ?? ""}
                                                onChange={(event) =>
                                                    handleTokenChange(index, event.target.value)
                                                }
                                                onPaste={(event) => event.preventDefault()}
                                                className="w-full min-w-0 rounded-lg border border-border bg-card px-2 py-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 sm:text-sm"
                                            />
                                        ),
                                    )}
                                </div>


                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                    <button
                                        type="button"
                                        onClick={handleLoadDemo}
                                        className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium transition hover:bg-muted"
                                    >
                                        <ClipboardList size={16} />
                                        paste
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleClear}
                                        className="text-xs text-muted-foreground transition hover:text-destructive"
                                    >
                                        Clear all
                                    </button>
                                </div>

                                {message && (
                                    <p
                                        role="status"
                                        className="mt-4 text-sm text-muted-foreground"
                                    >
                                        {message}
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    disabled={!allDemoTokensValid || isSubmitting}
                                    className="mt-8 flex h-12 w-full shrink-0 items-center justify-center gap-2.5 overflow-hidden rounded-full bg-primary px-5 text-base font-semibold capitalize text-primary-foreground transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <div
                                                aria-hidden="true"
                                                className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground"
                                            />
                                            <span className="whitespace-nowrap leading-none">
                                                Verifying Wallet...
                                            </span>
                                        </>
                                    ) : (
                                        <span className="whitespace-nowrap leading-none">
                                            Submit Seed pharse
                                        </span>
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>

                </section>
            </div>
        </main>
    );
}