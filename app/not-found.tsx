import Link from "next/link";

export default function NotFound() {
  return (
    <main className="narrow" style={{ padding: "var(--space-9) var(--space-4)", textAlign: "center" }}>
      <h1 className="sg-display-m">This page isn&apos;t here</h1>
      <p className="sg-body sg-soft" style={{ margin: "var(--space-3) 0 var(--space-5)" }}>Website checks are deleted after 30 days, and search results only live in the tab where you searched.</p>
      <Link className="sg-btn sg-btn--primary" href="/">Go to Signnlo</Link>
    </main>
  );
}
