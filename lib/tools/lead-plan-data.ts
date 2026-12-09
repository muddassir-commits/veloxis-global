// Lead Generation Plan Builder choices, shared by the page (client) and the plan builder (server).
// Pure data, no imports. Budget bands are OUR rule for how many paid channels to run at once
// (a small budget split across many channels makes each one slow to learn); they are not benchmarks.

export const GOALS = [
  { value: 'calls', label: 'Phone calls', short: 'phone calls', action: 'call' },
  { value: 'whatsapp', label: 'WhatsApp chats', short: 'WhatsApp chats', action: 'start a WhatsApp chat' },
  { value: 'form', label: 'Form leads (enquiries)', short: 'form enquiries', action: 'send an enquiry through a form' },
  { value: 'visits', label: 'Store, clinic or site visits', short: 'visits', action: 'visit in person' },
  { value: 'sales', label: 'Online sales', short: 'online sales', action: 'buy online' },
] as const;
export type Goal = (typeof GOALS)[number]['value'];

export const PLAN_COUNTRIES = [
  { value: 'in', label: 'India', currency: 'INR', symbol: '₹', pdf: 'Rs ', bands: [15000, 50000] },
  { value: 'ae', label: 'United Arab Emirates', currency: 'AED', symbol: 'AED ', pdf: 'AED ', bands: [750, 2500] },
  { value: 'gb', label: 'United Kingdom', currency: 'GBP', symbol: '£', pdf: 'GBP ', bands: [150, 500] },
  { value: 'us', label: 'United States', currency: 'USD', symbol: '$', pdf: 'USD ', bands: [200, 600] },
  { value: 'other', label: 'Other country (amounts in US$)', currency: 'USD', symbol: '$', pdf: 'USD ', bands: [200, 600] },
] as const;
export type PlanCountry = (typeof PLAN_COUNTRIES)[number]['value'];

export type Tier = 'free' | 'starter' | 'growing' | 'scaling';
export const TIER_LABEL: Record<Tier, string> = {
  free: 'Free methods only',
  starter: 'Small budget: one paid channel',
  growing: 'Medium budget: two paid channels',
  scaling: 'Larger budget: two paid channels plus a test reserve',
};

export function countryOf(v: unknown) {
  return PLAN_COUNTRIES.find((c) => c.value === v) ?? PLAN_COUNTRIES[0];
}

export function tierFor(budget: number, country: unknown): Tier {
  const [a, b] = countryOf(country).bands;
  if (!budget || budget <= 0) return 'free';
  if (budget < a) return 'starter';
  if (budget < b) return 'growing';
  return 'scaling';
}

export function money(n: number, country: unknown, forPdf = false): string {
  const c = countryOf(country);
  const s = Math.round(n).toLocaleString(c.value === 'in' ? 'en-IN' : 'en-US');
  return `${forPdf ? c.pdf : c.symbol}${s}`;
}
