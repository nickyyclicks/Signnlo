import Link from "next/link";
import { Send, Copy, ExternalLink, CirclePlus, Gauge, Clock, BriefcaseBusiness, TrendingUp } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/Site";
import { Strength } from "@/components/Strength";
import { SignalBadge } from "@/components/SignalBadge";
import { planList } from "@/lib/plans";
import { FreeCheckForm } from "@/components/FreeCheck";

export default function Home() {
  return (
    <div className="site">
      <SiteHeader />
      <main>
        <section className="site-wrap hero">
          <div>
            <h1 className="sg-display-xl">Find local clients who need you this week.</h1>
            <p className="hero__lead">Signnlo searches Colorado businesses live, checks their websites on the spot and tells you who needs marketing help now, why, and how to start the conversation.</p>
            <div className="row">
              <Link className="sg-btn sg-btn--primary" href="/signup">Start for $7 a month</Link>
              <Link className="sg-btn sg-btn--secondary" href="/check">Check a website free</Link>
            </div>
            <p className="hint-line" style={{ marginTop: "var(--space-4)" }}>For US agencies and freelancers. Cancel anytime.</p>
          </div>
          <div className="hero__art" aria-hidden="true">
            <div className="hero__sky"><svg viewBox="0 0 240 96"><path d="M80 100 A40 40 0 0 1 160 100" /><path d="M50 100 A70 70 0 0 1 190 100" /><path d="M20 100 A100 100 0 0 1 220 100" /><circle cx="120" cy="96" r="11" style={{ fill: "var(--ember)" }} /></svg></div>
            <article className="sg-lead hero__card">
              <div className="sg-lead__top">
                <div><p className="sg-lead__name">Larkspur Bakery</p><p className="sg-lead__place">Bakery in Denver, CO</p></div>
                <Strength score={92} hot />
              </div>
              <div className="sg-lead__badges"><SignalBadge signal={{ key: "new", label: "New business" }} /><SignalBadge signal={{ key: "slow", label: "Slow site" }} /></div>
              <p className="sg-lead__why">Registered in August. The site takes 8.6 seconds to load on a phone and no page has a title for Google.</p>
              <div className="sg-lead__foot"><span className="sg-body-s sg-muted">Example lead</span><span className="sg-btn sg-btn--primary sg-btn--small">See lead</span></div>
            </article>
          </div>
        </section>

        <section id="how" className="site-band site-band--white">
          <div className="site-wrap stack">
            <h2 className="sg-display-l" style={{ maxWidth: 640 }}>One click, about 20 real leads, every reason sourced.</h2>
            <div className="cols-3">
              {[
                ["Describe who you want", "“Independent bakeries and cafés in Denver with slow websites.” Signnlo turns it into filters you can see."],
                ["Search live", "One click checks about 20 businesses right now: public records, their website, its speed and its history."],
                ["Start helpfully", "Each lead comes with the reasons, the proof and a first message. You send it yourself, or share a website check."],
              ].map(([t, d], i) => (
                <div key={t} className="card stack-s"><span className="step-num">{i + 1}</span><h3 className="sg-heading" style={{ fontSize: 20 }}>{t}</h3><p className="sg-body-s sg-soft">{d}</p></div>
              ))}
            </div>
          </div>
        </section>

        <section id="signals" className="site-band">
          <div className="site-wrap stack">
            <div><h2 className="sg-display-l">Why a business needs you now</h2><p className="sg-body sg-soft" style={{ maxWidth: 560, marginTop: "var(--space-3)" }}>Signnlo looks for the moments when a business is most likely to say yes, and shows the proof for each one.</p></div>
            <div className="cols-3">
              {[
                ["new", "Just opened", CirclePlus, "Registered with the state in the last 90 days. New businesses need a site, a logo and a first campaign."],
                ["slow", "Slow on phones", Gauge, "Measured live with Google PageSpeed. Most visitors leave a page that takes more than 3 seconds."],
                ["stale", "Not touched in years", Clock, "The Wayback Machine shows when a site last changed. An old site is an easy conversation."],
                ["hire", "Hiring for marketing", BriefcaseBusiness, "A marketing job on their own careers page often means they need outside help too."],
                ["growth", "In the news", TrendingUp, "A new location or expansion in recent local news, from GDELT. Coming soon."],
                ["slow", "Missing the basics", Gauge, "No page titles, no online booking, a menu as a PDF. Each one is a concrete first fix."],
              ].map(([cls, t, Icon, d]) => {
                const I = Icon as typeof Gauge;
                return <div key={t as string} className="card card--tight stack-s"><span className={`sg-badge sg-badge--${cls}`} style={{ justifySelf: "start" }}><I aria-hidden="true" />{t as string}</span><p className="sg-body-s sg-soft">{d as string}</p></div>;
              })}
            </div>
            <div className="split" style={{ marginTop: "var(--space-7)" }}>
              <div className="stack-s">
                <h2 className="sg-display-l">Something helpful to send, not a pitch</h2>
                <p className="sg-body sg-soft">Every lead comes with a first message written from the real reason, in a friendly or formal tone. Or send a website check: a page with your logo and three pinned fixes for their site.</p>
                <p className="sg-body sg-soft">Signnlo never sends anything for you. You copy the message, or open it in your own email.</p>
              </div>
              <div className="card stack-s">
                <div className="sg-message__meta"><p className="sg-title" style={{ fontSize: 15 }}>First message for Larkspur Bakery</p><span className="sg-seg" aria-hidden="true"><button type="button" aria-pressed="true" tabIndex={-1}>Friendly</button><button type="button" aria-pressed="false" tabIndex={-1}>Formal</button></span></div>
                <p className="sg-message">Hi there, congrats on opening Larkspur. Your site takes about 9 seconds to load on a phone, and most people leave after 3. I put together a short check with three quick fixes. Want me to send it over?</p>
                <div className="row" aria-hidden="true">
                  <span className="sg-btn sg-btn--ember sg-btn--small"><Send aria-hidden="true" />Send check</span>
                  <span className="sg-btn sg-btn--secondary sg-btn--small"><Copy aria-hidden="true" />Copy message</span>
                  <span className="sg-btn sg-btn--secondary sg-btn--small"><ExternalLink aria-hidden="true" />Open on LinkedIn</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="site-band site-band--white">
          <div className="site-wrap narrow stack-s" style={{ textAlign: "center" }}>
            <h2 className="sg-display-l">Try it on one website, free</h2>
            <p className="sg-body sg-soft">Enter any business website and see its speed on phones, its search basics and three quick fixes. No account needed.</p>
            <FreeCheckForm />
          </div>
        </section>

        <section id="pricing" className="site-band">
          <div className="site-wrap stack">
            <div><h2 className="sg-display-l">Simple prices, from $7 a month</h2><p className="sg-body sg-soft" style={{ marginTop: "var(--space-3)" }}>Pay monthly, or yearly and get 2 months free. Paid by card through Mollie, in US dollars. For US businesses.</p></div>
            <div className="cols-3">
              {planList.map((p) => (
                <div key={p.id} className="sg-plan" aria-checked={p.id === "pro"} style={{ cursor: "default" }}>
                  <div className="sg-plan__head">
                    <div><p className="sg-plan__name">{p.name}</p>{p.id === "pro" && <span className="sg-badge sg-badge--bid" style={{ marginTop: 6 }}>Most picked</span>}</div>
                    <p><span className="sg-plan__price">${p.monthly}</span> <span className="sg-plan__per">a month</span></p>
                  </div>
                  <ul className="sg-plan__list">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
                  <Link className={`sg-btn ${p.id === "pro" ? "sg-btn--primary" : "sg-btn--secondary"} sg-btn--small sg-btn--block`} href={`/signup?plan=${p.id}`}>Choose {p.name}</Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="site-band" style={{ paddingTop: 0 }}>
          <div className="site-wrap faq">
            <div><h2 className="sg-display-l">Questions</h2><p className="sg-body-s sg-soft" style={{ marginTop: "var(--space-3)" }}>Something else? Email hello@signnlo.com.</p></div>
            <dl>
              <dt>Do you store data about businesses?</dt><dd>No. Searches run live and the results stay in your browser tab. A business is only kept if you save it as a lead.</dd>
              <dt>Does Signnlo send emails for me?</dt><dd>Never. It drafts a message; you copy it or open it in your own email. No sequences, no LinkedIn automation.</dd>
              <dt>Where does it work?</dt><dd>We&apos;re starting with Colorado: Denver, Colorado Springs, Boulder and Fort Collins. More states follow.</dd>
              <dt>Is there a free trial?</dt><dd>No free plan and no trial, which keeps prices low. The website check on this page is free to try.</dd>
              <dt>Can I cancel?</dt><dd>Yes, anytime in Settings. You keep access until the end of the month you paid for.</dd>
            </dl>
          </div>
        </section>

        <section className="site-wrap" style={{ paddingBottom: "var(--space-9)" }}>
          <div className="cta-band">
            <div><h2 className="sg-display-l" style={{ color: "var(--surface)" }}>Your next client is already out there.</h2><p className="sg-body" style={{ marginTop: "var(--space-3)", color: "var(--surface)" }}>Run your first search in under a minute.</p></div>
            <Link className="sg-btn sg-btn--secondary" href="/signup">Start for $7 a month</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
