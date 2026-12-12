// Turns a plain-English brief into filters the customer can see and change.
// Done by code, not AI, so it costs no Gemini quota.
import type { Filters, SignalKey } from "./types";

interface TypeDef { label: string; words: string[]; tags: string[]; keywords: string[] }

// OSM tags are written as key=value. keywords are matched against names in the state register.
export const BUSINESS_TYPES: TypeDef[] = [
  { label: "Bakeries", words: ["bakery", "bakeries", "bakehouse", "bagel", "bagels", "patisserie", "pastry", "pastries", "donut", "donuts"], tags: ["shop=bakery", "shop=pastry"], keywords: ["bakery", "bakehouse", "bagel", "pastry"] },
  { label: "Cafés", words: ["cafe", "cafes", "café", "cafés", "coffee", "coffee shop", "coffee shops", "espresso"], tags: ["amenity=cafe"], keywords: ["coffee", "cafe", "espresso"] },
  { label: "Restaurants", words: ["restaurant", "restaurants", "diner", "diners", "eatery", "bistro", "taqueria", "pizzeria", "pizza"], tags: ["amenity=restaurant"], keywords: ["restaurant", "kitchen", "bistro", "pizza", "taqueria", "grill"] },
  { label: "Bars and breweries", words: ["bar", "bars", "brewery", "breweries", "taproom", "pub", "pubs", "winery", "distillery"], tags: ["amenity=bar", "amenity=pub", "craft=brewery", "craft=winery", "craft=distillery"], keywords: ["brewing", "brewery", "taproom", "distill", "winery"] },
  { label: "Food trucks and caterers", words: ["food truck", "food trucks", "caterer", "caterers", "catering"], tags: ["craft=caterer"], keywords: ["catering", "food truck"] },
  { label: "Gyms", words: ["gym", "gyms", "fitness", "crossfit", "studio gym"], tags: ["leisure=fitness_centre"], keywords: ["fitness", "crossfit", "gym"] },
  { label: "Yoga and pilates", words: ["yoga", "pilates", "barre"], tags: ["sport=yoga", "sport=pilates"], keywords: ["yoga", "pilates", "barre"] },
  { label: "Hair salons and barbers", words: ["salon", "salons", "hair", "barber", "barbers", "barbershop"], tags: ["shop=hairdresser"], keywords: ["salon", "barber", "hair"] },
  { label: "Beauty and spas", words: ["beauty", "spa", "spas", "nail", "nails", "lash", "esthetician", "med spa", "massage"], tags: ["shop=beauty", "shop=massage", "leisure=spa"], keywords: ["beauty", "spa", "nails", "lash", "massage", "aesthetics"] },
  { label: "Dentists", words: ["dentist", "dentists", "dental", "orthodontist", "orthodontists", "orthodontics"], tags: ["amenity=dentist", "healthcare=dentist"], keywords: ["dental", "dentistry", "orthodont"] },
  { label: "Physical therapy", words: ["physio", "physios", "physical therapy", "physical therapist", "physiotherapy", "chiropractor", "chiropractors", "chiropractic"], tags: ["healthcare=physiotherapist", "healthcare=chiropractor"], keywords: ["physical therapy", "physio", "chiropractic", "rehab"] },
  { label: "Clinics and doctors", words: ["clinic", "clinics", "doctor", "doctors", "medical", "optometrist", "optician"], tags: ["amenity=clinic", "amenity=doctors", "healthcare=optometrist", "shop=optician"], keywords: ["clinic", "medical", "health", "optometry"] },
  { label: "Vets and pet care", words: ["vet", "vets", "veterinary", "veterinarian", "pet", "pets", "groomer", "groomers", "dog"], tags: ["amenity=veterinary", "shop=pet", "shop=pet_grooming"], keywords: ["veterinary", "animal hospital", "pet", "grooming"] },
  { label: "Roofers", words: ["roofer", "roofers", "roofing"], tags: ["craft=roofer"], keywords: ["roofing"] },
  { label: "Plumbers and HVAC", words: ["plumber", "plumbers", "plumbing", "hvac", "heating", "air conditioning"], tags: ["craft=plumber", "craft=hvac"], keywords: ["plumbing", "hvac", "heating"] },
  { label: "Electricians", words: ["electrician", "electricians", "electrical"], tags: ["craft=electrician"], keywords: ["electric"] },
  { label: "Builders and remodelers", words: ["contractor", "contractors", "builder", "builders", "remodeling", "remodeler", "construction", "carpenter", "carpenters"], tags: ["craft=builder", "craft=carpenter", "office=construction_company"], keywords: ["construction", "remodel", "builders", "contracting"] },
  { label: "Landscapers", words: ["landscaper", "landscapers", "landscaping", "lawn", "gardener", "gardeners"], tags: ["craft=gardener"], keywords: ["landscap", "lawn"] },
  { label: "Auto repair", words: ["auto repair", "mechanic", "mechanics", "auto shop", "car repair", "body shop", "garage"], tags: ["shop=car_repair"], keywords: ["auto", "automotive", "collision"] },
  { label: "Lawyers", words: ["lawyer", "lawyers", "attorney", "attorneys", "law firm", "law firms", "legal"], tags: ["office=lawyer"], keywords: ["law", "legal", "attorney"] },
  { label: "Accountants", words: ["accountant", "accountants", "accounting", "bookkeeper", "bookkeepers", "cpa", "tax"], tags: ["office=accountant", "office=tax_advisor"], keywords: ["accounting", "cpa", "bookkeeping", "tax"] },
  { label: "Real estate", words: ["real estate", "realtor", "realtors", "property management", "estate agent"], tags: ["office=estate_agent"], keywords: ["realty", "real estate", "properties"] },
  { label: "Insurance", words: ["insurance", "insurer"], tags: ["office=insurance"], keywords: ["insurance"] },
  { label: "Florists", words: ["florist", "florists", "flower", "flowers"], tags: ["shop=florist"], keywords: ["floral", "flowers", "florist"] },
  { label: "Bike shops", words: ["bike shop", "bike shops", "bicycle", "cycles", "cycling"], tags: ["shop=bicycle"], keywords: ["cycles", "bike", "bicycle"] },
  { label: "Boutiques", words: ["boutique", "boutiques", "clothing", "apparel", "fashion"], tags: ["shop=clothes", "shop=boutique"], keywords: ["boutique", "apparel", "clothing"] },
  { label: "Book and gift shops", words: ["bookstore", "bookstores", "book shop", "gift shop", "gift shops"], tags: ["shop=books", "shop=gift"], keywords: ["books", "gifts"] },
  { label: "Photographers", words: ["photographer", "photographers", "photo studio"], tags: ["craft=photographer", "shop=photo"], keywords: ["photography"] },
  { label: "Childcare", words: ["daycare", "childcare", "preschool", "kindergarten"], tags: ["amenity=childcare", "amenity=kindergarten"], keywords: ["childcare", "daycare", "preschool", "learning center"] },
  { label: "Hotels", words: ["hotel", "hotels", "motel", "inn", "b&b", "bed and breakfast"], tags: ["tourism=hotel", "tourism=guest_house", "tourism=motel"], keywords: ["hotel", "inn", "lodge"] },
];

// [south, west, north, east]
export const AREAS: { label: string; city: string; words: string[]; bbox: [number, number, number, number] }[] = [
  { label: "Denver metro", city: "Denver", words: ["denver", "denver metro"], bbox: [39.61, -105.11, 39.91, -104.6] },
  { label: "Colorado Springs", city: "Colorado Springs", words: ["colorado springs", "springs"], bbox: [38.73, -104.92, 39.03, -104.65] },
  { label: "Boulder", city: "Boulder", words: ["boulder"], bbox: [39.96, -105.31, 40.1, -105.18] },
  { label: "Fort Collins", city: "Fort Collins", words: ["fort collins", "ft collins", "ft. collins"], bbox: [40.48, -105.16, 40.64, -104.98] },
  { label: "Aurora", city: "Aurora", words: ["aurora"], bbox: [39.6, -104.89, 39.78, -104.7] },
  { label: "Lakewood", city: "Lakewood", words: ["lakewood"], bbox: [39.62, -105.21, 39.75, -105.05] },
  { label: "Arvada and Westminster", city: "Arvada", words: ["arvada", "westminster"], bbox: [39.78, -105.15, 39.93, -104.98] },
  { label: "Littleton and Englewood", city: "Littleton", words: ["littleton", "englewood"], bbox: [39.55, -105.07, 39.66, -104.95] },
  { label: "Longmont", city: "Longmont", words: ["longmont"], bbox: [40.12, -105.17, 40.21, -105.04] },
  { label: "Loveland", city: "Loveland", words: ["loveland"], bbox: [40.36, -105.13, 40.45, -105.0] },
  { label: "Greeley", city: "Greeley", words: ["greeley"], bbox: [40.36, -104.8, 40.46, -104.64] },
  { label: "Golden", city: "Golden", words: ["golden"], bbox: [39.72, -105.25, 39.79, -105.18] },
  { label: "Pueblo", city: "Pueblo", words: ["pueblo"], bbox: [38.2, -104.7, 38.33, -104.54] },
  { label: "Castle Rock", city: "Castle Rock", words: ["castle rock"], bbox: [39.33, -104.91, 39.43, -104.81] },
];

const SIGNAL_WORDS: { key: SignalKey; words: RegExp; chip: string }[] = [
  { key: "slow", words: /\b(slow|speed|loads? slowly|sluggish)\b/, chip: "Mobile load over 5 s" },
  { key: "stale", words: /\b(outdated|out of date|old|stale|dated|not updated|neglected)\b/, chip: "Site not updated in 2+ years" },
  { key: "noSite", words: /\b(no website|without a website|no site|without websites|no web)\b/, chip: "No website" },
  { key: "new", words: /\b(new|newly|opened|opening|just opened|registered|llcs?|startups?)\b/, chip: "Registered in the last 90 days" },
  { key: "hire", words: /\b(hiring|job posts?|recruiting)\b/, chip: "Hiring" },
  { key: "tech", words: /\b(booking|ordering|online orders?|reservations?)\b/, chip: "No online booking or ordering" },
  { key: "basics", words: /\b(page titles?|seo|basics|https|mobile friendly|not mobile)\b/, chip: "Missing the basics" },
];

function hasWord(text: string, word: string) {
  const esc = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z])${esc}([^a-z]|$)`).test(text);
}

export function parseBrief(brief: string): Filters {
  const text = ` ${brief.toLowerCase().replace(/[’']/g, "'")} `;
  const types = BUSINESS_TYPES.filter((t) => t.words.some((w) => hasWord(text, w))).map((t) => ({ label: t.label, tags: t.tags, keywords: t.keywords }));
  const area = AREAS.find((a) => a.words.some((w) => hasWord(text, w))) ?? AREAS[0];
  const signals = SIGNAL_WORDS.filter((s) => s.words.test(text)).map((s) => s.key);
  // "new" on its own inside "new york" or a business name is rare in Colorado; fine for launch.
  const independent = /\b(independent|local|family[- ]owned|small|indie|not chains?|no chains?)\b/.test(text);
  const daysMatch = text.match(/last (\d{1,3}) days/);
  const filters: Filters = {
    types,
    area: { label: area.label, bbox: area.bbox, city: area.city },
    independent,
    signals,
    newWithinDays: signals.includes("new") ? Math.min(Number(daysMatch?.[1] ?? 90), 365) : undefined,
    mobileOverSeconds: signals.includes("slow") ? 5 : undefined,
    chips: [],
  };
  filters.chips = chipsFor(filters);
  return filters;
}

export function chipsFor(f: Filters): string[] {
  const chips: string[] = [];
  if (f.types.length) chips.push(joinLabels(f.types.map((t) => t.label)));
  else chips.push(f.signals.includes("new") ? "Any newly registered business" : "Any local business");
  chips.push(f.area.label);
  if (f.independent) chips.push("Independent");
  for (const s of SIGNAL_WORDS) if (f.signals.includes(s.key)) {
    chips.push(s.key === "new" && f.newWithinDays ? `Registered in the last ${f.newWithinDays} days` : s.chip);
  }
  return chips;
}

function joinLabels(labels: string[]) {
  if (labels.length <= 2) return labels.join(", ");
  return `${labels.slice(0, 2).join(", ")} and ${labels.length - 2} more`;
}

export function scoutNameFrom(brief: string, f: Filters) {
  const type = f.types[0]?.label ?? (f.signals.includes("new") ? "New businesses" : "Businesses");
  const city = f.area.city;
  return `${city} ${type.toLowerCase()}`.replace(/^./, (c) => c.toUpperCase()).slice(0, 60) || brief.slice(0, 40);
}

/** "Bakeries" -> "Bakery", "Hair salons and barbers" -> "Hair salon", for "Bakery in Denver, CO". */
export function singular(label: string) {
  const first = label.split(" and ")[0].trim();
  if (/ies$/i.test(first)) return first.replace(/ies$/i, "y");
  if (/(ss|us)$/i.test(first)) return first;
  return first.replace(/s$/i, "");
}
