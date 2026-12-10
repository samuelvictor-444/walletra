import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, LockKeyhole, ShieldCheck, Sparkles, Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { WalletraHeader } from "@/components/walletra-header";
import { WalletraBrand } from "@/components/walletra-brand";
import { WalletHeroArt, WalletLogoStrip } from "@/components/wallet-mark";
import walletHero from "@/assets/walletra-wallet-hero.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Walletra | Your Wallet. Your Web3." },
      { name: "description", content: "Explore supported crypto wallets in one simple, user-first Web3 directory." },
      { property: "og:title", content: "Walletra | Your Wallet. Your Web3." },
      { property: "og:description", content: "One gateway to explore multiple wallet possibilities." },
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
        <section className="hero-section">
          <div className="hero-copy">
            <span className="hero-badge eyebrow">YOUR WEB3 CONNECTION HUB</span>
            <h1 className="hero-title">Your Wallet.<br />Your Web3.</h1>
            <p className="hero-subtitle">One Gateway. Multiple Possibilities.</p>
            <p className="hero-description">
              Discover a simpler way to explore your favourite cryptocurrency wallets. Walletra brings supported wallet providers together in one convenient directory.
            </p>
            <div className="hero-actions">
              <Button asChild className="button-primary">
                <Link to="/connect">Connect your wallet <ArrowRight aria-hidden="true" /></Link>
              </Button>
              <Button asChild variant="outline" className="button-outline">
                <a href="#wallets">Explore wallets</a>
              </Button>
            </div>
          </div>
          <div className="hero-art-wrap">
            <img className="hero-art" src={walletHero} alt="A purple digital wallet with a delicate orbiting connection line" />
            <div className="hero-note"><LockKeyhole size={15} aria-hidden="true" /> Your keys stay yours</div>
          </div>
        </section>

        <section className="content-section" id="about">
          <div className="content-section-inner">
            <header className="section-heading">
              <span className="section-eyebrow">A SIMPLER WAY TO EXPLORE</span>
              <h2>Web3, on your terms.</h2>
              <p>Find the wallet that fits your routine, with a clear directory and a straightforward experience.</p>
            </header>
            <div className="feature-grid">
              <article className="feature-item">
                <span className="feature-icon"><ShieldCheck size={22} aria-hidden="true" /></span>
                <h3>Secure &amp; Trusted</h3>
                <p>Explore wallets with user-authorized connections in mind.</p>
              </article>
              <article className="feature-item">
                <span className="feature-icon"><Wallet size={22} aria-hidden="true" /></span>
                <h3>Multi-Wallet Support</h3>
                <p>Compare a range of familiar wallet providers in one place.</p>
              </article>
              <article className="feature-item">
                <span className="feature-icon"><Sparkles size={22} aria-hidden="true" /></span>
                <h3>Simple Experience</h3>
                <p>A straightforward way to discover and browse wallet options.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="content-section wallet-preview-section" id="wallets">
          <div className="content-section-inner">
            <header className="section-heading">
              <span className="section-eyebrow">WALLETS THAT WORK FOR YOU</span>
              <h2>Meet your Web3 essentials.</h2>
              <p>Browse the providers people use to explore the decentralized web.</p>
            </header>
            <WalletLogoStrip />
            <div className="center-action">
              <Button asChild variant="outline" className="button-outline">
                <Link to="/connect">View all wallets <ArrowRight aria-hidden="true" /></Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="content-section" aria-labelledby="how-it-works-title">
          <div className="content-section-inner">
            <header className="section-heading">
              <span className="section-eyebrow">THREE SIMPLE STEPS</span>
              <h2 id="how-it-works-title">A little more clarity. A lot more choice.</h2>
            </header>
            <div className="steps-grid">
              <article className="step-item"><span className="step-number">01</span><h3>Choose Your Wallet</h3><p>Find a wallet that feels right for you.</p></article>
              <article className="step-item"><span className="step-number">02</span><h3>Connect Securely</h3><p>Any authorization happens through your wallet provider.</p></article>
              <article className="step-item"><span className="step-number">03</span><h3>Stay in Control</h3><p>Review and manage wallet permissions with your provider.</p></article>
            </div>
          </div>
        </section>

        <section className="content-section testimonial-section" id="faq">
          <div className="content-section-inner">
            <header className="section-heading">
              <span className="section-eyebrow">COMMUNITY NOTES</span>
              <h2>Made for people exploring Web3.</h2>
              <p>We’ll share community feedback here as it becomes available.</p>
            </header>
            <div className="testimonial-grid">
              {[1, 2, 3].map((item) => (
                <article className="testimonial-placeholder" key={item}>
                  <p>Community feedback will appear here once shared and approved.</p>
                  <span>Feedback placeholder</span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="content-section security-band" id="security">
          <div className="content-section-inner">
            <div className="security-copy">
              <span className="section-eyebrow">BUILT AROUND YOUR CHOICES</span>
              <h2>Your Security Comes First.</h2>
              <p>Your wallet belongs to you. Walletra is designed around user-authorized connections. We never request recovery phrases or private keys.</p>
            </div>
            <span className="security-icon"><ShieldCheck size={30} aria-hidden="true" /></span>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="site-footer-inner">
          <WalletraBrand />
          <nav className="footer-links" aria-label="Footer navigation">
            <a href="#about">About</a>
            <a href="#wallets">Supported Wallets</a>
            <a href="#security">Security</a>
            <a href="#faq">FAQ</a>
            <a href="#about">Contact</a>
            <a href="#security">Privacy Policy</a>
            <a href="#security">Terms of Service</a>
          </nav>
        </div>
        <p className="footer-meta">Wallet options are for discovery only. Walletra does not collect recovery phrases or private keys.</p>
      </footer>
      <WalletHeroArt />
    </>
  );
}