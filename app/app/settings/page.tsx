import Link from "next/link";
import { account } from "@/lib/auth";
import { db } from "@/lib/db";
import { Settings } from "@/components/Settings";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const a = (await account())!;
  const dnc = await db.listDnc(a.user.id);
  return (
    <main className="app__main">
      <div className="stack" style={{ maxWidth: 640 }}>
        <h1 className="sg-display-m">Settings</h1>
        <Settings name={a.profile.name} email={a.user.email} logoUrl={a.profile.logo_url} hasOwnKey={Boolean(a.profile.own_gemini_key)} studio={Boolean(a.plan?.ownGeminiKey)} dnc={dnc} demo={a.demo} />
        <section className="card stack-s">
          <h2 className="sg-title">Plan</h2>
          <p className="sg-body-s sg-soft">{a.plan ? `${a.plan.name}, ${a.searchesLeft} of ${a.plan.searchesPerDay} searches and ${a.draftsLeft} of ${a.plan.draftsPerDay} drafts left today. Limits reset at midnight Pacific time.` : "No plan yet."}</p>
          <Link className="sg-btn sg-btn--secondary sg-btn--small" href="/app/plans" style={{ justifySelf: "start" }}>{a.plan ? "Change or stop plan" : "Pick a plan"}</Link>
        </section>
        <section className="card stack-s">
          <h2 className="sg-title">What Signnlo keeps</h2>
          <p className="sg-body-s sg-soft">Your account, your Playbook, saved scouts (just the wording), saved leads with your notes, website checks for 30 days, your do-not-contact list and a daily count of searches. Search results are never stored on our servers.</p>
          <p className="sg-body-s sg-soft">Public business facts and your agency&apos;s public profile are sent to Google Gemini&apos;s free tier, which Google may use to improve its products. Your notes and emails are never sent. <Link className="sg-link" href="/privacy">Privacy policy</Link></p>
        </section>
        {!a.demo && <form action="/api/auth/signout" method="post"><button className="sg-btn sg-btn--secondary sg-btn--small" type="submit">Sign out</button></form>}
      </div>
    </main>
  );
}
