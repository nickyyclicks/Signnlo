import { SiteHeader, SiteFooter } from "@/components/Site";

export const metadata = { title: "Terms" };

// Draft for the owner's lawyer to check before launch.
export default function Terms() {
  return (
    <div className="site">
      <SiteHeader />
      <main className="site-wrap prose" style={{ paddingBottom: "var(--space-9)" }}>
        <h1 className="sg-display-l">Terms of service</h1>
        <p className="notice">Draft. Have a lawyer review this page before launch.</p>
        <h2>Who can use Signnlo</h2>
        <p>Signnlo is for businesses in the United States. You must be 18 or older and have a US billing address. We don&apos;t offer the service in the European Economic Area, Switzerland or the United Kingdom.</p>
        <h2>Plans and payment</h2>
        <p>Plans are paid monthly or yearly by card in US dollars, through Mollie. There is no free plan and no trial. You can stop your plan at any time and keep access until the end of the period you paid for. Daily limits reset at midnight Pacific time.</p>
        <h2>You send every message yourself</h2>
        <p>Signnlo drafts messages but never sends email, texts or LinkedIn messages for you. You are responsible for what you send. The CAN-SPAM Act covers business-to-business email too: include your physical postal address and a clear way to opt out, honor opt-outs promptly, and don&apos;t use misleading subject lines.</p>
        <h2>Fair use</h2>
        <p>Don&apos;t use Signnlo to harass businesses, to build a database of companies, or to get around its limits. Businesses that ask not to be contacted must go on your do-not-contact list.</p>
        <h2>Accuracy</h2>
        <p>Every reason links to the public source it came from and the time it was checked. Websites change, so check before you rely on a fact.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
