// The agency's Playbook: the only company information Signnlo keeps is the customer's own agency.
import type { Playbook, SignalKey } from "./types";

export function emptyPlaybook(website = ""): Playbook {
  return {
    website, agencyName: "", person: "", city: "Denver", summary: "", services: [], prices: "", idealClients: [], bestClients: [],
    signals: ["new", "slow", "stale"], voice: "friendly", voiceNotes: "", market: "", competitors: [], proof: [], likes: [], dislikes: [], factsRead: 0, answered: [],
  };
}

export const TOPICS = [
  { id: "profile", name: "Agency profile", color: "broadcast", icon: "Building2" },
  { id: "services", name: "Services", color: "lilac", icon: "Wrench" },
  { id: "ideal", name: "Ideal clients", color: "ember", icon: "Target" },
  { id: "best", name: "Best clients", color: "ember", icon: "Heart" },
  { id: "signals", name: "Buying signals", color: "aqua", icon: "Zap" },
  { id: "voice", name: "Voice", color: "lilac", icon: "Megaphone" },
  { id: "market", name: "Market and competitors", color: "butter", icon: "ChartColumn" },
  { id: "proof", name: "Proof and case studies", color: "lilac", icon: "Award" },
] as const;
export type TopicId = (typeof TOPICS)[number]["id"];

export function topicProgress(pb: Playbook): Record<TopicId, number> {
  const pct = (parts: boolean[]) => Math.round((parts.filter(Boolean).length / parts.length) * 100);
  return {
    profile: pct([!!pb.agencyName, !!pb.city, !!pb.summary, !!pb.website]),
    services: pct([pb.services.length > 0, pb.services.length > 2, !!pb.prices]),
    ideal: pct([pb.idealClients.length > 0, pb.idealClients.length > 2]),
    best: pct([pb.bestClients.length > 0, pb.bestClients.length > 1, pb.bestClients.length > 2]),
    signals: pct([pb.signals.length > 0]),
    voice: pct([!!pb.voice, !!pb.voiceNotes]),
    market: pct([!!pb.market, pb.competitors.length > 0]),
    proof: pct([pb.proof.length > 0, pb.proof.length > 2]),
  };
}

export function overallProgress(pb: Playbook | null) {
  if (!pb) return 0;
  const p = Object.values(topicProgress(pb));
  return Math.round(p.reduce((a, b) => a + b, 0) / p.length);
}

export const SIGNAL_CHOICES: { key: SignalKey; label: string }[] = [
  { key: "new", label: "Newly registered businesses" },
  { key: "slow", label: "Slow on phones" },
  { key: "stale", label: "Site not updated in years" },
  { key: "basics", label: "Missing basics like page titles" },
  { key: "noSite", label: "No website at all" },
  { key: "tech", label: "No online booking or ordering" },
  { key: "hire", label: "Hiring for marketing" },
];

export interface Question { id: string; topic: TopicId; title: string; help: string; kind: "pick" | "many" | "text" | "list"; options?: string[]; field: keyof Playbook; placeholder?: string }

/** Short questions, one at a time, built from what's still missing. */
export function questions(pb: Playbook): Question[] {
  const q: Question[] = [
    { id: "name", topic: "profile", title: "What's your agency called?", help: "Prospects see this on website checks.", kind: "text", field: "agencyName", placeholder: "Rivera Studio" },
    { id: "person", topic: "profile", title: "Who signs your messages?", help: "Your first and last name, shown on checks.", kind: "text", field: "person", placeholder: "Maya Rivera" },
    { id: "summary", topic: "profile", title: "How would you describe what you do in one sentence?", help: "Scouts use this to judge fit and to write first messages.", kind: "text", field: "summary", placeholder: "We build fast, simple websites for food and wellness businesses." },
    { id: "services", topic: "services", title: "Which of these do you offer?", help: "Pick all that apply, or add your own.", kind: "many", field: "services", options: ["Website design", "Website speed fixes", "SEO", "Branding and logos", "Social media", "Online booking setup", "Online ordering setup", "Google Business Profile", "Copywriting", "Photography"] },
    { id: "prices", topic: "services", title: "What does a typical project cost?", help: "A range is fine. Never shown to prospects.", kind: "text", field: "prices", placeholder: "$2,500 to $6,000" },
    { id: "ideal", topic: "ideal", title: "Which kinds of businesses do you want more of?", help: "Searches score these higher.", kind: "many", field: "idealClients", options: ["Bakeries", "Cafés", "Restaurants", "Yoga and pilates", "Gyms", "Hair salons and barbers", "Beauty and spas", "Dentists", "Physical therapy", "Roofers", "Plumbers and HVAC", "Lawyers", "Accountants", "Real estate", "Bike shops", "Boutiques"] },
    { id: "best", topic: "best", title: "Are these your best clients?", help: "Scouts look for businesses like the ones you keep. Add the names of your favorite clients.", kind: "list", field: "bestClients", placeholder: "Type a business name" },
    { id: "signals", topic: "signals", title: "Which moments make a business likely to say yes to you?", help: "These signals count more in your scores.", kind: "many", field: "signals", options: SIGNAL_CHOICES.map((s) => s.label) },
    { id: "voice", topic: "voice", title: "How should first messages sound?", help: "You can switch per message too.", kind: "pick", field: "voice", options: ["Friendly", "Formal"] },
    { id: "voiceNotes", topic: "voice", title: "Anything your messages should always or never say?", help: "For example: never mention price, always offer a free call.", kind: "text", field: "voiceNotes", placeholder: "Keep it short and offer a 15-minute call." },
    { id: "market", topic: "market", title: "Where do you work?", help: "Cities or neighborhoods you'd drive to.", kind: "text", field: "market", placeholder: "Denver, Boulder and the suburbs" },
    { id: "competitors", topic: "market", title: "Who do you lose work to?", help: "Other agencies or DIY tools.", kind: "list", field: "competitors", placeholder: "Squarespace, a big agency, a nephew" },
    { id: "proof", topic: "proof", title: "Which results can you point to?", help: "Short facts like \"Cut load time from 9 s to 2 s for a café\".", kind: "list", field: "proof", placeholder: "Add a result" },
  ];
  return q;
}
