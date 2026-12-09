// Tool: Google Business Profile Post Writer (/tools/gbp-post-writer). Pure functions, used in the browser and in
// the email route. From the business profile, the services to promote, the visitor's own offers and events, a
// language and a button, we build a 30-post (one a day) or 12-post (three a week) plan from rule-based phrase
// banks (no paid AI API). Post types: Update, Offer, Event, with Google's real button names. Phrases rotate so
// no two posts read the same, the city is used once and naturally, and post text never holds a phone number,
// e-mail or link (Google's posts help says posts with an unverified phone number may be rejected; a "Call now"
// button uses the verified profile number). A Fix Kit (official Google help, click-by-click steps, detailed AI
// prompt) covers: no recent posts, an offer without an end date, policy risks and missing photos.
import { cleanBusinessType, labelFor } from './businessProfile';
import { renderFix } from '../fix-kit/render';
import type { FixContext, FixItem } from '../fix-kit/types';
import {
  CLOSERS, CTAS, DEFAULT_SERVICES, EMAIL_IN_TEXT, EVENT_NOTE, EVENT_PHOTO, EVENT_TEXT, LANGS, LINK_IN_TEXT, OFFER_NOTE, OFFER_PHOTO,
  OFFER_TEXT, POST_LIMIT, POST_TARGET, RISKY_WORDS, THEMES, type CtaKey, type Lang, type PostType,
} from './gbp-post-data';

export { LANGS, CTAS, POST_LIMIT, POST_TARGET, DEFAULT_CTA } from './gbp-post-data';
export type { Lang, CtaKey, PostType } from './gbp-post-data';

export const TOOL_SLUG = 'gbp-post-writer';
export const TOOL_NAME = 'Google Business Profile Post Writer';
export const MAX_SERVICES = 12;
export const MAX_OFFERS = 3;
export const MAX_EVENTS = 3;

export interface PostProfile {
  businessName: string;
  businessType: string;
  about: string;
  city: string;
  website: string;
}
export interface OfferInput { title: string; start: string; end: string; code: string; terms: string }
export interface EventInput { title: string; start: string; end: string }
export type LastPosted = '' | 'week' | 'month' | 'older' | 'never';
export type PhotosReady = '' | 'ready' | 'some' | 'none';
export interface PostInputs {
  /** Services or products to promote, one per item. */
  services: string[];
  offers: OfferInput[];
  events: EventInput[];
  /** First post date, YYYY-MM-DD. */
  startDate: string;
  plan: '30' | '12';
  lang: Lang;
  cta: CtaKey;
  /** Changes which phrases are picked ("Give me other versions"). */
  seed: number;
  lastPosted: LastPosted;
  photos: PhotosReady;
}

export interface Post {
  n: number;
  date: string;
  type: PostType;
  theme: string;
  /** Offer / event title (Google asks for one); empty for updates. */
  title: string;
  text: string;
  /** Button label as Google shows it; 'View offer (added automatically)' for offers. */
  button: string;
  photo: string;
  note: string;
  start: string;
  end: string;
  code: string;
  terms: string;
}

export type PolicyHit = 'phone' | 'email' | 'link' | 'risky';
export interface Plan {
  posts: Post[];
  warnings: string[];
  /** What we removed or flagged in the visitor's own words: "phone number in the offer terms". */
  hits: { where: string; what: PolicyHit; text: string }[];
}

// ---------------- helpers ----------------

const MS = 86400000;
const parseIso = (s: string): number | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const t = Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  return Number.isFinite(t) ? t : null;
};
const toIso = (t: number) => new Date(t).toISOString().slice(0, 10);
export const addDays = (iso: string, d: number) => toIso((parseIso(iso) ?? Date.UTC(2026, 0, 1)) + d * MS);
export function isoOk(s: string): boolean {
  return parseIso(s) !== null;
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function shortDate(iso: string): string {
  const t = parseIso(iso);
  if (t === null) return '';
  const d = new Date(t);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}
export function longDate(iso: string): string {
  const t = parseIso(iso);
  if (t === null) return '';
  const d = new Date(t);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

const PHONE_RE = /(\+?\d[\d\s().-]{7,}\d)/g;
const hasPhone = (s: string) => [...s.matchAll(PHONE_RE)].some((m) => m[1].replace(/\D/g, '').length >= 10);

/** Cleans a word or line the visitor typed: keeps letters (any script), numbers and simple punctuation; removes phone numbers, e-mails and links, which Google may reject in post text. */
export function sanitise(raw: unknown, max: number, where: string, hits: Plan['hits']): string {
  let s = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (EMAIL_IN_TEXT.test(s)) {
    hits.push({ where, what: 'email', text: s.slice(0, 60) });
    s = s.replace(new RegExp(EMAIL_IN_TEXT.source, 'g'), '');
  }
  if (LINK_IN_TEXT.test(s)) {
    hits.push({ where, what: 'link', text: s.slice(0, 60) });
    s = s.replace(/(https?:\/\/\S+|www\.\S+|\b[\w-]+\.(com|in|co|net|org|io|shop|store)\b\S*)/gi, '');
  }
  if (hasPhone(s)) {
    hits.push({ where, what: 'phone', text: s.slice(0, 60) });
    s = s.replace(PHONE_RE, (m) => (m.replace(/\D/g, '').length >= 10 ? '' : m));
  }
  if (RISKY_WORDS.test(s)) hits.push({ where, what: 'risky', text: s.slice(0, 60) });
  return s.replace(/[^\p{L}\p{M}\p{N} ,.&'\-()/₹%!?:]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function cleanDate(s: unknown): string {
  const v = String(s ?? '').slice(0, 10);
  return isoOk(v) ? v : '';
}

const ctaLabel = (k: CtaKey) => CTAS.find((c) => c.value === k)?.label ?? 'Learn more';
export const OFFER_BUTTON = 'View offer (added by Google automatically)';

const tidy = (s: string) => s.replace(/\s+([:,.?!।])/g, '$1').replace(/\s{2,}/g, ' ').replace(/\(\s*\)/g, '').trim();
const fillText = (tpl: string, v: Record<string, string>) => tidy(tpl.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? ''));

function inCity(city: string, lang: Lang): string {
  if (!city) return '';
  return lang === 'en' ? `in ${city}` : lang === 'hinglish' ? `${city} mein` : `${city} में`;
}
const LEAD: Record<Lang, string> = { en: 'This week: ', hinglish: 'Is hafte: ', hi: 'इस हफ़्ते: ' };

// ---------------- the plan ----------------

const SLOTS_12 = [0, 2, 4, 7, 9, 11, 14, 16, 18, 21, 23, 25];

export function buildPlan(profile: PostProfile, inputs: PostInputs): Plan {
  const hits: Plan['hits'] = [];
  const warnings: string[] = [];
  const lang = inputs.lang;
  const type = cleanBusinessType(profile.businessType);
  const biz = sanitise(profile.businessName, 100, 'business name', hits) || (lang === 'en' ? 'our business' : lang === 'hinglish' ? 'hamara business' : 'हमारा बिज़नेस');
  const city = sanitise(profile.city, 60, 'city', []);
  const where = inCity(city, lang);

  const own = inputs.services.map((s, i) => sanitise(s, 60, `service ${i + 1}`, hits)).filter(Boolean).slice(0, MAX_SERVICES);
  const services = own.length ? own : (DEFAULT_SERVICES[type] ?? DEFAULT_SERVICES.other)[lang];

  const start = isoOk(inputs.startDate) ? inputs.startDate : toIso(Date.now());
  const offsets = inputs.plan === '12' ? SLOTS_12 : Array.from({ length: 30 }, (_, i) => i);
  const dates = offsets.map((o) => addDays(start, o));
  const slots: (Post | null)[] = dates.map(() => null);
  const ctaKey = inputs.cta;
  const ctaName = ctaLabel(ctaKey);

  const nearest = (target: string, from = 0): number => {
    const t = parseIso(target) ?? 0;
    let best = -1;
    let bestD = Infinity;
    dates.forEach((d, i) => {
      if (i < from || slots[i]) return;
      const dist = Math.abs((parseIso(d) ?? 0) - t);
      if (dist < bestD) { bestD = dist; best = i; }
    });
    return best;
  };

  // Offers: a launch post and, when there is room, a reminder a few days before the end.
  inputs.offers.slice(0, MAX_OFFERS).forEach((o, k) => {
    const title = sanitise(o.title, 80, `offer ${k + 1} title`, hits);
    if (!title) return;
    const terms = sanitise(o.terms, 140, `offer ${k + 1} terms`, hits);
    const code = sanitise(o.code, 30, `offer ${k + 1} coupon code`, []).replace(/\s/g, '');
    const s = cleanDate(o.start);
    const e = cleanDate(o.end);
    if (!e) warnings.push(`Offer “${title}” has no end date. Google needs start and end dates for an Offer post, so add one before you publish.`);
    else if (s && e < s) warnings.push(`Offer “${title}” ends before it starts. Check the dates.`);
    if (e && e < dates[0]) { warnings.push(`Offer “${title}” has already ended before your first post date, so it was left out.`); return; }
    const v = { biz, inCity: where, title, start: shortDate(s || dates[0]), end: e ? shortDate(e) : '[add end date]', terms: terms ? ` ${terms}.` : '' };
    const mk = (kind: 'launch' | 'reminder', date: string): Post => ({
      n: 0, date, type: 'offer', theme: kind === 'launch' ? 'Offer launch' : 'Offer reminder', title,
      text: fillText(OFFER_TEXT[kind][lang][(k + inputs.seed) % 2], v), button: OFFER_BUTTON,
      photo: fillText(OFFER_PHOTO, { title }), note: OFFER_NOTE, start: s, end: e, code, terms,
    });
    const i1 = nearest(s || dates[0]);
    if (i1 >= 0) slots[i1] = mk('launch', dates[i1]);
    if (e && i1 >= 0) {
      const i2 = nearest(addDays(e, -3), i1 + 1);
      if (i2 > i1 && dates[i2] <= e && dates[i2] > addDays(dates[i1], 1)) slots[i2] = mk('reminder', dates[i2]);
    }
  });

  // Events: an announcement about a week ahead and a reminder the day before.
  inputs.events.slice(0, MAX_EVENTS).forEach((ev, k) => {
    const title = sanitise(ev.title, 80, `event ${k + 1} title`, hits);
    if (!title) return;
    const s = cleanDate(ev.start);
    const e = cleanDate(ev.end) || s;
    if (!s) { warnings.push(`Event “${title}” has no start date. Google needs a title and start and end dates for an Event post, so it was left out.`); return; }
    if (s < dates[0]) { warnings.push(`Event “${title}” starts before your first post date, so it was left out.`); return; }
    const v = { biz, inCity: where, title, start: shortDate(s), end: shortDate(e), terms: '' };
    const mk = (kind: 'announce' | 'reminder', date: string): Post => ({
      n: 0, date, type: 'event', theme: kind === 'announce' ? 'Event announcement' : 'Event reminder', title,
      text: fillText(EVENT_TEXT[kind][lang][(k + inputs.seed) % 2], v) + ' ' + CLOSERS[ctaKey][lang][(k + inputs.seed) % 2],
      button: ctaName, photo: fillText(EVENT_PHOTO, { title }), note: EVENT_NOTE, start: s, end: e, code: '', terms: '',
    });
    const i1 = nearest(addDays(s, -7));
    if (i1 >= 0 && dates[i1] <= s) slots[i1] = mk('announce', dates[i1]);
    const i2 = nearest(addDays(s, -1), (i1 >= 0 ? i1 : 0) + 1);
    if (i2 >= 0 && dates[i2] <= s && dates[i2] > addDays(i1 >= 0 ? dates[i1] : dates[0], 1)) slots[i2] = mk('reminder', dates[i2]);
  });

  // Updates fill the rest: services rotate, themes rotate, wording alternates so nothing repeats word for word.
  let u = 0;
  slots.forEach((slot, i) => {
    if (slot) return;
    const theme = THEMES[(u * 7 + inputs.seed * 5) % THEMES.length];
    const svc = services[u % services.length];
    const variant = (Math.floor(u / THEMES.length) + inputs.seed) % 2;
    const v = { biz, svc, city, inCity: where };
    let body = fillText(theme[lang][variant], v);
    if (u >= THEMES.length * 2) body = LEAD[lang] + body;
    const text = `${body} ${CLOSERS[ctaKey][lang][(u + inputs.seed) % 2]}`;
    slots[i] = {
      n: 0, date: dates[i], type: 'update', theme: theme.label, title: '', text, button: ctaName,
      photo: fillText(theme.photo, v), note: theme.note, start: '', end: '', code: '', terms: '',
    };
    u += 1;
  });

  const posts = (slots.filter(Boolean) as Post[]).map((p, i) => ({ ...p, n: i + 1 }));
  return { posts, warnings, hits };
}

export function charCount(text: string): number {
  return [...text].length;
}

// ---------------- copy, CSV, print ----------------

export function postToText(p: Post): string {
  const lines = [`${shortDate(p.date)} · ${p.type.toUpperCase()}${p.title ? `: ${p.title}` : ''}`, p.text, `Button: ${p.button}`];
  if (p.type === 'offer') lines.push(`Offer dates: ${shortDate(p.start) || '?'} to ${shortDate(p.end) || '?'}${p.code ? ` | Coupon code: ${p.code}` : ''}${p.terms ? ` | Terms: ${p.terms}` : ''}`);
  if (p.type === 'event') lines.push(`Event dates: ${shortDate(p.start)} to ${shortDate(p.end)}`);
  return lines.join('\n');
}
export function allPostsText(plan: Plan): string {
  return plan.posts.map((p) => `Post ${p.n}\n${postToText(p)}`).join('\n\n---\n\n');
}

const csvCell = (v: string) => {
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${s.replace(/"/g, '""')}"`;
};
export function toCsv(plan: Plan): string {
  const head = ['Post', 'Date', 'Type', 'Title', 'Text', 'Characters', 'Button', 'Photo idea', 'Best-practice note', 'Offer/event start', 'Offer/event end', 'Coupon code', 'Terms'];
  const rows = plan.posts.map((p) => [String(p.n), p.date, p.type, p.title, p.text, String(charCount(p.text)), p.button, p.photo, p.note, p.start, p.end, p.code, p.terms]);
  return '﻿' + [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** A full HTML page (no scripts) for the printable calendar. */
export function calendarHtml(plan: Plan, profile: PostProfile): string {
  const rows = plan.posts
    .map(
      (p) => `<tr><td class="d">${esc(longDate(p.date))}<br><b>${esc(p.type)}</b></td><td>${p.title ? `<b>${esc(p.title)}</b><br>` : ''}${esc(p.text)}<div class="m">Button: ${esc(p.button)} · Photo: ${esc(p.photo)}</div></td><td class="c">&#9744;</td></tr>`,
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Google Business Profile post calendar</title><style>
body{font:13px/1.45 Arial,sans-serif;color:#0f172a;margin:24px}h1{font-size:20px;margin:0 0 4px}p{margin:0 0 14px;color:#475569}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #cbd5e1;padding:6px 8px;vertical-align:top;text-align:left}th{background:#f1f5f9}
.d{width:110px;white-space:nowrap}.c{width:34px;text-align:center;font-size:18px}.m{margin-top:4px;color:#64748b;font-size:11px}tr{page-break-inside:avoid}
</style></head><body><h1>Google Business Profile post calendar${profile.businessName ? ` · ${esc(profile.businessName)}` : ''}</h1>
<p>Tick each post when it is published. Read every post and make sure it is true before you post it.</p>
<table><thead><tr><th>Date</th><th>Post</th><th>Done</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
}

// ---------------- AI prompts ----------------

export function profileLinesFor(p: PostProfile, inputs?: PostInputs): string[] {
  const type = labelFor(cleanBusinessType(p.businessType));
  const lines = [
    `Business name: ${p.businessName || 'not given (ask me)'}`,
    `What it offers: ${p.about || 'not given (ask me)'}`,
    `Business type: ${type || 'not given (ask me)'}`,
    `City / market: ${p.city ? `${p.city}, India` : 'India (city not given, ask me)'}`,
  ];
  if (inputs) {
    lines.push(`Services / products to promote: ${inputs.services.filter(Boolean).join('; ') || 'not given (ask me)'}`);
    const o = inputs.offers.filter((x) => x.title);
    if (o.length) lines.push(`Offers: ${o.map((x) => `${x.title} (${x.start || '?'} to ${x.end || 'NO END DATE'})`).join('; ')}`);
    const e = inputs.events.filter((x) => x.title);
    if (e.length) lines.push(`Events: ${e.map((x) => `${x.title} (${x.start || '?'})`).join('; ')}`);
  }
  return lines;
}

const POLICY_LINES = [
  'Google Business Profile post rules to follow: no phone numbers, e-mail addresses or links inside the post text (Google may reject a phone number it cannot verify for the business; use the "Call now" button instead); no fake, misleading or exaggerated claims; no guarantees or "cure" claims; no offers in exchange for reviews; no prohibited or restricted content as defined in Google\'s Maps content policy.',
];

/** A detailed prompt to get more versions of one post in ChatGPT, Claude or Gemini. */
export function buildPostPrompt(p: Post, profile: PostProfile, inputs: PostInputs): string {
  const langLabel = LANGS.find((l) => l.value === inputs.lang)?.label ?? 'English';
  const typeLine =
    p.type === 'offer'
      ? `an Offer post (Google needs a title, start and end dates; title: "${p.title}", dates: ${p.start || '?'} to ${p.end || 'NO END DATE, ask me'}${p.code ? `, coupon code ${p.code}` : ''}${p.terms ? `, terms: ${p.terms}` : ''})`
      : p.type === 'event'
        ? `an Event post (title: "${p.title}", dates: ${p.start} to ${p.end})`
        : 'an Update post';
  return [
    'ROLE',
    'You are a local marketing writer who writes Google Business Profile posts for small businesses in India. You follow Google Business Profile Help: posts are short, specific, honest and useful, never spammy.',
    '',
    'CONTEXT',
    ...profileLinesFor(profile, inputs).map((l) => `- ${l}`),
    `- Post to write: ${typeLine}, planned for ${longDate(p.date)}. Theme: ${p.theme}.`,
    `- Current draft from the free ${TOOL_NAME}: "${p.text}"`,
    `- Button on the post: ${p.button}`,
    '',
    'TASK',
    `Write 5 different versions of this post in ${langLabel}. Each must fit this business, mention the service or product naturally and end by pointing to the "${p.button}" button.`,
    '',
    'CONSTRAINTS',
    `- Each version under ${POST_TARGET} characters (Google's post box allows up to ${POST_LIMIT}, but short posts read better on a phone). Put the main message first.`,
    ...POLICY_LINES.map((l) => `- ${l}`),
    '- Use the city name at most once and only where it sounds natural. No keyword stuffing, no repeated phrases, no hashtags in a row.',
    '- Do not invent prices, discounts, results, awards, ratings or customer names. If you need a fact you do not have, ask me first.',
    ...(cleanBusinessType(profile.businessType) === 'clinic' ? ['- This is a healthcare business: no promises of results, no before/after claims, no patient details, and keep to the rules of the medical council that applies to me.'] : []),
    '',
    'OUTPUT FORMAT',
    '1. The 5 versions, numbered, each ready to paste, with its character count.',
    '2. For each, one line on the photo I should take to go with it (a real photo of my own business, not stock).',
    '3. One line on anything in the post I must check is true before publishing.',
  ].join('\n');
}

// ---------------- Fix Kit ----------------

export type ProblemId = 'no-recent-posts' | 'offer-no-end' | 'policy-risk' | 'missing-photos';
export const PROBLEM_LABELS: Record<ProblemId, string> = {
  'no-recent-posts': 'No posts in the last 7 days',
  'offer-no-end': 'Offer without an end date',
  'policy-risk': 'Post policy risks',
  'missing-photos': 'No fresh photos ready',
};

const HIT_LABEL: Record<PolicyHit, string> = { phone: 'a phone number', email: 'an e-mail address', link: 'a web link', risky: 'a risky claim word (guarantee, cure, 100%, best in city and similar)' };

export function buildFixKit(plan: Plan, p: PostProfile, inputs: PostInputs, date: string): FixItem[] {
  const type = cleanBusinessType(p.businessType);
  const host = p.website.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  const base: Record<string, string> = {
    url: p.website || 'no website given',
    host: host || 'my website',
    platform: 'Google Business Profile (Google Search and Maps)',
    businessType: labelFor(type) || 'business',
    businessName: p.businessName || 'my business',
    city: p.city || 'my city',
    date,
    limit: String(POST_LIMIT),
    target: String(POST_TARGET),
    count: String(plan.posts.length),
  };
  const problems: { id: ProblemId; status: 'fail' | 'warn'; found: string }[] = [];

  if (inputs.lastPosted === 'never' || inputs.lastPosted === 'older') {
    problems.push({ id: 'no-recent-posts', status: 'fail', found: inputs.lastPosted === 'never' ? 'You said the profile has never had a post' : 'You said your last post was more than a month ago' });
  } else if (inputs.lastPosted === 'month') {
    problems.push({ id: 'no-recent-posts', status: 'warn', found: 'You said your last post was 8 to 30 days ago, so nothing in the last 7 days' });
  }
  const noEnd = inputs.offers.filter((o) => o.title.trim() && (!cleanDate(o.end) || (cleanDate(o.start) && cleanDate(o.end) < cleanDate(o.start))));
  if (noEnd.length) {
    problems.push({ id: 'offer-no-end', status: 'fail', found: `${noEnd.length} offer${noEnd.length === 1 ? '' : 's'} with a missing or wrong end date: ${noEnd.map((o) => `“${o.title.trim().slice(0, 40)}”`).join(', ')}` });
  }
  if (plan.hits.length) {
    const kinds = [...new Set(plan.hits.map((h) => h.what))];
    problems.push({
      id: 'policy-risk',
      status: kinds.some((k) => k !== 'risky') ? 'fail' : 'warn',
      found: `We found ${kinds.map((k) => HIT_LABEL[k]).join(', ')} in what you typed (${[...new Set(plan.hits.map((h) => h.where))].slice(0, 4).join(', ')}). We removed phone numbers, e-mails and links from the post text; claim words are kept for you to check`,
    });
  }
  if (inputs.photos === 'none' || inputs.photos === 'some') {
    problems.push({
      id: 'missing-photos',
      status: inputs.photos === 'none' ? 'fail' : 'warn',
      found: inputs.photos === 'none' ? `All ${plan.posts.length} posts need a photo and you said none are ready` : `You said only some photos are ready; the plan has ${plan.posts.length} posts that each need one`,
    });
  }

  const items: FixItem[] = [];
  for (const x of problems) {
    const facts = [
      `Plan built: ${plan.posts.length} posts (${plan.posts.filter((q) => q.type === 'update').length} updates, ${plan.posts.filter((q) => q.type === 'offer').length} offers, ${plan.posts.filter((q) => q.type === 'event').length} events), language ${inputs.lang}, button ${ctaLabel(inputs.cta)}`,
      `Services / products to promote: ${inputs.services.filter(Boolean).join('; ') || 'none listed'}`,
      ...inputs.offers.filter((o) => o.title).map((o) => `Offer: ${o.title} | start ${o.start || 'not given'} | end ${o.end || 'NOT GIVEN'} | terms ${o.terms || 'none'}`),
      ...inputs.events.filter((e) => e.title).map((e) => `Event: ${e.title} | ${e.start || 'no date'}`),
      ...plan.hits.slice(0, 5).map((h) => `Policy flag in ${h.where}: ${HIT_LABEL[h.what]} ("${h.text}")`),
    ];
    const vars = { ...base, found: x.found };
    const ctx: FixContext = { toolName: TOOL_NAME, vars, profile: profileLinesFor(p), facts };
    const item = renderFix(TOOL_SLUG, x.id, x.status, x.found, ctx);
    if (!item) continue;
    item.prompt = item.prompt
      .replace(' It reads the public HTML of the page (and of the Google Tag Manager container, if any). It found:', ' It built a posting plan from the details I typed, inside my browser. Here is what it found:')
      .replace('- Built on: ', '- Where the posts go: ')
      .replace('Any code in a code block, with the exact place to paste it.', 'Any post text in a code block, ready to paste into Google.');
    items.push(item);
  }
  return items.sort((a, b) => (a.status === 'fail' ? 0 : 1) - (b.status === 'fail' ? 0 : 1));
}
