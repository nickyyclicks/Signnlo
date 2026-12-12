import { account } from "@/lib/auth";
import { Plans } from "@/components/Plans";

export const metadata = { title: "Plans" };

export default async function PlansPage({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const { paid } = await searchParams;
  const a = (await account())!;
  return <main className="app__main"><Plans current={a.active ? a.profile.plan : null} status={a.profile.status} paidUntil={a.profile.paid_until} justPaid={paid === "1"} state={a.profile.billing_state} zip={a.profile.billing_zip} /></main>;
}
