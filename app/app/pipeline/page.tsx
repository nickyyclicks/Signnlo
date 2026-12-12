import { account } from "@/lib/auth";
import { db } from "@/lib/db";
import { Pipeline } from "@/components/Pipeline";

export const metadata = { title: "Pipeline" };

export default async function PipelinePage() {
  const a = (await account())!;
  return <main className="app__main"><Pipeline initial={await db.listLeads(a.user.id)} /></main>;
}
