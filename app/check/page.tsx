import { SiteHeader, SiteFooter } from "@/components/Site";
import { FreeCheck } from "@/components/FreeCheck";

export const metadata = { title: "Free website check" };

export default async function CheckPage({ searchParams }: { searchParams: Promise<{ url?: string }> }) {
  const { url } = await searchParams;
  return (
    <div className="site">
      <SiteHeader />
      <main className="site-wrap" style={{ paddingBottom: "var(--space-9)" }}>
        <div className="stack" style={{ maxWidth: 760, paddingTop: "var(--space-6)" }}>
          <div><h1 className="sg-display-l">Free website check</h1><p className="sg-body sg-soft" style={{ marginTop: "var(--space-3)" }}>See a site&apos;s speed on phones, its search basics and three quick fixes. No account needed.</p></div>
          <FreeCheck url={url ?? ""} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
