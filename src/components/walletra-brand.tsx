import { Link } from "@tanstack/react-router";

export function WalletraBrand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" aria-label="Walletra home" className="brand-lockup">
      <svg aria-hidden="true" viewBox="0 0 40 36" className="brand-symbol">
        <path d="M3.2 5.5c-.9-1.6.2-3.6 2-3.6h4.1c1 0 1.9.5 2.4 1.4l8.5 14.5 3.2-5.6 5.5 9.2-7.1 12.2c-.9 1.5-3.1 1.5-4 0L3.2 5.5Z" />
        <path d="M19 7.8 21 4c.7-1.3 2.1-2.1 3.6-2.1h9c2 0 3.2 2.1 2.2 3.8L23.4 25.9l-5.5-9.2 4.9-8.4-3.8-.5Z" />
      </svg>
      {!compact && <span className="brand-word">WALLETRA</span>}
    </Link>
  );
}