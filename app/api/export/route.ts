// GET /api/export — your saved leads as a CSV file (Pro and Studio).
import { requireAccount, fail } from "@/lib/api";
import { db } from "@/lib/db";

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; // stop spreadsheet formulas
  return `"${safe.replace(/"/g, '""')}"`;
};

export async function GET() {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  if (!a.plan?.csv) return fail("CSV export is part of Pro and Studio.", 403);
  const leads = await db.listLeads(a.user.id);
  const rows = [["Name", "Website", "City", "Type", "Status", "Score", "Why", "Deal value", "Notes", "Saved on"], ...leads.map((l) => [l.name, l.website, l.city, l.type, l.status, l.score, l.why, l.value, l.notes, l.created_at.slice(0, 10)])];
  return new Response(rows.map((r) => r.map(cell).join(",")).join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="signnlo-leads.csv"` },
  });
}
