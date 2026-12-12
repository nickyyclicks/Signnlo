import { Suspense } from "react";
import { LeadDetail } from "@/components/LeadDetail";

export const metadata = { title: "Lead" };

export default function LeadPage() {
  return <main className="app__main"><Suspense><LeadDetail /></Suspense></main>;
}
