// The three pinned notes on a website check, worked out by code from the live tests.
import type { CheckNote } from "./types";
import type { SiteFacts } from "./sources/website";
import type { SpeedFacts } from "./sources/pagespeed";

export function notesFor(site: SiteFacts, speed: SpeedFacts | null): CheckNote[] {
  const notes: CheckNote[] = [];
  const host = new URL(site.finalUrl).hostname.replace(/^www\./, "");
  if (speed?.biggestImage && speed.biggestImage.kb > 400) {
    const mb = (speed.biggestImage.kb / 1024).toFixed(1);
    notes.push({ title: `This image is ${mb} MB`, text: `It makes up much of the ${speed.lcpSeconds ?? "slow"}-second load on phones. A compressed copy would be about ${Math.max(80, speed.biggestImage.kb - speed.biggestImage.savingsKb)} KB and look the same.`, x: 62, y: 34 });
  } else if (speed?.lcpSeconds && speed.lcpSeconds > 3) {
    notes.push({ title: `Takes ${speed.lcpSeconds} seconds on a phone`, text: "Most visitors leave a page that takes more than 3 seconds. Smaller images and fewer scripts usually fix most of it.", x: 50, y: 40 });
  }
  if (site.titleIsGeneric) notes.push({ title: "No page title for Google", text: `Search results show "${site.title || host}" instead of the business name and city. It takes five minutes to fix.`, x: 22, y: 7 });
  if (!site.hasViewport) notes.push({ title: "Not set up for phones", text: "The page has no mobile layout, so phones show a shrunken desktop page that people have to pinch and zoom.", x: 50, y: 20 });
  if (site.pdfMenu) notes.push({ title: "The menu is a PDF", text: "PDFs are slow to open and hard to read on a phone, and Google can't show the dishes in search. A simple menu page fixes both.", x: 55, y: 70 });
  if (!site.https) notes.push({ title: "Marked \"not secure\"", text: "The site has no HTTPS, so browsers warn visitors. Most hosts turn it on for free.", x: 30, y: 4 });
  if (!site.booking && !site.ordering) notes.push({ title: "No way to book or order online", text: "Visitors who are ready to buy have to call. An online booking or ordering button catches them while they're on the page.", x: 50, y: 82 });
  if (site.copyrightYear && new Date().getFullYear() - site.copyrightYear >= 2) notes.push({ title: `The footer still says ${site.copyrightYear}`, text: "It makes the business look closed or out of date. Updating it takes a minute.", x: 50, y: 95 });
  return notes.slice(0, 3);
}
