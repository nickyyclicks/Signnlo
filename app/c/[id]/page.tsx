// The website check a prospect sees. Public link, no account; deleted after 30 days.
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { hasSupabase } from "@/lib/config";
import { CheckView } from "@/components/CheckView";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const c = await db.getCheckPublic((await params).id);
  return { title: c ? `A quick check of ${new URL(c.website).hostname.replace(/^www\./, "")}` : "Check not found", robots: { index: false, follow: false } };
}

export default async function PublicCheck({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const check = await db.getCheckPublic(id);
  if (!check) notFound();
  const viewer = hasSupabase() ? await currentUser().catch(() => null) : null;
  if (!viewer || viewer.id !== check.user_id) await db.recordOpen(id); // the agency's own views don't count
  const owner = await db.getProfile(check.user_id);
  return <CheckView check={{ ...check, opens: 0 }} logoUrl={owner?.logo_url ?? null} />;
}
