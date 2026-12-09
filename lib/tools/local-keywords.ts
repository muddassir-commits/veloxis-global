// Tool: Local Keyword Generator (/tools/local-keyword-generator). Pure functions, used in the browser and in the
// email route. From the services, the city and the areas the visitor types we build keyword IDEAS from our own
// pattern lists (no outside API, no AI API, no paid keyword data). We never invent localities: area keywords use only
// the areas the visitor typed. We never show search volumes, difficulty scores or percentages: we have no data for them.
import { cleanBusinessType, labelFor } from './businessProfile';
import { renderFix } from '../fix-kit/render';
import type { FixContext, FixItem } from '../fix-kit/types';
import { sanitise, charCount } from './gbp-post';
import {
  GENERIC_KIND, GROUPS, KINDS, LANGS, MODIFIERS, QUESTIONS_EN, QUESTIONS_HINGLISH, USE_LABELS,
  type GroupId, type Kind, type Lang, type UseKey,
} from './local-keywords-data';

export { LANGS, GROUPS, KINDS, USE_LABELS, SRC } from './local-keywords-data';
export type { Lang, GroupId, UseKey } from './local-keywords-data';
export { charCount };

export const TOOL_SLUG = 'local-keyword-generator';
export const TOOL_NAME = 'Local Keyword Generator';
export const MAX_SERVICES = 6;
export const MAX_AREAS = 8;
export const MAX_SUBS = 12;

export interface KwProfile {
  businessName: string;
  businessType: string;
  about: string;
  city: string;
  website: string;
}
export interface KwInputs {
  /** Id of a kind in KINDS, or '' / 'other'. */
  kind: string;
  /** Services the visitor typed, e.g. "dentist". */
  services: string[];
  /** Sub-services the visitor ticked (only what they really offer). */
  subs: string[];
  /** Areas the visitor typed. Never invented. */
  areas: string[];
  nearMe: boolean;
  lang: Lang;
}

export interface Keyword { text: string; use: UseKey[]; note?: string }
export interface KeywordGroup { id: GroupId; title: string; intro: string; items: Keyword[] }
export interface Result {
  groups: KeywordGroup[];
  total: number;
  /** Main service words the keywords were built from. */
  terms: string[];
  warnings: string[];
  /** What we removed from the visitor's own words (phone, e-mail, link). */
  hits: { where: string; what: string; text: string }[];
}

// ---------------- helpers ----------------

export const kindById = (id: string): Kind => KINDS.find((k) => k.id === id) ?? GENERIC_KIND;

const word = (m: string) => new RegExp(m.length <= 4 ? `\\b${m}\\b` : `\\b${m}`, 'i');

/** Guess the kind of business from the words in the name, services and what-it-sells line. Returns '' if unsure. */
export function detectKind(text: string, coarseType = ''): string {
  const t = text.toLowerCase();
  if (t.trim()) {
    for (const k of KINDS) if (k.match.some((m) => word(m).test(t))) return k.id;
  }
  const byCoarse = KINDS.find((k) => k.coarse && k.coarse === coarseType);
  return byCoarse ? byCoarse.id : '';
}

function list(raw: string[], max: number, per: number, where: string, hits: Result['hits']): string[] {
  return raw
    .flatMap((x) => String(x ?? '').split(/[\n,;]+/))
    .map((x, i) => sanitise(x, per, `${where} ${i + 1}`, hits as never).toLowerCase())
    .filter(Boolean)
    .filter((x, i, a) => a.indexOf(x) === i)
    .slice(0, max);
}

const tidy = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 90);

// ---------------- the keywords ----------------

export function buildResult(profile: KwProfile, inputs: KwInputs): Result {
  const hits: Result['hits'] = [];
  const warnings: string[] = [];
  const kind = kindById(inputs.kind);
  const city = sanitise(profile.city, 60, 'city', hits as never).toLowerCase();
  let terms = list(inputs.services, MAX_SERVICES, 60, 'service', hits);
  if (!terms.length) {
    terms = kind.main.slice(0, 2);
    if (terms.length) warnings.push(`You did not type a service, so we used the common words for this kind of business: ${terms.join(', ')}. Add your own services for better ideas.`);
  }
  const areas = list(inputs.areas, MAX_AREAS, 50, 'area', hits);
  const subs = list(inputs.subs, MAX_SUBS, 60, 'service detail', hits);
  if (!city) warnings.push('Add your city to get service plus city keywords. Without it we can only show the modifier and question ideas.');
  if (!terms.length) warnings.push('Add at least one service, such as “dentist” or “interior designer”, to get keyword ideas.');
  const hinglish = inputs.lang === 'hinglish';
  const seen = new Set<string>();
  const make = (id: GroupId, raw: string, use?: UseKey[], note?: string): Keyword | null => {
    const text = tidy(raw);
    if (!text || seen.has(text)) return null;
    seen.add(text);
    const g = GROUPS.find((x) => x.id === id)!;
    return { text, use: use ?? g.use, ...(note ? { note } : {}) };
  };
  const out: Record<GroupId, Keyword[]> = { 'service-city': [], 'service-area': [], modifiers: [], questions: [], 'sub-services': [] };
  const push = (id: GroupId, raw: string, use?: UseKey[], note?: string) => {
    const k = make(id, raw, use, note);
    if (k) out[id].push(k);
  };
  const withCity = (a: string) => (city && a.includes(city) ? a : `${a} ${city}`.trim());

  // 1. service + city
  if (city) {
    for (const s of terms) {
      push('service-city', `${s} in ${city}`);
      push('service-city', `${s} ${city}`);
      if (!/services?$/.test(s)) push('service-city', `${s} services in ${city}`);
      push('service-city', `${city} ${s}`);
      if (hinglish) push('service-city', `${city} mein ${s}`, undefined, 'Hinglish: how some people search in a Hindi-English mix.');
    }
  }
  // 2. service + area + city (only the areas the visitor typed)
  if (city || areas.length) {
    for (const s of terms.slice(0, 4)) {
      for (const a of areas) {
        const full = withCity(a);
        push('service-area', `${s} in ${full}`);
        push('service-area', `${s} near ${a}`);
        push('service-area', `${full} ${s}`);
      }
    }
  }
  // 3. modifiers
  for (const s of terms.slice(0, 3)) {
    for (const m of MODIFIERS) {
      const where: UseKey[] | undefined = m.careful ? ['gbp-posts'] : undefined;
      if (city) push('modifiers', `${m.word} ${s} in ${city}`, where, m.careful);
      if (hinglish && m.hinglish && city) push('modifiers', `${m.hinglish} ${s} ${city} mein`, where, m.careful);
    }
    if (inputs.nearMe) {
      const note = 'People type “near me”. Use it naturally in a post or heading, not repeated in every line.';
      push('modifiers', `${s} near me`, ['gbp-posts', 'blog'], note);
      push('modifiers', `best ${s} near me`, ['gbp-posts', 'blog'], note);
      push('modifiers', `${s} near me open now`, ['gbp-posts'], 'Only if your Business Profile hours are correct and kept up to date.');
      if (hinglish) push('modifiers', `mere paas ${s}`, ['gbp-posts', 'blog'], note);
    }
  }
  // 4. questions
  if (city) {
    for (const s of terms.slice(0, 3)) {
      for (const q of QUESTIONS_EN) push('questions', q.replace('{s}', s).replace('{c}', city));
      if (hinglish) for (const q of QUESTIONS_HINGLISH) push('questions', q.replace('{s}', s).replace('{c}', city));
    }
  }
  // 5. service details (only what the visitor ticked)
  for (const sub of subs) {
    if (city) {
      push('sub-services', `${sub} in ${city}`);
      push('sub-services', `best ${sub} in ${city}`, ['gbp-posts', 'blog']);
      push('sub-services', `${sub} cost in ${city}`, ['service-page', 'faq', 'blog'], 'A page about cost can explain what changes the cost. Keep prices out of the Business Profile description: Google asks for details instead of prices.');
    }
    if (inputs.nearMe) push('sub-services', `${sub} near me`, ['gbp-posts']);
    for (const a of areas.slice(0, 3)) push('sub-services', `${sub} in ${withCity(a)}`, ['service-page', 'gbp-posts']);
  }
  if (!subs.length && kind.subs.length) warnings.push('Tick the services you really offer in the list of service details to get group 5.');

  const groups: KeywordGroup[] = GROUPS.map((g) => ({ id: g.id, title: g.title, intro: g.intro, items: out[g.id] }));
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  return { groups, total, terms, warnings, hits };
}

// ---------------- copy, CSV ----------------

export const NOT_VOLUMES = 'These are keyword ideas, not search volumes. We do not have volume data, so check real interest free in Google Keyword Planner, Google Trends and Google Search Console before you build pages around them.';

export function allText(r: Result): string {
  const body = r.groups
    .filter((g) => g.items.length)
    .map((g) => `${g.title}\n${g.items.map((k) => `${k.text}  [${k.use.map((u) => USE_LABELS[u]).join(', ')}]`).join('\n')}`)
    .join('\n\n');
  return `LOCAL KEYWORD IDEAS (${r.total})\n${NOT_VOLUMES}\n\n${body}`;
}

/** Only the keywords, one per line, for pasting into a spreadsheet or Keyword Planner. */
export function plainList(r: Result): string {
  return r.groups.flatMap((g) => g.items.map((k) => k.text)).join('\n');
}

const csvCell = (v: string) => {
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${s.replace(/"/g, '""')}"`;
};
export function toCsv(r: Result): string {
  const rows: string[][] = [['Group', 'Keyword idea', 'Where to use it', 'Note']];
  r.groups.forEach((g) => g.items.forEach((k) => rows.push([g.title, k.text, k.use.map((u) => USE_LABELS[u]).join('; '), k.note ?? ''])));
  rows.push(['', '', '', NOT_VOLUMES]);
  return '﻿' + rows.map((x) => x.map(csvCell).join(',')).join('\r\n');
}

// ---------------- AI prompts and Fix Kit ----------------

export function profileLinesFor(p: KwProfile): string[] {
  const type = labelFor(cleanBusinessType(p.businessType));
  return [
    `Business name: ${p.businessName || 'not given (ask me)'}`,
    `What it offers: ${p.about || 'not given (ask me)'}`,
    `Business type: ${type || 'not given (ask me)'}`,
    `City / market: ${p.city ? `${p.city}, India` : 'India (city not given, ask me)'}`,
  ];
}

const sample = (g: KeywordGroup | undefined, n: number) => (g?.items.slice(0, n).map((k) => k.text).join('; ')) || 'none';
const group = (r: Result, id: GroupId) => r.groups.find((g) => g.id === id);

function factsFor(r: Result, inputs: KwInputs): string[] {
  const langLabel = LANGS.find((l) => l.value === inputs.lang)?.label ?? 'English';
  return [
    `Main services: ${r.terms.join('; ') || 'not given'}`,
    `Areas I serve (typed by me, do not add others): ${inputs.areas.filter(Boolean).join('; ') || 'none given'}`,
    `Services I really offer: ${inputs.subs.filter(Boolean).join('; ') || 'none ticked'}`,
    `Service + city keyword ideas: ${sample(group(r, 'service-city'), 12)}`,
    `Service + area keyword ideas: ${sample(group(r, 'service-area'), 12)}`,
    `Modifier keyword ideas: ${sample(group(r, 'modifiers'), 12)}`,
    `Question keyword ideas: ${sample(group(r, 'questions'), 10)}`,
    `Service-detail keyword ideas: ${sample(group(r, 'sub-services'), 12)}`,
    `Language style: ${langLabel}${inputs.nearMe ? ' · “near me” ideas included' : ''}`,
    'These are keyword ideas, not search volumes: the tool has no volume data.',
  ];
}

export function buildFixKit(r: Result, p: KwProfile, inputs: KwInputs, date: string): FixItem[] {
  const type = cleanBusinessType(p.businessType);
  const host = p.website.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  const n = (id: GroupId) => group(r, id)?.items.length ?? 0;
  const base: Record<string, string> = {
    url: p.website || 'no website given',
    host: host || 'my website',
    platform: 'my website and my Google Business Profile',
    businessType: labelFor(type) || 'business',
    businessName: p.businessName || 'my business',
    city: p.city || 'my city',
    date,
    mainService: r.terms[0] || 'my main service',
    areas: inputs.areas.filter(Boolean).join(', ') || 'none given',
  };
  const ctx: FixContext = { toolName: TOOL_NAME, vars: base, profile: profileLinesFor(p), facts: factsFor(r, inputs) };
  const founds: Record<string, string> = {
    'service-pages': `${n('service-city')} service and city ideas, ${n('service-area')} with areas and ${n('sub-services')} service details`,
    'page-titles': `${n('service-city')} service and city ideas to use as page titles and headings`,
    'gbp-description': `${n('service-city') + n('service-area')} service, city and area ideas to choose a few words from`,
    'gbp-posts': `${n('modifiers')} modifier ideas, ${n('sub-services')} service details and ${n('service-area')} area ideas`,
    'faq-blog': `${n('questions')} question ideas`,
    'check-volume': `${r.total} keyword ideas with no volume data`,
  };
  const items: FixItem[] = [];
  for (const id of ['service-pages', 'page-titles', 'gbp-description', 'gbp-posts', 'faq-blog', 'check-volume']) {
    const item = renderFix(TOOL_SLUG, id, 'warn', founds[id], ctx);
    if (!item) continue;
    item.prompt = item.prompt
      .replace(' It reads the public HTML of the page (and of the Google Tag Manager container, if any). It found:', ' It built keyword ideas from the details I typed, inside my browser, using its own pattern lists. It produced:')
      .replace('- Built on: ', '- Where the keywords go: ')
      .replace(/- The problem to fix now: (.*) \(Warning\)/, '- The job to do now: $1')
      .replace('- Exactly what the checker saw: ', '- What the tool produced for this job: ')
      .replace('Any code in a code block, with the exact place to paste it.', 'Any ready-to-paste text in a code block, with the exact place to paste it.');
    items.push(item);
  }
  return items;
}

/** A prompt for more keyword ideas and a tidy plan. */
export function buildMorePrompt(r: Result, p: KwProfile, inputs: KwInputs): string {
  return [
    'ROLE',
    'You are a local SEO strategist for small businesses in India. You know how people search on Google and Google Maps in India, including Hinglish searches, and you follow Google Search Central and Google Business Profile guidelines.',
    '',
    'CONTEXT',
    ...profileLinesFor(p).map((l) => `- ${l}`),
    ...factsFor(r, inputs).map((l) => `- ${l}`),
    '',
    'TASK',
    'Add 40 more local keyword ideas for my business, then group all of them (mine and yours) by what the searcher wants: find a provider, compare, ask a question, get a price idea. Mark which ones belong on a service page, in a Google Business Profile post, in an FAQ or in a blog post.',
    '',
    'CONSTRAINTS',
    '- Use only my services, my city and the areas I typed. Do not invent localities, services or prices.',
    '- Do not give search volumes, difficulty scores or percentages: you have no live data. Tell me instead to check Google Keyword Planner, Google Trends and Google Search Console.',
    '- No keyword stuffing: plain words a customer would really type. Do not suggest putting keywords in my Business Profile name (Google\'s guidelines forbid it).',
    '- Mark any word that is only safe if true (for example “24 hours” or “open now”).',
    ...(cleanBusinessType(p.businessType) === 'clinic' ? ['- This is a healthcare business: no promises of results or cures, and keep to the advertising rules of the medical council that applies to me.'] : []),
    '',
    'OUTPUT FORMAT',
    '1. A table: keyword | what the searcher wants | where to use it (service page, GBP post, FAQ, blog).',
    '2. The 5 keywords I should build pages or posts around first, with one line of reasoning each (reasoning only, no made-up numbers).',
    '3. Three things I must check in Google\'s free tools before I decide.',
  ].join('\n');
}
