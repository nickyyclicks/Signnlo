// POST /api/search — runs one live search and streams each step as a line of JSON.
import { requireAccount, fail } from "@/lib/api";
import { db } from "@/lib/db";
import { parseBrief } from "@/lib/brief";
import { runSearch } from "@/lib/search";
import { pacificDay, QUOTA_MESSAGE } from "@/lib/time";
import type { Filters } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  const body = (await req.json().catch(() => ({}))) as { brief?: string; filters?: Filters; scoutId?: string };
  const brief = (body.brief ?? "").trim().slice(0, 500);
  if (!brief) return fail("Describe the clients you want first.");
  if (a.searchesLeft <= 0) return fail(`You've used today's searches. ${QUOTA_MESSAGE}`, 429);

  const filters = body.filters?.area?.bbox ? body.filters : parseBrief(brief);
  const [playbook, dnc] = await Promise.all([db.getPlaybook(a.user.id), db.listDnc(a.user.id)]);
  await db.addUsage(a.user.id, pacificDay(), "searches"); // the only thing kept about a search
  const searchesLeft = a.searchesLeft - 1;
  const ownKey = a.plan?.ownGeminiKey ? a.profile.own_gemini_key : null;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (e: unknown) => { try { controller.enqueue(encoder.encode(JSON.stringify(e) + "\n")); } catch { /* closed */ } };
      let count = 0;
      try {
        for await (const e of runSearch({ brief, filters, playbook, doNotContact: dnc, ownGeminiKey: ownKey, signal: req.signal })) {
          if (e.type === "leads") count = e.total;
          send(e);
        }
        if (body.scoutId) await db.updateScout(a.user.id, body.scoutId, { last_run_at: new Date().toISOString(), last_count: count });
        send({ type: "done", searchesLeft, at: new Date().toISOString() });
      } catch (err) {
        if (!req.signal.aborted) send({ type: "error", message: "The search stopped unexpectedly. Try again in a minute." });
        console.error("search failed", err);
      } finally {
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
