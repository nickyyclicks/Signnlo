// First messages: one Gemini request, only when the customer clicks. Never sent by Signnlo.
import type { Lead, Playbook } from "./types";
import { askGemini } from "./gemini";

export type Tone = "friendly" | "formal";
export interface Draft { subject: string; body: string; by: "gemini" | "template" }

const SCHEMA = { type: "OBJECT", properties: { subject: { type: "STRING" }, body: { type: "STRING" } }, required: ["subject", "body"] };

export async function writeDraft(lead: Pick<Lead, "name" | "type" | "city" | "facts" | "why">, pb: Playbook | null, tone: Tone, opts: { ownKey?: string | null; withCheck?: boolean } = {}): Promise<Draft> {
  const facts = lead.facts.filter((f) => !["listed", "noinstagram"].includes(f.key)).map((f) => f.text).slice(0, 6);
  const prompt = [
    "Write a short first message from a small agency to a local business. It is sent by the agency itself from its own email.",
    `Tone: ${tone === "friendly" ? "warm, plain and friendly" : "polite, plain and formal"}. American English. 50 to 80 words. No exclamation marks. No emoji. No hype.`,
    "Open with the one concrete fact that matters most, say what it costs them in plain words, offer one small helpful thing, and end with a simple yes/no question.",
    opts.withCheck ? "Mention that you made a short website check with a few quick fixes and can send the link." : "",
    "Use only the facts given. Never invent numbers, names of people, or claims. Do not greet a person by name; start with \"Hi there\" or \"Hello\".",
    "Do not add a signature, address or opt-out line; the sender adds those.",
    `The business: ${JSON.stringify({ name: lead.name, type: lead.type, city: lead.city, facts })}`,
    `The agency: ${JSON.stringify(pb ? { name: pb.agencyName, does: pb.summary, offers: pb.services.slice(0, 6), notes: pb.voiceNotes, proof: pb.proof.slice(0, 2) } : null)}`,
    "Return JSON with a subject line (under 8 words) and the body.",
  ].filter(Boolean).join("\n");
  try {
    const d = await askGemini<{ subject: string; body: string }>(prompt, SCHEMA, { ownKey: opts.ownKey, temperature: 0.6 });
    if (d.body?.trim()) return { subject: d.subject.trim(), body: d.body.trim(), by: "gemini" };
  } catch { /* fall back to the template below */ }
  return { ...templateDraft(lead, pb, tone, opts.withCheck), by: "template" };
}

export function templateDraft(lead: Pick<Lead, "name" | "facts">, pb: Playbook | null, tone: Tone, withCheck = true) {
  const f = (k: string) => lead.facts.find((x) => x.key === k);
  let fact = "I took a quick look at your website";
  const speed = f("speed")?.text.match(/([\d.]+) s/);
  if (speed) fact = `Your site takes about ${Math.round(Number(speed[1]))} seconds to load on a phone, and most people leave after 3`;
  else if (f("registered")) fact = `Congratulations on opening ${lead.name}`;
  else if (f("notitle")) fact = "Your homepage has no page title, so Google shows a generic name for it";
  else if (f("pdfmenu")) fact = "Your menu is a PDF, which is hard to read on a phone";
  else if (f("nosite")) fact = `I couldn't find a working website for ${lead.name}`;
  const offer = withCheck ? "I put together a short check with three quick fixes." : `${pb?.agencyName || "We"} help${pb?.agencyName ? "s" : ""} local businesses with this.`;
  fact = fact[0].toLowerCase() + fact.slice(1);
  const body = tone === "friendly"
    ? `Hi there, ${fact}. ${offer} Want me to send it over?`
    : `Hello, ${fact}. ${offer} Would it be useful if I sent it to you?`;
  return { subject: withCheck ? `A quick check of ${lead.name}'s website` : `A quick idea for ${lead.name}`, body };
}
