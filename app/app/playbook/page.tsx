import { account } from "@/lib/auth";
import { db } from "@/lib/db";
import { emptyPlaybook } from "@/lib/playbook";
import { PlaybookView } from "@/components/PlaybookView";

export const metadata = { title: "Playbook" };

export default async function PlaybookPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  const a = (await account())!;
  const pb = (await db.getPlaybook(a.user.id)) ?? emptyPlaybook();
  return <PlaybookView initial={pb} startTopic={topic} />;
}
