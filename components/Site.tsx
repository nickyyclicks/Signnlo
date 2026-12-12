import Link from "next/link";
import { Logo } from "./Logo";

export function SiteHeader() {
  return (
    <header className="site-wrap">
      <div className="sg-topbar" style={{ padding: "var(--space-4) 0" }}>
        <Link href="/" aria-label="Signnlo home"><Logo className="sg-topbar__logo" /></Link>
        <nav className="sg-topbar__links" aria-label="Website">
          <Link href="/#how">How it works</Link>
          <Link href="/#signals">What it checks</Link>
          <Link href="/#pricing">Pricing</Link>
          <Link href="/check">Free website check</Link>
        </nav>
        <div className="sg-topbar__actions">
          <Link className="sg-btn sg-btn--ghost sg-btn--small" href="/signin">Sign in</Link>
          <Link className="sg-btn sg-btn--primary sg-btn--small" href="/signup">Get started</Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-wrap">
      <div className="site-foot">
        <Logo className="sg-topbar__logo" />
        <nav aria-label="Legal">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/check">Free website check</Link>
          <a href="mailto:hello@signnlo.com">Contact</a>
        </nav>
        <p className="sg-body-s sg-muted">Made in the Netherlands for US agencies.</p>
      </div>
    </footer>
  );
}
