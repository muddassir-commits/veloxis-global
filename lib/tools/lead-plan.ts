// Tool 3: Lead Generation Plan Builder (/tools/lead-generation-plan). Server-only.
// Business (read from the website when given, corrected by the visitor), city, country, monthly ad budget and
// main goal in; a rule-based channel plan out: which channels in what order, a suggested starting budget split
// (clearly NOT a benchmark), a 30-day week-by-week action list, ad copy drafts and a Fix Kit item (what + why with
// official sources, click-by-click steps, a detailed AI prompt) for every channel. No paid AI API, no invented
// numbers: the only figures shown are the visitor's own budget and the percentages of our suggested split.
import { buildBusinessProfile, profileLines, cleanText, type BusinessProfile } from './businessProfile';
import { ToolError, normaliseUrl, tryFetch } from './safeFetch';
import { fill } from '../fix-kit/render';
import { leadPlanTemplates } from '../fix-kit/templates/lead-generation-plan';
import type { FixSource } from '../fix-kit/types';
import { GOALS, TIER_LABEL, countryOf, money, tierFor, type Goal, type PlanCountry, type Tier } from './lead-plan-data';

export { GOALS, PLAN_COUNTRIES, TIER_LABEL } from './lead-plan-data';

export const TOOL_SLUG = 'lead-generation-plan';
export const TOOL_NAME = 'Lead Generation Plan Builder';

export type ChannelId = 'gbp' | 'reviews' | 'directories' | 'whatsapp' | 'landing' | 'meta-ctwa' | 'meta-lead' | 'meta-sales' | 'google-search';

export interface PlanChannel {
  id: ChannelId;
  order: number;
  paid: boolean;
  title: string;
  what: string;
  why: string;
  sources: FixSource[];
  steps: string[];
  prompt: string;
  /** Suggested monthly amount for paid channels, e.g. "₹12,000 (60%)". */
  budget?: string;
}

export interface SplitRow {
  label: string;
  percent: number;
  amount: string;
  note: string;
}

export interface PlanWeek {
  week: number;
  title: string;
  actions: string[];
}

export interface AdCopyMeta {
  kind: 'meta';
  channel: ChannelId;
  title: string;
  drafts: { primaryText: string; headline: string; cta: string }[];
}
export interface AdCopyGoogle {
  kind: 'google';
  channel: ChannelId;
  title: string;
  headlines: string[];
  descriptions: string[];
  keywords: string[];
}
export type AdCopy = AdCopyMeta | AdCopyGoogle;

export interface PlanResult {
  tool: typeof TOOL_SLUG;
  profile: BusinessProfile;
  /** What the visitor said they sell first (or what we derived from the business type). */
  offer: string;
  url: string | null;
  /** true when the website was read; false when no URL was given or it could not be read. */
  siteRead: boolean;
  siteNote: string;
  country: PlanCountry;
  countryLabel: string;
  budget: number;
  budgetLabel: string;
  tier: Tier;
  tierLabel: string;
  goal: Goal;
  goalLabel: string;
  /** "WhatsApp chats", for sentences like "more WhatsApp chats". */
  goalShort: string;
  channels: PlanChannel[];
  split: SplitRow[];
  weeks: PlanWeek[];
  adCopy: AdCopy[];
  checkedAt: string;
}

export interface PlanInput {
  url?: string;
  businessType?: string;
  businessName?: string;
  about?: string;
  offer?: string;
  city?: string;
  country?: string;
  budget?: unknown;
  goal?: string;
}

/** Field the visitor must fill before a plan can be built (the site did not tell us). */
export class NeedsInput extends ToolError {
  fields: ('businessType' | 'city')[];
  constructor(message: string, fields: ('businessType' | 'city')[]) {
    super(message);
    this.fields = fields;
  }
}

// ---------- per business type wording (plain, no claims) ----------
const TYPE_WORDS: Record<string, { offer: string; ask: string; leadCta: string; searchWord: string }> = {
  ecommerce: { offer: 'our products', ask: 'See the range', leadCta: 'Shop now', searchWord: 'buy online' },
  clinic: { offer: 'a consultation', ask: 'Book a consultation', leadCta: 'Book now', searchWord: 'clinic' },
  'real-estate': { offer: 'homes and property', ask: 'Book a site visit', leadCta: 'Get quote', searchWord: 'property' },
  'local-service': { offer: 'our service', ask: 'Get a quote', leadCta: 'Get quote', searchWord: 'service' },
  coaching: { offer: 'our courses', ask: 'Ask about the next batch', leadCta: 'Sign up', searchWord: 'classes' },
  restaurant: { offer: 'our food', ask: 'Order or book a table', leadCta: 'Book now', searchWord: 'restaurant' },
  agency: { offer: 'our services', ask: 'Book a call', leadCta: 'Get quote', searchWord: 'services' },
  other: { offer: 'what we offer', ask: 'Ask us', leadCta: 'Learn more', searchWord: '' },
};
const wordsFor = (t: string) => TYPE_WORDS[t] ?? TYPE_WORDS.other;

/** "Glow Skin Clinic" from "Glow Skin Clinic | Best Dermatologist in Pune" style names. */
function shortName(name: string): string {
  return name.split(/\s[|\-–—:·]\s/)[0].trim().slice(0, 60) || name;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- channel choice (the rules) ----------
const PRIMARY: Record<Goal, ChannelId> = {
  whatsapp: 'meta-ctwa',
  form: 'meta-lead',
  calls: 'google-search',
  visits: 'google-search',
  sales: 'meta-sales',
};
const SECONDARY: Record<Goal, ChannelId> = {
  whatsapp: 'google-search',
  form: 'google-search',
  calls: 'meta-ctwa',
  visits: 'meta-ctwa',
  sales: 'google-search',
};
const SPLIT: Record<Exclude<Tier, 'free'>, number[]> = {
  starter: [100],
  growing: [65, 35],
  scaling: [55, 30, 15],
};

function chooseChannels(type: string, goal: Goal, tier: Tier, hasSite: boolean): { free: ChannelId[]; paid: ChannelId[] } {
  const online = type === 'ecommerce' && goal === 'sales';
  const free: ChannelId[] = online ? ['landing', 'whatsapp'] : ['gbp', 'whatsapp', 'reviews'];
  // A landing page matters as soon as money goes into ads, or when there is no website at all.
  if (!online && (tier !== 'free' || !hasSite)) free.push('landing');
  if (!online) free.push('directories');
  if (tier === 'free') return { free, paid: [] };
  const paid: ChannelId[] = [PRIMARY[goal]];
  if (tier !== 'starter') paid.push(SECONDARY[goal]);
  return { free, paid };
}

// ---------- the AI prompt (ROLE / CONTEXT / TASK / CONSTRAINTS / OUTPUT FORMAT) ----------
function sharedConstraints(india: boolean): string[] {
  return [
    'Fit every answer to my business (above): what I sell, the words my customers use, my city and my goal. If any business detail looks wrong or is missing, ask me before going on.',
    'Do not guess. If you need something you do not know (my offer, prices, opening hours, which platform my website runs on, what my competitors do), first list the exact questions, then stop and wait for my answers.',
    'I am not technical. Write click-by-click steps with the exact menu names, and explain any term in one short line.',
    'Use only current, official Google, Meta and WhatsApp features. If a menu name may have changed recently, say so and tell me what to look for instead.',
    'Do not invent numbers, benchmarks, costs per lead or expected results. If you mention a figure, name its source; otherwise show me how to measure my own.',
    india
      ? 'I am in India: use ₹ for money, Indian mobile numbers in +91 format, and remember most customers reach businesses on WhatsApp and on mobile data. Follow TRAI rules for calls and SMS and the WhatsApp Business Policy (no bulk or cold messages).'
      : 'Follow the advertising, privacy and messaging rules of my country, and the WhatsApp Business Policy (no bulk or cold messages).',
    'Never ask me to paste passwords, API secrets or access tokens into this chat.',
  ];
}
const SHARED_OUTPUT = [
  'First, the questions you need answered (if any). Then stop until I reply.',
  'Then numbered steps, one action per step, with the ready-to-paste text in code blocks.',
  'A final "Test and verify" step that tells me how to confirm it works.',
  'A short list of common mistakes to avoid.',
];

function buildPrompt(
  tpl: (typeof leadPlanTemplates)[number],
  vars: Record<string, string>,
  context: string[],
  india: boolean,
): string {
  const constraints = [...(tpl.prompt.constraints ?? []).map((c) => fill(c, vars)), ...sharedConstraints(india)];
  const output = [...SHARED_OUTPUT.slice(0, 2), ...(tpl.prompt.output ?? []).map((o) => fill(o, vars)), ...SHARED_OUTPUT.slice(2)];
  return [
    'ROLE',
    `You are ${fill(tpl.prompt.role, vars)}. You explain things simply to small business owners.`,
    '',
    'CONTEXT',
    ...context.map((l) => `- ${l}`),
    `- The step I am working on now: ${fill(typeof tpl.title === 'string' ? tpl.title : '', vars)}`,
    '',
    'TASK',
    fill(tpl.prompt.task, vars),
    '',
    'CONSTRAINTS',
    ...constraints.map((c) => `- ${c}`),
    '',
    'OUTPUT FORMAT',
    ...output.map((o, i) => `${i + 1}. ${o}`),
    `   For the test step: ${fill(tpl.prompt.verify, vars)}`,
  ].join('\n');
}

// ---------- ad copy drafts (templated from the profile; placeholders where only the owner knows) ----------
const PROOF = '[add one real proof you can show: years open, a Google rating, a photo of real work]';

function metaCopy(id: ChannelId, n: string, offer: string, city: string, w: (typeof TYPE_WORDS)[string]): AdCopyMeta {
  const where = city ? ` in ${city}` : '';
  if (id === 'meta-ctwa') {
    return {
      kind: 'meta', channel: id, title: 'Click-to-WhatsApp ad drafts',
      drafts: [
        { primaryText: `Looking for ${offer}${where}? Message ${n} on WhatsApp and ask anything: what you need, timings, and how it works. A real person replies. ${PROOF}`, headline: `Chat with ${n} on WhatsApp`, cta: 'Send WhatsApp message' },
        { primaryText: `Questions about ${offer}? Skip the forms. Tap below, send us a WhatsApp message, and our team${where} will get back to you with clear answers.`, headline: `${cap(offer)}${where}`.slice(0, 60), cta: 'Send WhatsApp message' },
        { primaryText: `${n}${where}. ${w.ask} on WhatsApp in one tap. Tell us what you need and your area, and we will reply with the next step. ${PROOF}`, headline: `${w.ask} on WhatsApp`, cta: 'Send WhatsApp message' },
      ],
    };
  }
  if (id === 'meta-lead') {
    return {
      kind: 'meta', channel: id, title: 'Lead ad (Instant Form) drafts',
      drafts: [
        { primaryText: `Planning ${offer}${where}? Leave your name and number and ${n} will call you back to understand what you need. ${PROOF}`, headline: `${w.ask}: ${n}`.slice(0, 60), cta: w.leadCta },
        { primaryText: `Not sure where to start with ${offer}? Answer two quick questions and our team${where} will call you with the options that fit you.`, headline: `${cap(offer)}${where}`.slice(0, 60), cta: w.leadCta },
        { primaryText: `${n}${where}. Tell us what you need in under a minute, right here on Facebook or Instagram. We call back every enquiry. ${PROOF}`, headline: 'Get a call back', cta: w.leadCta },
      ],
    };
  }
  return {
    kind: 'meta', channel: id, title: 'Sales ad drafts',
    drafts: [
      { primaryText: `${cap(offer)} from ${n}. [one line on what makes your product different, that you can prove] Order online and get it delivered. ${PROOF}`, headline: `Shop ${n}`, cta: 'Shop now' },
      { primaryText: `Made for [who it is for]. ${cap(offer)} by ${n}: [main benefit in plain words]. See the full range on our website.`, headline: `${cap(offer)}`.slice(0, 60), cta: 'Shop now' },
      { primaryText: `Have a question before you buy? Message us on WhatsApp from our website. ${n}: ${offer}, delivered. [delivery areas and return policy, as they really are]`, headline: 'See the range', cta: 'Shop now' },
    ],
  };
}

function googleCopy(n: string, offer: string, city: string, goal: Goal, w: (typeof TYPE_WORDS)[string]): AdCopyGoogle {
  const o = cap(offer.replace(/^(our|a|an)\s+/i, ''));
  const H = [
    n,
    city ? `${o} in ${city}` : o,
    city ? `${o} ${city}` : `${o} Near You`,
    w.ask,
    goal === 'calls' ? 'Call Us Today' : goal === 'sales' ? 'Order Online Today' : 'WhatsApp Us Today',
    city ? `Serving ${city} and Nearby` : 'Talk to Our Team',
    'Talk to Our Team',
    `Visit ${n}`,
    'Clear Answers, Quick Reply',
    'Ask Us on WhatsApp',
  ];
  const D = [
    `${n}: ${offer}${city ? ` in ${city}` : ''}. ${w.ask} today.`,
    `Tell us what you need and we will reply with clear next steps. ${goal === 'calls' ? 'Call now.' : 'Message us now.'}`,
    `Questions first? Call or WhatsApp ${n}. A real person replies.`,
    '[Add one real proof: years open, Google rating or a result you can show.]',
  ];
  const kwBase = offer.replace(/^(our|a|an)\s+/i, '').toLowerCase();
  const kw = [kwBase, city ? `${kwBase} ${city.toLowerCase()}` : '', city ? `${kwBase} near me` : '', w.searchWord && city ? `${w.searchWord} in ${city.toLowerCase()}` : '', `best ${kwBase}${city ? ` in ${city.toLowerCase()}` : ''}`].filter(Boolean);
  return {
    kind: 'google', channel: 'google-search', title: 'Google Search ad drafts (responsive search ad)',
    headlines: [...new Set(H.map((h) => h.trim()).filter((h) => h && h.length <= 30))].slice(0, 15),
    descriptions: D.filter((d) => d.length <= 90),
    keywords: [...new Set(kw)].map((k) => `"${k}"`),
  };
}

// ---------- 30-day plan ----------
const CHANNEL_LABEL: Record<ChannelId, string> = {
  gbp: 'Google Business Profile', reviews: 'reviews and referrals', directories: 'local directories', whatsapp: 'WhatsApp Business',
  landing: 'landing page', 'meta-ctwa': 'Meta click-to-WhatsApp ads', 'meta-lead': 'Meta lead ads', 'meta-sales': 'Meta sales ads', 'google-search': 'Google Search ads',
};

function buildWeeks(free: ChannelId[], paid: ChannelId[], n: string, place: string, goalLabel: string, has: (id: ChannelId) => boolean): PlanWeek[] {
  const label = CHANNEL_LABEL;
  const w1 = [
    'Start a simple lead sheet (Google Sheets): date, name, phone, channel it came from, what they asked, result. Every enquiry goes in, from day 1.',
    ...(has('whatsapp') ? [`Install WhatsApp Business for ${n}: profile, greeting message, away message, 5 quick replies and labels.`] : []),
    ...(has('gbp') ? [`Claim or create the Google Business Profile for ${n} and request verification (it can take a few days, so start now).`] : []),
    ...(has('landing') ? ['Build or fix one landing page for your main offer, with WhatsApp and call buttons above the fold.'] : []),
    'Check your website’s tracking and forms with the free Lead Leak Checker before you spend on ads.',
  ];
  const w2 = [
    ...(has('gbp') ? ['Finish the Business Profile once verified: description, services or products, 10+ real photos, first weekly post.'] : []),
    ...(has('reviews') ? ['Start the review routine: ask every happy customer the same day, by WhatsApp, with your review link.'] : []),
    ...(paid[0] ? [`Launch ${label[paid[0]]} with the drafts from this plan. Leave it running without edits for the first few days.`] : ['Post on your own Instagram/Facebook twice this week (real work, real customers with permission) with your WhatsApp link.']),
    `Answer every enquiry within minutes during working hours and log it in the sheet.`,
  ];
  const w3 = [
    ...(has('directories') ? [`List ${n} on Bing Places, Apple Business Connect and 2-3 directories your customers use, with the same name, phone and website.`] : []),
    ...(paid[1] ? [`Launch ${label[paid[1]]} with the drafts from this plan.`] : []),
    ...(paid.includes('google-search') ? ['Open the Search terms report and add irrelevant searches as negative keywords.'] : []),
    ...(paid.some((p) => p.startsWith('meta')) ? ['In Meta Ads Manager, compare ads: keep the ones bringing genuine enquiries, pause the clear losers, add one new creative.'] : []),
    'Follow up every open lead once (next day) and once more a few days later, then stop.',
    ...(free.includes('reviews') ? ['Ask 2-3 past happy customers for a referral using your /refer quick reply.'] : []),
  ];
  const w4 = [
    `Count your ${goalLabel} from the sheet, per channel. Mark which were genuine (real need, reachable, in your area).`,
    ...(paid.length ? ['Work out your own cost per genuine lead for each paid channel: money spent ÷ genuine leads. Use your numbers, not anyone’s average.', 'Move next month’s budget towards the channel with the lower cost per genuine lead; pause what brought none.'] : ['If the free channels are bringing enquiries you can handle, plan a small paid test on one channel next month.']),
    `Write down what customers in ${place} asked most, and add those answers to your website, profile and quick replies.`,
    'Run this tool again with next month’s budget to get an updated plan.',
  ];
  return [
    { week: 1, title: 'Week 1: set up the basics', actions: w1 },
    { week: 2, title: paid[0] ? 'Week 2: finish the profile and launch the first channel' : 'Week 2: finish the profile and start asking', actions: w2 },
    { week: 3, title: 'Week 3: add the next channel and follow up', actions: w3 },
    { week: 4, title: 'Week 4: measure and decide', actions: w4 },
  ];
}

// ---------- main ----------
async function readProfile(url: string, visitor: PlanInput): Promise<{ profile: BusinessProfile; siteRead: boolean; note: string; cleanUrl: string | null }> {
  const v = { businessType: visitor.businessType, city: visitor.city, businessName: visitor.businessName, about: visitor.about };
  if (!url.trim()) return { profile: buildBusinessProfile(null, '', v), siteRead: false, note: 'No website given: the plan uses the details you typed.', cleanUrl: null };
  const u = normaliseUrl(url); // throws a plain ToolError for bad or private addresses
  const host = u.hostname.replace(/^www\./, '');
  const page = await tryFetch(u, { timeoutMs: 8000 });
  const html = page && /html/i.test(String(page.headers['content-type'] || '')) ? page.body : page && /<html/i.test(page.body.slice(0, 3000)) ? page.body : null;
  return {
    profile: buildBusinessProfile(html, host, v),
    siteRead: !!html,
    note: html ? `We read ${host} to understand the business. Correct anything that is wrong.` : `We couldn’t read ${host} just now, so the plan uses the details you typed.`,
    cleanUrl: page?.url ?? u.toString(),
  };
}

export async function buildLeadPlan(input: PlanInput): Promise<PlanResult> {
  const goal = (GOALS.find((g) => g.value === input.goal)?.value ?? '') as Goal | '';
  if (!goal) throw new ToolError('Choose your main goal.');
  const c = countryOf(input.country);
  const rawBudget = Number(String(input.budget ?? '0').replace(/[^\d.]/g, '') || 0);
  if (!Number.isFinite(rawBudget) || rawBudget < 0 || rawBudget > 1e9) throw new ToolError('Enter your monthly ad budget as a number (0 is fine).');
  const budget = Math.round(rawBudget);

  const { profile, siteRead, note, cleanUrl } = await readProfile(String(input.url ?? '').slice(0, 500), input);
  const missing: ('businessType' | 'city')[] = [];
  if (!profile.type) missing.push('businessType');
  if (!profile.city) missing.push('city');
  if (missing.length) {
    const what = missing.map((m) => (m === 'city' ? 'your city' : 'your business type')).join(' and ');
    throw new NeedsInput(siteRead ? `We read the website but couldn’t tell ${what}. Please choose it and try again.` : `Please add ${what}.`, missing);
  }

  const tier = tierFor(budget, c.value);
  const goalInfo = GOALS.find((g) => g.value === goal)!;
  const w = wordsFor(profile.type);
  const offer = cleanText(input.offer, 60) || w.offer;
  const named = profile.fromWebsite || !!cleanText(input.businessName, 100);
  const n = named ? shortName(profile.name) : 'your business';
  if (!named) profile.name = 'Your business (name not given)';
  const city = profile.city;
  const place = c.value === 'other' ? city : `${city}, ${c.label}`;
  const india = c.value === 'in';
  const checkedAt = new Date().toISOString();
  const date = new Date(checkedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

  const { free, paid } = chooseChannels(profile.type, goal, tier, !!cleanUrl);
  const shares = tier === 'free' ? [] : SPLIT[tier];
  const paidBudget = (i: number) => (budget * shares[i]) / 100;

  const context = [
    ...profileLines(profile).map((l) =>
      !named && l.startsWith('Business name') ? 'Business name: not given (ask me)' : !siteRead && !profile.about && l.startsWith('What it offers') ? 'What it offers: not given (ask me)' : l,
    ),
    `Main product or service to promote first: ${offer}`,
    `Website: ${cleanUrl ?? 'none yet'}`,
    `Country: ${c.label}`,
    `Main goal: more ${goalInfo.short} (I want people to ${goalInfo.action})`,
    `Monthly ad budget: ${budget ? money(budget, c.value) : 'none (free methods only)'}`,
    `I made this plan with the free ${TOOL_NAME} by Veloxis Global on ${date}. Channel order for my plan: ${[...free, ...paid].map((id) => CHANNEL_LABEL[id]).join(', then ')}.`,
  ];

  const order: ChannelId[] = [];
  // Free basics first, but WhatsApp before ads and the landing page before paid traffic.
  for (const id of free) order.push(id);
  for (const id of paid) order.push(id);

  const channels: PlanChannel[] = order.map((id, i) => {
    const tpl = leadPlanTemplates.find((t) => t.id === id)!;
    const pIdx = paid.indexOf(id);
    const channelBudget = pIdx >= 0 ? `${money(paidBudget(pIdx), c.value)} a month (${shares[pIdx]}% of your budget, a starting suggestion)` : '';
    const vars: Record<string, string> = {
      name: n,
      nameEncoded: encodeURIComponent(n === 'your business' ? 'there' : n),
      typeLabel: (profile.typeLabel || 'business').toLowerCase(),
      city,
      place,
      about: profile.about || offer,
      goalLabel: goalInfo.short,
      goalAction: goalInfo.action,
      budgetLine: budget ? money(budget, c.value) : 'no ad budget',
      channelBudget,
      url: cleanUrl ?? 'no website yet',
      urlNote: cleanUrl ? ` (${cleanUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')})` : ' (if you have one)',
      siteOrNew: cleanUrl ? cleanUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : 'a new page (a simple one-page site is enough)',
      headlineExample: `${cap(offer.replace(/^(our|a|an)\s+/i, ''))} in ${city}`,
      keywordExample: `${offer.replace(/^(our|a|an)\s+/i, '').toLowerCase()} ${city.toLowerCase()}`,
      date,
      cta: w.ask,
    };
    const title = fill(typeof tpl.title === 'string' ? tpl.title : '', vars);
    return {
      id,
      order: i + 1,
      paid: pIdx >= 0,
      title,
      what: fill(typeof tpl.problem === 'string' ? tpl.problem : '', vars),
      why: fill(tpl.why, vars),
      sources: tpl.sources,
      steps: tpl.steps.default.map((s) => fill(s, vars)),
      prompt: buildPrompt(tpl, vars, context, india),
      budget: pIdx >= 0 ? `${money(paidBudget(pIdx), c.value)} (${shares[pIdx]}%)` : undefined,
    };
  });

  const chLabel = (id: ChannelId) => channels.find((x) => x.id === id)!.title.split(':')[0];
  const split: SplitRow[] = paid.map((id, i) => ({
    label: chLabel(id),
    percent: shares[i],
    amount: money(paidBudget(i), c.value),
    note: i === 0 ? 'Main channel for your goal: most of the money goes here first.' : 'Second channel, to compare against the first with your own numbers.',
  }));
  if (tier === 'scaling') {
    split.push({
      label: 'Test reserve',
      percent: shares[2],
      amount: money(paidBudget(2), c.value),
      note: 'Hold back for new creatives or retargeting in whichever channel brings cheaper genuine leads after 2-3 weeks.',
    });
  }

  const adCopy: AdCopy[] = [];
  for (const id of paid) {
    if (id === 'google-search') adCopy.push(googleCopy(n === 'your business' ? 'Our Team' : n, offer, city, goal, w));
    else adCopy.push(metaCopy(id, n === 'your business' ? 'our team' : n, offer, city, w));
  }
  // Free plan: still give drafts for the main channel, to use when the owner is ready.
  if (!paid.length) {
    const first = PRIMARY[goal];
    adCopy.push(first === 'google-search' ? googleCopy(n === 'your business' ? 'Our Team' : n, offer, city, goal, w) : metaCopy(first, n === 'your business' ? 'our team' : n, offer, city, w));
  }

  return {
    tool: TOOL_SLUG,
    profile,
    offer,
    url: cleanUrl,
    siteRead,
    siteNote: note,
    country: c.value,
    countryLabel: c.label,
    budget,
    budgetLabel: budget ? `${money(budget, c.value)} a month` : `${c.symbol}0: free methods only`,
    tier,
    tierLabel: TIER_LABEL[tier],
    goal,
    goalLabel: goalInfo.label,
    goalShort: goalInfo.short,
    channels,
    split,
    weeks: buildWeeks(free, paid, n, place, goalInfo.short, (id) => order.includes(id)),
    adCopy,
    checkedAt,
  };
}
