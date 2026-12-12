import Link from "next/link";
import { Logo } from "./Logo";

export function AuthShell({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="auth">
      <div className="auth__art">
        <Link href="/" aria-label="Signnlo home" style={{ alignSelf: "start", justifySelf: "start", marginLeft: "var(--space-5)" }}><Logo className="sg-topbar__logo" /></Link>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="auth__sky"><img src="/brand/hero-sky.svg" alt="" /></div>
      </div>
      <main className="auth__form">
        <h1 className="sg-display-m">{title}</h1>
        <p className="sg-body sg-soft">{text}</p>
        {children}
      </main>
    </div>
  );
}
