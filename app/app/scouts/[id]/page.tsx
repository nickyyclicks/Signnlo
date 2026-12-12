import { notFound } from "next/navigation";
import { account } from "@/lib/auth";
import { db } from "@/lib/db";
import { SearchWorkspace } from "@/components/SearchWorkspace";
import { PlanGate } from "@/components/PlanGate";

export default async function ScoutPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ go?: string }> }) {
  const { id } = await params;
  const { go } = await searchParams;
  const a = (await account())!;
  if (!a.active) return <PlanGate />;
  const scout = await db.getScout(a.user.id, id);
  if (!scout) notFound();
  return <SearchWorkspace key={scout.id} scout={{ id: scout.id, name: scout.name, brief: scout.brief }} autostart={go === "1"} searchesLeft={a.searchesLeft} />;
}
