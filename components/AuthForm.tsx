"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

export function SignUpForm({ demo }: { demo: boolean }) {
  const router = useRouter();
  const [f, setF] = useState({ website: "", name: "", email: "", password: "", country: "US", adult: false });
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const r = await api<{ next: string | null; confirm?: boolean }>("/api/auth/signup", { body: f });
      if (r.next) {
        if (f.website) await api("/api/playbook/read", { body: { website: f.website } }).catch(() => null);
        router.push(r.next);
      } else setSent(true);
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }

  if (sent) return <div className="stack-s"><h2 className="sg-heading">Check your email</h2><p className="sg-body sg-soft">We sent a link to {f.email}. Open it to finish signing up; Signnlo then reads your website and builds your Playbook.</p></div>;

  return (
    <form className="stack-s" onSubmit={submit}>
      <div className="sg-field"><label className="sg-field__label" htmlFor="w">Your agency&apos;s website</label><input id="w" className="sg-input" value={f.website} onChange={set("website")} placeholder="riverastudio.co" inputMode="url" /><p className="sg-field__hint">We read it to learn what you offer and who you work with.</p></div>
      {!demo && <>
        <div className="sg-field"><label className="sg-field__label" htmlFor="n">Your name</label><input id="n" className="sg-input" value={f.name} onChange={set("name")} autoComplete="name" /></div>
        <div className="sg-field"><label className="sg-field__label" htmlFor="e">Email</label><input id="e" className="sg-input" type="email" required value={f.email} onChange={set("email")} autoComplete="email" /></div>
        <div className="sg-field"><label className="sg-field__label" htmlFor="p">Password</label><input id="p" className="sg-input" type="password" required minLength={8} value={f.password} onChange={set("password")} autoComplete="new-password" /><p className="sg-field__hint">At least 8 characters.</p></div>
      </>}
      <div className="sg-field"><label className="sg-field__label" htmlFor="c">Where is your business?</label>
        <select id="c" className="sg-input" value={f.country} onChange={set("country")}><option value="US">United States</option><option value="other">Somewhere else</option></select>
        {f.country !== "US" && <p className="sg-field__hint">Signnlo is for US businesses only for now.</p>}
      </div>
      <label className="check-line"><input type="checkbox" checked={f.adult} onChange={set("adult")} required /> I&apos;m 18 or older and I agree to the <Link className="sg-link" href="/terms">terms</Link> and <Link className="sg-link" href="/privacy">privacy policy</Link>.</label>
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      <button className="sg-btn sg-btn--primary sg-btn--block" type="submit" disabled={busy || f.country !== "US"}>{busy ? "Building your profile…" : "Build my profile"}</button>
      <p className="sg-body-s sg-soft" style={{ textAlign: "center" }}>Already have an account? <Link className="sg-link" href="/signin">Sign in</Link></p>
    </form>
  );
}

export function SignInForm({ demo }: { demo: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const r = await api<{ next: string }>("/api/auth/signin", { body: { email, password } });
      // A full page load makes sure the new sign-in is used everywhere.
      window.location.assign(r.next);
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return (
    <form className="stack-s" onSubmit={submit}>
      {demo ? <p className="notice notice--info">Demo mode: no keys are set up yet, so you go straight in with sample data.</p> : <>
        <div className="sg-field"><label className="sg-field__label" htmlFor="e">Email</label><input id="e" className="sg-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        <div className="sg-field"><label className="sg-field__label" htmlFor="p">Password</label><input id="p" className="sg-input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></div>
      </>}
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      <button className="sg-btn sg-btn--primary sg-btn--block" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      <p className="sg-body-s sg-soft" style={{ textAlign: "center" }}>New to Signnlo? <Link className="sg-link" href="/signup">Get started</Link></p>
    </form>
  );
}
