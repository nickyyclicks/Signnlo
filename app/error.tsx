"use client";
// Shown inside the app when a page can't load, instead of the browser's blank error screen.
export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="stack-s" style={{ margin: "0 auto", padding: "var(--space-6)", maxWidth: 560 }}>
      <h1 className="sg-heading">This page couldn&apos;t load</h1>
      <p className="sg-body sg-soft">Signnlo couldn&apos;t reach your account data just now. Try again in a moment. If it keeps happening, the database setup may not be finished yet.</p>
      <div><button className="sg-btn sg-btn--primary" onClick={reset}>Try again</button></div>
    </div>
  );
}
