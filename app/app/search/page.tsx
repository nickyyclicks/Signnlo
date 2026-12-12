import { account } from "@/lib/auth";
import { SearchWorkspace } from "@/components/SearchWorkspace";
import { PlanGate } from "@/components/PlanGate";

export const metadata = { title: "Results" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; go?: string }> }) {
  const { q, go } = await searchParams;
  const a = (await account())!;
  if (!a.active) return <PlanGate />;
  return <SearchWorkspace initialBrief={q ?? ""} autostart={go === "1"} searchesLeft={a.searchesLeft} />;
}
