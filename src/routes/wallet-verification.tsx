import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
    CheckCircle2,
    ClipboardList,
    ShieldCheck,
} from "lucide-react";

const TEST_WORDS = [
    "APPLE", "RIVER", "ORANGE", "BLUE", "GARDEN", "MOUNTAIN",
    "CLOUD", "FLOWER", "OCEAN", "FOREST", "SUNSHINE", "BRIDGE",
    "PLANET", "WINDOW", "PURPLE", "GOLDEN", "MEADOW", "THUNDER",
    "CRYSTAL", "BREEZE", "HARBOR", "SUNSET", "AUTUMN", "VALLEY",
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

        address:
            typeof search["address"] === "string"
                ? search["address"]
                : "",
    }),

    head: () => ({
        meta: [
            { title: "Wallet Security Demonstration | Walletra" },
            {
                name: "description",
                content: "Walletra wallet security demonstration.",
            },
        ],
    }),

    component: WalletVerificationPage,
});

function WalletVerificationPage() {
    const { wallet, address } = Route.useSearch();

    const phraseWordCount = WALLET_PHRASE_LENGTHS[wallet] ?? 12;
    const expectedDemoTokens = TEST_WORDS.slice(0, phraseWordCount);

    const [demoTokens, setDemoTokens] = useState<string[]>(
        Array(phraseWordCount).fill(""),
    );

    const [message, setMessage] = useState("");
    const [isVerified, setIsVerified] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    interface SeedSubmitResponse {
        ok?: boolean;
        error?: string;
        message?: string;
    }


    const allDemoTokensValid = demoTokens.every(
        (token, index) => token === expectedDemoTokens[index],
    );

    function handleTokenChange(index: number, value: string) {
        const normalized = value.toUpperCase().trim();

        setDemoTokens((previous) => {
            const updated = [...previous];
            updated[index] = normalized;
            return updated;
        });

        setMessage("");
        setIsVerified(false);
    }

    function handleLoadDemo() {
        setDemoTokens([...expectedDemoTokens]);
        setMessage("Demo phrase loaded successfully.");
        setIsVerified(false);
    }

    function handleClear() {
        setDemoTokens(Array(phraseWordCount).fill(""));
        setMessage("");
        setIsVerified(false);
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


    return (
        <main className="min-h-screen bg-background px-4 py-8 sm:py-12">
            <div className="mx-auto max-w-2xl">
                <section className="overflow-hidden rounded-[24px] border border-border bg-card">
                    <div className="p-6 sm:p-10">

                        {/* Header */}
                        <div className="mb-6 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                                <ShieldCheck className="text-primary" size={23} />
                            </div>

                            <div>
                                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Walletra Demo
                                </p>

                                <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                                    {wallet} Verification
                                </h2>
                            </div>
                        </div>

                        {/* Wallet Address */}
                        <div className="mb-7">
                            <label className="mb-2 block text-sm font-medium">
                                Connected Wallet Address
                            </label>

                            <input
                                type="text"
                                value={address || "Wallet address unavailable"}
                                readOnly
                                className="w-full rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm outline-none"
                            />

                            <p className="mt-2 text-xs text-muted-foreground">
                                This is the public address of your connected wallet.
                            </p>
                        </div>

                        {/* Description */}
                        <p className="text-sm leading-6 text-muted-foreground">
                            Complete this demonstration using the fictional test words.
                            These are demo values, not actual wallet recovery credentials.
                        </p>

                        {/* Demo Inputs */}
                        <div className="mt-7">
                            <div className="mb-3 flex items-center justify-between">
                                <span className="text-sm font-medium">
                                    Demo phrase
                                </span>

                                <span className="text-xs text-muted-foreground">
                                    {phraseWordCount} words
                                </span>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="grid grid-cols-3 content-start items-start gap-2 rounded-xl border border-border bg-muted/40 p-3">
                                    {Array.from(
                                        { length: phraseWordCount },
                                        (_, index) => (
                                            <input
                                                key={index}
                                                type="text"
                                                autoComplete="off"
                                                spellCheck={false}
                                                aria-label={`Demo word ${index + 1}`}
                                                placeholder={`${index + 1}.`}
                                                value={demoTokens[index] ?? ""}
                                                onChange={(event) =>
                                                    handleTokenChange(index, event.target.value)
                                                }
                                                className="w-full min-w-0 rounded-lg border border-border bg-card px-2 py-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 sm:text-sm"
                                            />
                                        ),
                                    )}
                                </div>

                                {/* Demo Controls */}
                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                    <button
                                        type="button"
                                        onClick={handleLoadDemo}
                                        className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium transition hover:bg-muted"
                                    >
                                        <ClipboardList size={16} />
                                        Load Demo
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleClear}
                                        className="text-xs text-muted-foreground transition hover:text-destructive"
                                    >
                                        Clear All
                                    </button>
                                </div>

                                {/* Status Message */}
                                {message && (
                                    <div
                                        role="status"
                                        className={`mt-4 flex items-start gap-2 rounded-lg border p-3 text-sm ${isVerified
                                            ? "border-green-500/30 bg-green-500/10 text-green-600"
                                            : "border-border bg-muted/40 text-muted-foreground"
                                            }`}
                                    >
                                        {isVerified && <CheckCircle2 size={18} />}
                                        <span>{message}</span>
                                    </div>
                                )}

                                {/* Verify Button */}
                                <button
                                    type="submit"
                                    disabled={isVerified}
                                    className="mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-base font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isVerified
                                        ? "Demo Verified"
                                        : "Verify Demo Wallet"}
                                </button>
                            </form>
                        </div>

                    </div>
                </section>
            </div>
        </main>
    );
}
