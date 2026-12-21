
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Menu, X, House } from "lucide-react";

import { Button } from "@/components/ui/button";
import { WalletraBrand } from "@/components/walletra-brand";

const navLinks = [
  { label: "Home", href: "#home" },
  { label: "Wallets", href: "#wallets" },
  { label: "About", href: "#about" },
  { label: "Security", href: "#security" },
];

export function WalletraHeader({
  backTo,
}: {
  backTo?: "/" | "/connect" | "/hot-wallets" | "/cold-wallets";
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <div className="header-brand-group">
          {backTo && (
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="back-button"
              aria-label="Go back"
            >
              <Link to={backTo}>
                <ArrowLeft aria-hidden="true" />
              </Link>
            </Button>
          )}

          <WalletraBrand />
        </div>

        {backTo ? (
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="header-home"
            aria-label="Home"
          >
            <Link to="/">
              <House size={20} strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <>
            <nav className="desktop-nav" aria-label="Main navigation">
              {navLinks.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  className="nav-link"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="header-actions">
              <Button asChild size="sm" className="header-cta">
                <Link to="/connect">
                  Connect wallet <ArrowRight aria-hidden="true" />
                </Link>
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="mobile-menu-toggle"
                aria-label={
                  menuOpen ? "Close navigation" : "Open navigation"
                }
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
              >
                {menuOpen ? (
                  <X aria-hidden="true" />
                ) : (
                  <Menu aria-hidden="true" />
                )}
              </Button>
            </div>
          </>
        )}
      </div>

      {menuOpen && (
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {navLinks.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="mobile-nav-link"
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
              <ArrowRight aria-hidden="true" />
            </a>
          ))}

          <Button
            asChild
            className="mobile-nav-cta"
            onClick={() => setMenuOpen(false)}
          >
            <Link to="/connect">
              Connect wallet <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </nav>
      )}
    </header>
  );
}
