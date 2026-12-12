// Sample businesses for trying Signnlo before any keys are set up (DEMO_MODE=1 or no Supabase).
// Every demo business is made up and uses a reserved .example web address.
import type { Lead, Filters } from "./types";

const day = (d: number) => new Date(Date.now() - d * 86400_000).toISOString().slice(0, 10);

function lead(p: Partial<Lead> & Pick<Lead, "id" | "name" | "type" | "score" | "why">): Lead {
  const site = p.website ?? `https://${p.name.toLowerCase().replace(/[^a-z]+/g, "")}.example`;
  const now = new Date().toISOString();
  return {
    city: "Denver", state: "CO", socials: {}, verified: true, reasons: [], signals: [], facts: [], timeline: [],
    scoredBy: "code", checkedAt: now, demo: true, website: site, osmUrl: "https://www.openstreetmap.org/", ...p,
  } as Lead;
}

export function demoLeads(_f: Filters): Lead[] {
  const t = new Date().toISOString();
  return [
    lead({
      id: "demo-1", name: "Larkspur Bakery", type: "Bakeries", address: "Highland", score: 92, registeredOn: day(118),
      why: "Registered in August. The site takes 8.6 seconds to load on a phone and no page has a title for Google.",
      signals: [{ key: "new", label: "New business", detail: "", source: "#" }, { key: "slow", label: "Slow site", detail: "8.6 s on mobile", source: "#" }],
      reasons: [
        { text: "Registered 4 months ago in Colorado's business register.", source: "https://data.colorado.gov/" },
        { text: "Mobile load 8.6 s, measured today.", source: "https://pagespeed.web.dev/" },
        { text: "Bakeries are on your Playbook's list of ideal clients.", source: "#playbook" },
      ],
      facts: [
        { key: "registered", text: "Registered with the Colorado Secretary of State", source: "https://data.colorado.gov/", checkedAt: t },
        { key: "speed", text: "Takes 8.6 s to load on a phone", source: "https://pagespeed.web.dev/", checkedAt: t },
        { key: "notitle", text: "No page title for Google", source: "https://larkspurbakery.example", checkedAt: t },
        { key: "bigimage", text: "One image is 4.1 MB", source: "https://pagespeed.web.dev/", checkedAt: t },
      ],
      timeline: [
        { when: day(118), what: "Registered as an LLC with the Colorado Secretary of State.", source: "https://data.colorado.gov/", sourceLabel: "Source", kind: "past" },
        { when: day(70), what: "Website went live with 5 pages.", source: "https://web.archive.org/", sourceLabel: "Snapshot", kind: "change" },
        { when: day(0), what: "Takes 8.6 seconds to load on a phone, no page titles.", source: "https://pagespeed.web.dev/", sourceLabel: "Test", kind: "now" },
      ],
    }),
    lead({ id: "demo-2", name: "Little Owl Coffee", type: "Cafés", address: "Baker", score: 88, why: "6.9 s on mobile, menu is a PDF.",
      signals: [{ key: "slow", label: "Slow site", detail: "", source: "#" }],
      reasons: [{ text: "Mobile load 6.9 s, measured today.", source: "https://pagespeed.web.dev/" }, { text: "The menu is a PDF that's hard to read on phones.", source: "https://littleowlcoffee.example/menu.pdf" }],
      facts: [{ key: "speed", text: "Takes 6.9 s to load on a phone", source: "https://pagespeed.web.dev/", checkedAt: t }, { key: "pdfmenu", text: "Menu is a PDF", source: "https://littleowlcoffee.example/menu.pdf", checkedAt: t }] }),
    lead({ id: "demo-3", name: "Front Range Physio", type: "Physical therapy", address: "Cherry Creek", score: 87, why: "Opened a second clinic; the site still lists one.",
      signals: [{ key: "stale", label: "Stale site", detail: "", source: "#" }],
      reasons: [{ text: "Site last changed in 2023 (Wayback Machine).", source: "https://web.archive.org/" }, { text: "No online booking found on the homepage.", source: "https://frontrangephysio.example" }],
      facts: [{ key: "lastchange", text: "Site last changed in 2023", source: "https://web.archive.org/", checkedAt: t }, { key: "nobooking", text: "No online booking", source: "https://frontrangephysio.example", checkedAt: t }] }),
    lead({ id: "demo-4", name: "Bluebird Bagel Co.", type: "Bakeries", address: "Capitol Hill", score: 83, why: "Site last updated in 2022.",
      signals: [{ key: "stale", label: "Stale site", detail: "", source: "#" }],
      reasons: [{ text: "Copyright line says 2022.", source: "https://bluebirdbagel.example" }, { text: "No online ordering found on the homepage.", source: "https://bluebirdbagel.example" }],
      facts: [{ key: "copyright", text: "Copyright line says 2022", source: "https://bluebirdbagel.example", checkedAt: t }] }),
    lead({ id: "demo-5", name: "Mile High Roofing Co.", type: "Roofers", address: "Lakewood", score: 81, why: "Hiring a marketing coordinator.",
      signals: [{ key: "hire", label: "Hiring", detail: "", source: "#" }],
      reasons: [{ text: "Has a careers page with a marketing job.", source: "https://milehighroofing.example/careers" }],
      facts: [{ key: "hiring", text: "Has a careers page", source: "https://milehighroofing.example/careers", checkedAt: t }] }),
    lead({ id: "demo-6", name: "Sunflour Bakehouse", type: "Bakeries", address: "Englewood", score: 79, website: undefined, registeredOn: day(150), why: "Opened in July, no website yet.",
      signals: [{ key: "new", label: "New business", detail: "", source: "#" }, { key: "noSite", label: "No website", detail: "", source: "#" }],
      reasons: [{ text: "Registered in July in Colorado's business register.", source: "https://data.colorado.gov/" }, { text: "No website listed anywhere.", source: "https://www.openstreetmap.org/" }],
      facts: [{ key: "registered", text: "Registered in July", source: "https://data.colorado.gov/", checkedAt: t }] }),
    lead({ id: "demo-7", name: "Rosa's Panadería", type: "Bakeries", address: "Westwood", score: 72, why: "No page titles, 6.1 s on mobile.",
      signals: [{ key: "slow", label: "Slow site", detail: "", source: "#" }],
      reasons: [{ text: "No page title for Google.", source: "https://rosaspanaderia.example" }, { text: "Mobile load 6.1 s.", source: "https://pagespeed.web.dev/" }],
      facts: [{ key: "notitle", text: "No page title for Google", source: "https://rosaspanaderia.example", checkedAt: t }] }),
    lead({ id: "demo-8", name: "Grind & Gather", type: "Cafés", address: "RiNo", score: 66, why: "Hiring a social media assistant.",
      signals: [{ key: "hire", label: "Hiring", detail: "", source: "#" }],
      reasons: [{ text: "Careers page lists a social media job.", source: "https://grindandgather.example/jobs" }],
      facts: [{ key: "hiring", text: "Has a careers page", source: "https://grindandgather.example/jobs", checkedAt: t }] }),
    lead({ id: "demo-9", name: "Peak Pilates Loft", type: "Yoga and pilates", address: "Wash Park", score: 58, why: "No online booking found on the homepage.",
      signals: [{ key: "tech", label: "No online booking", detail: "", source: "#" }],
      reasons: [{ text: "No online booking found on the homepage.", source: "https://peakpilatesloft.example" }],
      facts: [{ key: "nobooking", text: "No online booking", source: "https://peakpilatesloft.example", checkedAt: t }] }),
    lead({ id: "demo-10", name: "Cherry Bakeshop", type: "Bakeries", address: "Park Hill", score: 52, verified: false, website: "https://denverdeliveries.example",
      why: "The website domain doesn't match the business name.", signals: [], reasons: [{ text: "Website listed for it belongs to another name.", source: "https://www.openstreetmap.org/" }], facts: [] }),
  ];
}
