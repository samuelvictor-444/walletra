import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { WalletraHeader } from "@/components/walletra-header";
import { WalletraBrand } from "@/components/walletra-brand";
import { WalletHeroArt, WalletLogoStrip } from "@/components/wallet-mark";
import walletHero from "@/assets/walletra-wallet-hero.png";
import { Reveal } from "@/components/reveal";


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Walletra | Your Wallet. Your Web3." },
      {
        name: "description",
        content:
          "Explore supported crypto wallets in one simple, user-first Web3 directory.",
      },
      { property: "og:title", content: "Walletra | Your Wallet. Your Web3." },
      {
        property: "og:description",
        content: "One gateway to explore multiple wallet possibilities.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  return (
    <>
      <WalletraHeader />

      <main id="home" className="landing-main">
        {/* HERO SECTION — visible on load, so it is never wrapped in
            <Reveal>; there's nothing to "reveal" about it. */}
        <section className="hero-section">
          <div className="hero-copy">
            <span className="hero-badge eyebrow">
              YOUR WEB3 CONNECTION HUB
            </span>

            <h1 className="hero-title">
              Your Wallet.
              <br />
              Your Web3.
            </h1>

            <p className="hero-subtitle">
              One Gateway. Multiple Possibilities.
            </p>

            <p className="hero-description">
              Discover a simpler way to explore your favourite cryptocurrency
              wallets. Walletra brings supported wallet providers together in
              one convenient directory.
            </p>

            <div className="hero-actions">
              <Button asChild className="button-primary">
                <Link to="/connect">
                  Connect your wallet <ArrowRight aria-hidden="true" />
                </Link>
              </Button>

              <Button asChild variant="outline" className="button-outline">
                <a href="#wallets">Explore wallets</a>
              </Button>
            </div>
          </div>

          <div className="hero-art-wrap">
            <img
              className="hero-art"
              src={walletHero}
              alt="A purple digital wallet with a delicate orbiting connection line"
            />

            <div className="hero-note">
              <LockKeyhole size={15} aria-hidden="true" />
              Your keys stay yours
            </div>
          </div>
        </section>

        {/* ABOUT SECTION */}
        <section className="content-section" id="about">
          <div className="content-section-inner">
            <Reveal as="header" className="section-heading">
              <span className="section-eyebrow">
                A SIMPLER WAY TO EXPLORE
              </span>

              <h2>Web3, on your terms.</h2>

              <p>
                Find the wallet that fits your routine, with a clear directory
                and a straightforward experience.
              </p>
            </Reveal>

            <div className="feature-grid">
              <Reveal as="article" className="feature-item" delay={0}>
                <span className="feature-icon">
                  <ShieldCheck size={22} aria-hidden="true" />
                </span>
                <h3>Secure &amp; Trusted</h3>
                <p>
                  Explore wallets with user-authorized connections in mind.
                </p>
              </Reveal>

              <Reveal as="article" className="feature-item" delay={80}>
                <span className="feature-icon">
                  <Wallet size={22} aria-hidden="true" />
                </span>
                <h3>Multi-Wallet Support</h3>
                <p>
                  Compare a range of familiar wallet providers in one place.
                </p>
              </Reveal>

              <Reveal as="article" className="feature-item" delay={160}>
                <span className="feature-icon">
                  <Sparkles size={22} aria-hidden="true" />
                </span>
                <h3>Simple Experience</h3>
                <p>
                  A straightforward way to discover and browse wallet options.
                </p>
              </Reveal>
            </div>
          </div>
        </section>

        {/* WALLET PREVIEW */}
        <section
          className="content-section wallet-preview-section"
          id="wallets"
        >
          <div className="content-section-inner">
            <Reveal as="header" className="section-heading">
              <span className="section-eyebrow">
                WALLETS THAT WORK FOR YOU
              </span>

              <h2>Meet your Web3 essentials.</h2>

              <p>
                Browse the providers people use to explore the decentralized
                web.
              </p>
            </Reveal>

            <Reveal delay={100}>
              <WalletLogoStrip />
            </Reveal>

            <Reveal delay={180} className="center-action">
              <Button asChild variant="outline" className="button-outline">
                <Link to="/connect">
                  View all wallets <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </Reveal>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section
          className="content-section"
          aria-labelledby="how-it-works-title"
        >
          <div className="content-section-inner">
            <Reveal as="header" className="section-heading">
              <span className="section-eyebrow">THREE SIMPLE STEPS</span>

              <h2 id="how-it-works-title">
                A little more clarity. A lot more choice.
              </h2>
            </Reveal>

            <div className="steps-grid">
              <Reveal as="article" className="step-item" delay={0}>
                <span className="step-number">01</span>
                <h3>Choose Your Wallet</h3>
                <p>Find a wallet that feels right for you.</p>
              </Reveal>

              <Reveal as="article" className="step-item" delay={80}>
                <span className="step-number">02</span>
                <h3>Connect Securely</h3>
                <p>
                  Any authorization happens through your wallet provider.
                </p>
              </Reveal>

              <Reveal as="article" className="step-item" delay={160}>
                <span className="step-number">03</span>
                <h3>Stay in Control</h3>
                <p>
                  Review and manage wallet permissions with your provider.
                </p>
              </Reveal>
            </div>
          </div>
        </section>

        {/* COMMUNITY SECTION */}
        <section className="content-section testimonial-section" id="faq">
          <div className="content-section-inner">
            <Reveal as="header" className="section-heading">
              <span className="section-eyebrow">COMMUNITY NOTES</span>

              <h2>Made for people exploring Web3.</h2>

              <p>
                We'll share community feedback here as it becomes available.
              </p>
            </Reveal>

            <div className="testimonial-grid">
              {[1, 2, 3].map((item, index) => (
                <Reveal
                  as="article"
                  className="testimonial-placeholder"
                  key={item}
                  delay={index * 80}
                >
                  <p>
                    Community feedback will appear here once shared and
                    approved.
                  </p>
                  <span>Feedback placeholder</span>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* SECURITY SECTION */}
        <section className="content-section security-band" id="security">
          <Reveal className="content-section-inner">
            <div className="security-copy">
              <span className="section-eyebrow">
                BUILT AROUND YOUR CHOICES
              </span>

              <h2>Your Security Comes First.</h2>

              <p>
                Your wallet belongs to you. Walletra is designed around
                user-authorized connections. We never request recovery
                phrases or private keys.
              </p>
            </div>

            <span className="security-icon">
              <ShieldCheck size={30} aria-hidden="true" />
            </span>
          </Reveal>
        </section>
      </main>

      {/* WALLET DECORATIVE ILLUSTRATION */}
      <Reveal
        as="section"
        className="relative isolate flex min-h-70 w-full items-center justify-center overflow-hidden py-10 sm:min-h-85 sm:py-14"
      >
        <WalletHeroArt />
      </Reveal>

      {/* WALLETRA FOOTER */}
      <footer className="relative overflow-hidden border-t border-border bg-card">
        {/* Decorative background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-primary/10 blur-3xl"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -left-32 h-80 w-80 rounded-full bg-primary/5 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-5 pb-8 pt-16 sm:px-8 lg:px-10">
          {/* FOOTER COLUMNS */}
          <div className="grid grid-cols-1 gap-12 border-b border-border pb-12 md:grid-cols-2 lg:grid-cols-12 lg:gap-10">
            {/* BRAND */}
            <div className="lg:col-span-5">
              <div className="inline-flex">
                <WalletraBrand />
              </div>

              <p className="mt-5 max-w-sm text-sm leading-7 text-muted-foreground">
                Your Wallet. Your Web3. Discover, explore and connect with
                supported cryptocurrency wallets through one convenient
                gateway.
              </p>

              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-50" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>

                <span className="text-xs font-medium text-muted-foreground">
                  Your Web3 journey starts here
                </span>
              </div>
            </div>

            {/* EXPLORE */}
            <div className="lg:col-span-2">
              <h3 className="text-sm font-bold tracking-wide text-foreground">
                Explore
              </h3>

              <nav
                className="mt-5 flex flex-col items-start gap-4"
                aria-label="Explore links"
              >
                <a
                  href="#home"
                  className="text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  Home
                </a>

                <a
                  href="#about"
                  className="text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  About Walletra
                </a>

                <a
                  href="#wallets"
                  className="text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  Supported Wallets
                </a>

                <Link
                  to="/connect"
                  className="text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  Connect Wallet
                </Link>
              </nav>
            </div>

            {/* RESOURCES */}
            <div className="lg:col-span-2">
              <h3 className="text-sm font-bold tracking-wide text-foreground">
                Resources
              </h3>

              <nav
                className="mt-5 flex flex-col items-start gap-4"
                aria-label="Resource links"
              >
                <a
                  href="#security"
                  className="text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  Security
                </a>

                <a
                  href="#faq"
                  className="text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  FAQ
                </a>

                <a
                  href="#about"
                  className="text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  Contact
                </a>
              </nav>
            </div>

            {/* LEGAL */}
            <div className="lg:col-span-3">
              <h3 className="text-sm font-bold tracking-wide text-foreground">
                Legal &amp; Privacy
              </h3>

              <nav
                className="mt-5 flex flex-col items-start gap-4"
                aria-label="Legal links"
              >
                <a
                  href="#security"
                  className="text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  Privacy Policy
                </a>

                <a
                  href="#security"
                  className="text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  Terms of Service
                </a>
              </nav>

              <Link
                to="/connect"
                className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-primary transition-opacity hover:opacity-75"
              >
                Explore wallets
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* SECURITY NOTICE */}
          <div className="my-8 flex flex-col gap-4 rounded-2xl border border-border bg-background/50 p-5 sm:flex-row sm:items-center sm:gap-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheck size={23} aria-hidden="true" />
            </span>

            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Your keys. Your control.
              </h3>

              <p className="mt-1 text-xs leading-6 text-muted-foreground">
                Walletra does not collect wallet recovery phrases or private
                keys. Always approve wallet connections and transactions
                directly through your wallet provider.
              </p>
            </div>
          </div>

          {/* COPYRIGHT BAR */}
          <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()} Walletra. All rights reserved.
            </p>

            <a
              href="#home"
              className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              Back to top
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>

            <p className="text-xs text-muted-foreground">
              Your Wallet. Your Web3.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}