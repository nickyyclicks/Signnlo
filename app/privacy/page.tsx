import { SiteHeader, SiteFooter } from "@/components/Site";

export const metadata = { title: "Privacy" };

// Draft for the owner's lawyer to check before launch. Plain language, matches how Signnlo is built.
export default function Privacy() {
  return (
    <div className="site">
      <SiteHeader />
      <main className="site-wrap prose" style={{ paddingBottom: "var(--space-9)" }}>
        <h1 className="sg-display-l">Privacy policy</h1>
        <p className="notice">Draft. Have a lawyer review this page before launch.</p>
        <h2>Who we are</h2>
        <p>Signnlo is run from the Netherlands and sold to businesses in the United States. Because we are based in the EU, the GDPR applies to the account data of our customers.</p>
        <h2>What we keep</h2>
        <p>Your account (name, email, plan, billing state and ZIP), your agency&apos;s Playbook, saved scouts (the wording of a search), leads you chose to save with your notes, website checks you made (deleted after 30 days), your do-not-contact list and a daily count of your searches. Nothing else.</p>
        <h2>What we don&apos;t keep</h2>
        <p>Search results are never stored on our servers. They live only in your browser tab and are gone when you close it. We keep no database of companies. A business is stored only when you save it as a lead, and anyone can ask to be removed and added to the do-not-contact list.</p>
        <h2>Google Gemini</h2>
        <p>To rank businesses and draft messages, Signnlo sends public business facts and your agency&apos;s public profile to Google Gemini&apos;s free tier. Google may use what is sent to improve its products, and people at Google may read it. We never send your notes, your emails or anything private.</p>
        <h2>Public data we use</h2>
        <p>OpenStreetMap (© OpenStreetMap contributors), the Colorado Secretary of State&apos;s open business register, businesses&apos; own websites (homepage and careers page, following robots.txt), Google PageSpeed Insights and the Internet Archive&apos;s Wayback Machine. We show only contact details a company publishes on its own website. We never read LinkedIn, Indeed or Google Maps.</p>
        <h2>Payments</h2>
        <p>Card payments are handled by Mollie. We never see or store your card number.</p>
        <h2>Your rights</h2>
        <p>You can see, correct, export or delete your data at any time. Closing your account deletes it. Email hello@signnlo.com.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
