import { account } from "@/lib/auth";
import { db } from "@/lib/db";
import { NewScout } from "@/components/NewScout";
import { PlanGate } from "@/components/PlanGate";

export const metadata = { title: "New scout" };

export default async function NewScoutPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  const a = (await account())!;
  if (!a.active) return <PlanGate />;
  const [scout, pb] = await Promise.all([edit ? db.getScout(a.user.id, edit) : null, db.getPlaybook(a.user.id)]);
  return <NewScout scout={scout ? { id: scout.id, name: scout.name, brief: scout.brief } : undefined} bestClients={pb?.bestClients ?? []} searchesLeft={a.searchesLeft} />;
}
