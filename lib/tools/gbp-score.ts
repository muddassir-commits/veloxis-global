// Google Business Profile Score (/tools/gbp-checklist). There is no Places API key, so the tool never reads the
// profile itself: the visitor answers a guided checklist about their own profile, and (optionally) we compare the
// name, phone and city on their website with what they type from the profile (NAP check).
// Pure functions, no network: runs in the browser and again on the server for the emailed PDF.
import { fill } from '../fix-kit/render';
import { gbpScoreTemplates } from '../fix-kit/templates/gbp-checklist';
import type { FixItem } from '../fix-kit/types';
import { cleanBusinessType, cleanText, labelFor } from './businessProfile';
import { GROUPS, ITEMS, type Answer, type Answers, type GbpItem, type GroupId } from './gbp-score-data';

export const TOOL_SLUG = 'gbp-checklist';
export const TOOL_NAME = 'Google Business Profile Score';

/** What the visitor confirmed about the business (from their website, then corrected by them). */
export interface GbpProfile {
  businessName: string;
  businessType: string;
  about: string;
  city: string;
  phone: string;
  website: string;
}

/** Name, phone and city found on the website, for the NAP check. */
export interface SiteNap {
  name: string;
  phones: string[];
  city: string;
}

/** What the visitor typed from their Google profile, for the NAP check. */
export interface ProfileNap {
  name: string;
  phone: string;
  city: string;
}

export type NapStatus = 'match' | 'mismatch' | 'missing';
export interface NapRow {
  field: 'Name' | 'Phone' | 'City';
  site: string;
  google: string;
  status: NapStatus;
  note: string;
}
export interface NapResult {
  rows: NapRow[];
  /** Words in the Google name that look like added keywords (city, "best", service words). */
  nameWords: string[];
}

export interface ItemResult {
  item: GbpItem;
  answer: Answer | 'unanswered';
  status: 'pass' | 'fail' | 'warn' | 'na';
  /** Why we marked it, e.g. the NAP mismatch. */
  note?: string;
}
export interface GroupResult {
  id: GroupId;
  label: string;
  got: number;
  max: number;
  items: ItemResult[];
}
export interface GbpResult {
  score: number;
  counts: { pass: number; fail: number; warn: number; na: number };
  groups: GroupResult[];
  /** Failed and "not sure" items, biggest weight first (fails before not-sure). */
  fixesOrder: ItemResult[];
  nap: NapResult | null;
}

// ---------------- NAP check ----------------
const letters = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const LEGAL = /\b(pvt|private|ltd|limited|llp|inc|co|company|the|and|&)\b/gi;
const nameKey = (s: string) => letters(s.replace(LEGAL, ' '));
const digits10 = (s: string) => s.replace(/\D/g, '').slice(-10);
const STUFF_WORDS = /\b(best|top|no\.? ?1|number one|cheapest|cheap|affordable|near me|top rated|leading|famous|most trusted)\b/gi;

export function checkNap(site: SiteNap, google: ProfileNap, extraCities: string[] = []): NapResult {
  const rows: NapRow[] = [];
  const gName = cleanText(google.name, 120);
  const sName = cleanText(site.name, 120);
  if (!gName || !sName) {
    rows.push({ field: 'Name', site: sName || 'not found', google: gName || 'not typed', status: 'missing', note: 'Type the name exactly as it shows on Google, and read your website first.' });
  } else {
    const a = nameKey(gName);
    const b = nameKey(sName);
    const same = a === b || (a.length >= 4 && b.length >= 4 && (a.includes(b) || b.includes(a)));
    rows.push({
      field: 'Name',
      site: sName,
      google: gName,
      status: a === b ? 'match' : 'mismatch',
      note: a === b ? 'Same name.' : same ? 'Close, but not written the same way. Pick one version and use it everywhere.' : 'Different names. Your profile should use your real-world name, the same as on your website and signboard.',
    });
  }

  const gPhone = digits10(google.phone);
  const sPhones = site.phones.map(digits10).filter((p) => p.length === 10);
  if (gPhone.length !== 10 || !sPhones.length) {
    rows.push({ field: 'Phone', site: sPhones.join(', ') || 'not found', google: gPhone || 'not typed', status: 'missing', note: gPhone.length !== 10 ? 'Type the 10-digit number shown on your profile.' : 'We found no Indian mobile number on your home page. Add it to your website footer.' });
  } else {
    const ok = sPhones.includes(gPhone);
    rows.push({ field: 'Phone', site: sPhones.join(', '), google: gPhone, status: ok ? 'match' : 'mismatch', note: ok ? 'The profile number is on your website.' : 'The number on Google is not on your home page. Show the same number on both.' });
  }

  const gCity = cleanText(google.city, 60);
  const sCity = cleanText(site.city, 60);
  if (!gCity || !sCity) {
    rows.push({ field: 'City', site: sCity || 'not found', google: gCity || 'not typed', status: 'missing', note: !sCity ? 'We could not find your city on the home page. Add your area and city to the footer or contact page.' : 'Type the city shown in your profile address or service area.' });
  } else {
    const ok = letters(gCity) === letters(sCity) || letters(gCity).includes(letters(sCity)) || letters(sCity).includes(letters(gCity));
    rows.push({ field: 'City', site: sCity, google: gCity, status: ok ? 'match' : 'mismatch', note: ok ? 'Same city.' : 'Different cities. Check the address on your profile and website.' });
  }

  // Keyword-like words in the Google name that are not part of the real name on the website.
  const realKey = nameKey(sName);
  const cities = [gCity, sCity, ...extraCities].filter(Boolean).map((c) => c.toLowerCase());
  const words = new Set<string>();
  for (const m of gName.matchAll(STUFF_WORDS)) if (!realKey.includes(letters(m[0]))) words.add(m[0].trim());
  if (sName) {
    for (const c of cities) {
      const at = gName.toLowerCase().indexOf(c);
      if (at >= 0 && !sName.toLowerCase().includes(c)) words.add(gName.slice(at, at + c.length));
    }
  }
  return { rows, nameWords: [...words].slice(0, 5) };
}

// ---------------- score ----------------
export function scoreGbp(answers: Answers, nap: NapResult | null): GbpResult {
  const results: ItemResult[] = ITEMS.map((item) => {
    let answer: Answer | 'unanswered' = answers[item.id] ?? 'unanswered';
    if (answer === 'na' && !item.na) answer = 'unanswered';
    let note: string | undefined;
    // The NAP check overrides a "yes" it can disprove.
    if (nap && item.id === 'nap' && nap.rows.some((r) => r.status === 'mismatch')) {
      answer = 'no';
      note = `NAP check: ${nap.rows.filter((r) => r.status === 'mismatch').map((r) => `${r.field} differs (website: ${r.site}; Google: ${r.google})`).join('; ')}.`;
    }
    if (nap && item.id === 'name' && nap.nameWords.length) {
      answer = 'no';
      note = `The name on Google has words that look added: ${nap.nameWords.map((w) => `"${w}"`).join(', ')}.`;
    }
    const status: ItemResult['status'] = answer === 'yes' ? 'pass' : answer === 'na' ? 'na' : answer === 'no' ? 'fail' : 'warn';
    return { item, answer, status, note };
  });

  const groups: GroupResult[] = GROUPS.map((g) => {
    const items = results.filter((r) => r.item.group === g.id);
    const applies = items.filter((r) => r.status !== 'na');
    return { id: g.id, label: g.label, items, got: applies.filter((r) => r.status === 'pass').reduce((s, r) => s + r.item.weight, 0), max: applies.reduce((s, r) => s + r.item.weight, 0) };
  });
  const max = groups.reduce((s, g) => s + g.max, 0);
  const got = groups.reduce((s, g) => s + g.got, 0);
  const counts = { pass: 0, fail: 0, warn: 0, na: 0 };
  results.forEach((r) => counts[r.status]++);
  const fixesOrder = results
    .filter((r) => r.status === 'fail' || r.status === 'warn')
    .sort((a, b) => (a.status === 'fail' ? 0 : 1) - (b.status === 'fail' ? 0 : 1) || b.item.weight - a.item.weight);
  return { score: max ? Math.round((got / max) * 100) : 0, counts, groups, fixesOrder, nap };
}

// ---------------- Fix Kit ----------------
export function profileLinesFor(p: GbpProfile): string[] {
  const type = labelFor(cleanBusinessType(p.businessType));
  return [
    `Business name: ${p.businessName || 'not given (ask me)'}`,
    `What it offers: ${p.about || 'not given (ask me)'}`,
    `Business type: ${type || 'not given (ask me)'}`,
    `City / market: ${p.city ? `${p.city}, India` : 'India (city not given, ask me)'}`,
    `Phone on the profile: ${p.phone || 'not given'}`,
    `Website: ${p.website || 'no website given'}`,
  ];
}

const SHARED_CONSTRAINTS = [
  'Fit every answer to my business (above): what I sell, the words my customers use and my city. If any business detail looks wrong or is missing, ask me before going on.',
  'Do not guess. If you need something you do not know (my services, timings, what makes us different, my current profile text), first list the exact questions, then stop and wait for my answers.',
  'I am not technical. Write click-by-click steps with the exact menu names in my Google Business Profile (on Google Search, business.google.com or the Google Maps app), and explain any term in one short line.',
  'Use only current, official Google features. If a menu name may have changed recently, say so and tell me what to look for instead.',
  'Do not invent numbers, rankings, benchmarks or results. If you mention a figure, name its source (a Google help page).',
  'Never ask me to paste passwords or verification codes into this chat.',
];
const SHARED_OUTPUT = [
  'First, the questions you need answered (if any). Then stop until I reply.',
  'Then the ready-to-paste text in code blocks, and numbered steps, one action per step.',
  'A final "Test and verify" step that tells me how to confirm it worked.',
  'A short list of common mistakes to avoid, including anything that breaks Google’s guidelines.',
];

export function buildFixKit(r: GbpResult, p: GbpProfile, date: string): FixItem[] {
  const vars: Record<string, string> = {
    name: p.businessName || 'my business',
    typeLabel: labelFor(cleanBusinessType(p.businessType)) || 'business',
    city: p.city || 'my city',
    about: p.about || 'not given (ask me)',
    phone: p.phone || 'your number',
    website: p.website || 'https://yourwebsite.in',
    date,
    score: String(r.score),
  };
  const facts = [
    `Score: ${r.score}/100 (Veloxis Global’s own weighting of Google’s guidelines, not a Google score)`,
    `Answers: ${r.counts.pass} yes, ${r.counts.fail} no, ${r.counts.warn} not sure or unanswered, ${r.counts.na} not applicable`,
    ...(r.nap ? r.nap.rows.map((x) => `NAP check, ${x.field}: website "${x.site}" vs Google "${x.google}" = ${x.status}`) : []),
  ];
  const missing = r.fixesOrder.filter((x) => x.status === 'fail').map((x) => x.item.q.replace(/\?$/, ''));
  const items: FixItem[] = [];
  for (const res of r.fixesOrder) {
    const tpl = gbpScoreTemplates.find((t) => t.id === res.item.id);
    if (!tpl) continue;
    const status = res.status === 'fail' ? 'fail' : 'warn';
    const found = res.note ?? (res.answer === 'no' ? `You answered "No" to: ${res.item.q}` : res.answer === 'unsure' ? `You answered "Not sure" to: ${res.item.q}` : `Not answered yet: ${res.item.q}`);
    const v = { ...vars, found };
    const pick = (x: string | Partial<Record<'warn' | 'fail', string>>) => (typeof x === 'string' ? x : x[status] ?? x.fail ?? x.warn ?? '');
    const title = fill(pick(tpl.title), v);
    const constraints = [...(tpl.prompt.constraints ?? []).map((c) => fill(c, v)), ...SHARED_CONSTRAINTS];
    const output = [...SHARED_OUTPUT.slice(0, 2), ...(tpl.prompt.output ?? []).map((o) => fill(o, v)), ...SHARED_OUTPUT.slice(2)];
    const prompt = [
      'ROLE',
      `You are ${fill(tpl.prompt.role, v)}. You explain things simply to small business owners in India.`,
      '',
      'CONTEXT',
      ...profileLinesFor(p).map((l) => `- ${l}`),
      `- I checked my Google Business Profile with the free ${TOOL_NAME} by Veloxis Global on ${date} (a guided checklist I answered myself, based on Google’s own guidelines). It found:`,
      ...facts.map((f) => `  • ${f}`),
      ...(missing.length ? [`  • Items I answered "No" to: ${missing.slice(0, 8).join('; ')}`] : []),
      `- The problem to fix now: ${title} (${status === 'fail' ? 'Fail' : 'Not sure'})`,
      `- What the checklist saw: ${found}`,
      '',
      'TASK',
      fill(tpl.prompt.task, v),
      '',
      'CONSTRAINTS',
      ...constraints.map((c) => `- ${c}`),
      '',
      'OUTPUT FORMAT',
      ...output.map((o, i) => `${i + 1}. ${o}`),
      `   For the test step: ${fill(tpl.prompt.verify, v)}`,
    ].join('\n');
    items.push({
      id: tpl.id,
      status,
      title,
      problem: fill(pick(tpl.problem), v),
      found,
      why: fill(tpl.why, v),
      sources: tpl.sources,
      steps: tpl.steps.default.map((s) => fill(s, v)),
      prompt,
    });
  }
  return items;
}

/** Cleans what the browser sends before we rebuild the result on the server. */
export function cleanProfile(p: Partial<GbpProfile>): GbpProfile {
  const site = String(p.website ?? '').trim().slice(0, 300);
  return {
    businessName: cleanText(p.businessName, 100),
    businessType: cleanBusinessType(p.businessType),
    about: cleanText(p.about, 220),
    city: cleanText(p.city),
    phone: String(p.phone ?? '').replace(/[^\d+ ]/g, '').slice(0, 16),
    website: /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/[\w./%-]*)?$/i.test(site) ? site : '',
  };
}
