export type PlanId = "starter" | "pro" | "studio";
export type Interval = "month" | "year";

export interface Plan {
  id: PlanId;
  name: string;
  monthly: number;
  yearly: number;
  seats: number;
  searchesPerDay: number;
  draftsPerDay: number;
  checksPerMonth: number | null; // null = unlimited (fair use)
  scouts: number;
  leads: number | null; // null = unlimited
  csv: boolean;
  ownGeminiKey: boolean;
  features: string[];
}

export const PLANS: Record<PlanId, Plan> = {
  starter: {
    id: "starter", name: "Starter", monthly: 7, yearly: 70, seats: 1,
    searchesPerDay: 3, draftsPerDay: 10, checksPerMonth: 5, scouts: 3, leads: 50, csv: false, ownGeminiKey: false,
    features: ["3 searches a day, about 20 businesses each", "10 message drafts a day", "5 website checks a month"],
  },
  pro: {
    id: "pro", name: "Pro", monthly: 19, yearly: 190, seats: 1,
    searchesPerDay: 10, draftsPerDay: 30, checksPerMonth: 30, scouts: 10, leads: null, csv: true, ownGeminiKey: false,
    features: ["10 searches a day", "30 message drafts a day", "30 website checks a month with your logo", "10 saved scouts, CSV export"],
  },
  studio: {
    id: "studio", name: "Studio", monthly: 39, yearly: 390, seats: 3,
    searchesPerDay: 25, draftsPerDay: 75, checksPerMonth: null, scouts: 25, leads: null, csv: true, ownGeminiKey: true,
    features: ["3 seats, shared scouts and pipeline", "25 searches a day, shared", "Unlimited checks with your logo and colors", "Add your own free Gemini key for more"],
  },
};

export const planList = [PLANS.starter, PLANS.pro, PLANS.studio];

export function priceFor(plan: PlanId, interval: Interval) {
  return interval === "year" ? PLANS[plan].yearly : PLANS[plan].monthly;
}
