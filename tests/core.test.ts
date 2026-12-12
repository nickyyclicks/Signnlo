import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBrief, singular } from "../lib/brief";
import { analyzeHtml, nameMatchesDomain } from "../lib/sources/website";
import { applyGemini, strengthLevel, toLead, type Candidate } from "../lib/score";
import { assertPublicUrl, normalizeWebsite } from "../lib/net";
import { buildQuery } from "../lib/sources/overpass";
import { registerQueryUrl } from "../lib/sources/colorado";
import { templateDraft } from "../lib/draft";

test("reads a plain-English brief into filters", () => {
  const f = parseBrief("Independent bakeries and cafés in Denver with slow or outdated websites");
  assert.deepEqual(f.types.map((t) => t.label), ["Bakeries", "Cafés"]);
  assert.equal(f.area.city, "Denver");
  assert.ok(f.independent);
  assert.ok(f.signals.includes("slow") && f.signals.includes("stale"));
  assert.ok(f.chips.includes("Mobile load over 5 s"));
});

test("new LLCs brief uses the register and the right city", () => {
  const f = parseBrief("New LLCs in Boulder registered in the last 30 days");
  assert.equal(f.area.city, "Boulder");
  assert.ok(f.signals.includes("new"));
  assert.equal(f.newWithinDays, 30);
  const url = decodeURIComponent(registerQueryUrl(f).replace(/\+/g, " "));
  assert.match(url, /entityformdate >= '/);
  assert.match(url, /'BOULDER'/);
});

test("overpass query never targets overpass-api.de and is bounded", () => {
  const q = buildQuery(parseBrief("dentists in Fort Collins"), "body");
  assert.match(q, /\["amenity"="dentist"\]\["name"\]\(40\.48,-105\.16,40\.64,-104\.98\)/);
  assert.match(q, /out center tags 400/);
});

test("singular labels", () => {
  assert.equal(singular("Bakeries"), "Bakery");
  assert.equal(singular("Hair salons and barbers"), "Hair salon");
  assert.equal(singular("New business"), "New business");
});

test("name and domain must match, or the lead is unverified", () => {
  assert.ok(nameMatchesDomain("Larkspur Bakery", "https://larkspurbakery.com"));
  assert.ok(nameMatchesDomain("Rosa's Panadería", "https://www.rosaspanaderia.com/"));
  assert.ok(nameMatchesDomain("Front Range Physio", "https://frphysio.com"));
  assert.ok(!nameMatchesDomain("Cherry Bakeshop", "https://denverdeliveries.com"));
});

test("homepage analysis finds the basics", () => {
  const html = `<html><head><title>Home</title><meta name="generator" content="WordPress 4.9"></head><body>
    <a href="/menu.pdf">Our menu</a><a href="https://www.instagram.com/x">ig</a><a href="/careers">Join us</a>
    <a href="mailto:hello@x.com">mail</a><footer>© 2019 X</footer></body></html>`;
  const s = analyzeHtml(html, "http://x.com/", 100, html.length);
  assert.ok(s.titleIsGeneric);
  assert.ok(!s.hasViewport);
  assert.ok(!s.https);
  assert.equal(s.copyrightYear, 2019);
  assert.equal(s.pdfMenu, "http://x.com/menu.pdf");
  assert.ok(s.oldBuilder);
  assert.equal(s.careers, "http://x.com/careers");
  assert.equal(s.email, "hello@x.com");
  assert.equal(s.booking, null);
});

test("every reason keeps a source; Gemini reasons without a real fact are dropped", () => {
  const f = parseBrief("bakeries in Denver with slow websites");
  const c: Candidate = {
    id: "n/1", name: "Larkspur Bakery", type: "Bakeries", city: "Denver", website: "https://larkspurbakery.com", verified: true,
    site: analyzeHtml("<title>Home</title>", "https://larkspurbakery.com/", 1, 1),
    speed: { performance: 30, lcpSeconds: 8.6, totalKb: 3000, biggestImage: null, screenshot: null, reportUrl: "https://pagespeed.web.dev/x", testedAt: new Date().toISOString() },
  };
  const lead = toLead(c, f, null);
  assert.ok(lead.signals.some((s) => s.key === "slow"));
  assert.ok(lead.reasons.every((r) => r.source.startsWith("http")));
  const [out] = applyGemini([lead], [{ id: "n/1", score: 95, why: "Slow site.", reasons: [{ fact: "speed", text: "Takes 8.6 s." }, { fact: "made-up", text: "Invented." }] }]);
  assert.equal(out.scoredBy, "gemini");
  assert.equal(out.reasons.length, 1);
  assert.equal(out.reasons[0].source, "https://pagespeed.web.dev/x");
  const [none] = applyGemini([lead], [{ id: "n/1", score: 99, why: "x", reasons: [{ fact: "nope", text: "y" }] }]);
  assert.equal(none.scoredBy, "code", "a ranking with no sourced reason is ignored");
});

test("arches: 80+ three, 65-79 two, below one", () => {
  assert.equal(strengthLevel(92), 3);
  assert.equal(strengthLevel(80), 3);
  assert.equal(strengthLevel(70), 2);
  assert.equal(strengthLevel(64), 1);
});

test("private and internal addresses are never fetched", async () => {
  for (const u of ["http://localhost/", "http://127.0.0.1/", "http://10.0.0.5/", "http://169.254.169.254/latest", "http://192.168.1.1/", "ftp://x.com/", "http://x.com:8080/"]) {
    await assert.rejects(assertPublicUrl(u), u);
  }
  assert.equal(normalizeWebsite("larkspurbakery.com"), "http://larkspurbakery.com/");
  assert.equal(normalizeWebsite("not a site"), null);
});

test("template drafts have no exclamation marks and no names", () => {
  const d = templateDraft({ name: "Larkspur Bakery", facts: [{ key: "speed", text: "Takes 8.6 s to load on a phone", source: "x", checkedAt: "" }] }, null, "friendly");
  assert.ok(!d.body.includes("!"));
  assert.match(d.body, /^Hi there, your site takes about 9 seconds/);
});
