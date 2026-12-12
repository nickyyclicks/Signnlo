import { account } from "@/lib/auth";
import { db } from "@/lib/db";
import { LeadsTable } from "@/components/LeadsTable";

export const metadata = { title: "Saved leads" };

export default async function LeadsPage() {
  const a = (await account())!;
  const leads = await db.listLeads(a.user.id);
  return (
    <main className="app__main">
      <LeadsTable initial={leads} csv={Boolean(a.plan?.csv)} limit={a.plan?.leads ?? null} />
    </main>
  );
}
