import Link from "next/link";
import { Empty } from "./Empty";

export function PlanGate() {
  return (
    <main className="app__main">
      <div className="narrow" style={{ marginTop: "var(--space-7)" }}>
        <Empty title="Pick a plan to start searching" text="Plans start at $7 a month, paid by card in US dollars. Your Playbook is saved while you choose." action="See plans" href="/app/plans" />
        <p className="hint-line" style={{ textAlign: "center", marginTop: "var(--space-4)" }}><Link className="sg-link" href="/app/playbook">Keep working on your Playbook</Link></p>
      </div>
    </main>
  );
}
