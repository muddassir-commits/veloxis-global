// Tool: Google Business Profile Description Writer (/tools/gbp-description-writer). Pure functions, used in the
// browser and in the email route. From the business profile, the services, areas, years in business, what makes the
// business different and the languages spoken, we write three description variants (warm, professional, short) by
// rules from our own phrase banks (no paid AI API). Each variant fits Google's 750-character limit and follows
// Google's description guidelines (no URLs or HTML, details instead of promotions, prices or sales). We also check a
// description the visitor pastes, write a services list and suggest category ideas to search for in Google's own list.
import { cleanBusinessType, labelFor } from './businessProfile';
import { renderFix } from '../fix-kit/render';
import type { FixContext, FixItem } from '../fix-kit/types';
import { RISKY_WORDS, EMAIL_IN_TEXT, LINK_IN_TEXT } from './gbp-post-data';
import { sanitise, charCount } from './gbp-post';
import {
  CATEGORY_IDEAS, DESC_LIMIT, FRONT_TIP, GENERIC_SERVICES, PROMO_RE, TYPE_CATEGORY_IDEAS, TYPE_NOUN, LANGS, type Lang,
} from './gbp-description-data';

export { LANGS, DESC_LIMIT, FRONT_TIP, SRC } from './gbp-description-data';
export type { Lang } from './gbp-description-data';
export { charCount };

export const TOOL_SLUG = 'gbp-description-writer';
export const TOOL_NAME = 'Google Business Profile Description Writer';
export const MAX_SERVICES = 10;
export const MAX_AREAS = 8;
export const MAX_SPOKEN = 6;

export interface DescProfile {
  businessName: string;
  businessType: string;
  about: string;
  city: string;
  website: string;
}
export interface DescInputs {
  services: string[];
  areas: string[];
  /** Years in business, only if the visitor gives a number. */
  years: string;
  /** What makes the business different, free text, optional. */
  different: string;
  /** Languages the team speaks with customers. */
  spoken: string[];
  /** Language of the description we write. */
  lang: Lang;
  /** A description they already have (optional). */
  current: string;
  /** "My profile has no description yet." */
  noneYet: boolean;
}

export type VariantId = 'warm' | 'professional' | 'short';
export interface Variant { id: VariantId; label: string; text: string; chars: number; frontOk: boolean; notes: string[] }
export interface ServiceItem { name: string; description: string }
export interface CategoryIdeas { primary: string; more: string[]; guessed: boolean }

export type IssueId =
  | 'no-description' | 'too-long' | 'link-or-html' | 'promo-price' | 'contact-in-text' | 'shouting-caps' | 'risky-claims'
  | 'keyword-stuffing' | 'missing-city-services' | 'too-thin';
export interface Issue { id: IssueId; status: 'fail' | 'warn'; found: string }

export interface Result {
  variants: Variant[];
  services: ServiceItem[];
  categories: CategoryIdeas;
  issues: Issue[];
  /** What we removed from the visitor's own words. */
  hits: { where: string; what: string; text: string }[];
  warnings: string[];
}

// ---------------- helpers ----------------

const SEP: Record<Lang, string> = { en: ' and ', hinglish: ' aur ', hi: ' और ' };
const joinList = (items: string[], lang: Lang): string => {
  if (items.length <= 1) return items[0] ?? '';
  return items.slice(0, -1).join(', ') + SEP[lang] + items[items.length - 1];
};
const article = (noun: string) => (/^[aeiou]/i.test(noun) ? 'an' : 'a');
const stop = (lang: Lang) => (lang === 'hi' ? '।' : '.');
const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/\s+([.,।])/g, '$1').trim();
const endSentence = (s: string, lang: Lang) => {
  const t = s.trim().replace(/[.!?।]+$/, '');
  return t ? `${t}${stop(lang)}` : '';
};
const upperFirst = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

function cleanYears(y: string): number | null {
  const n = parseInt(String(y).replace(/\D/g, ''), 10);
  return Number.isFinite(n) && n >= 1 && n <= 100 ? n : null;
}

function splitList(raw: string[], max: number, per: number, where: string, hits: Result['hits']): string[] {
  return raw
    .flatMap((x) => String(x ?? '').split(/[\n,;]+/))
    .map((x, i) => sanitise(x, per, `${where} ${i + 1}`, hits as never))
    .filter(Boolean)
    .filter((x, i, a) => a.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i)
    .slice(0, max);
}

// ---------------- the descriptions ----------------

interface Sentence { text: string; prio: number }

function sentences(tone: VariantId, p: { biz: string; noun: string; city: string; services: string[]; areas: string[]; years: number | null; different: string; spoken: string[]; lang: Lang }): Sentence[] {
  const { biz, noun, city, services, areas, years, different, spoken, lang } = p;
  const out: Sentence[] = [];
  const warm = tone === 'warm';
  const short = tone === 'short';
  const svcList = joinList(short ? services.slice(0, 3) : services, lang);
  const areaList = joinList(short ? areas.slice(0, 2) : areas, lang);

  // intro (always kept)
  let intro = '';
  if (lang === 'en') {
    intro = warm
      ? `Welcome to ${biz}, ${article(noun)} ${noun}${city ? ` in ${city}` : ''}.`
      : `${biz} is ${article(noun)} ${noun}${city ? ` based in ${city}` : ''}.`;
  } else if (lang === 'hinglish') {
    intro = warm
      ? `${biz} mein aapka swagat hai. Hum ${city ? `${city} mein ` : ''}ek ${noun} hain.`
      : `${biz} ${city ? `${city} ka ` : ''}ek ${noun} hai.`;
  } else {
    intro = warm
      ? `${biz} में आपका स्वागत है। हम ${city ? `${city} में ` : ''}एक ${noun} हैं।`
      : `${biz} ${city ? `${city} में स्थित ` : ''}एक ${noun} है।`;
  }
  out.push({ text: intro, prio: 0 });

  const years1 = years === null ? '' : lang === 'en'
    ? `We have been serving customers for ${years} ${years === 1 ? 'year' : 'years'}.`
    : lang === 'hinglish' ? `Hum ${years} saal se customers ki seva kar rahe hain.` : `हम ${years} साल से ग्राहकों की सेवा कर रहे हैं।`;

  const svc = !svcList ? '' : lang === 'en'
    ? (warm ? `We offer ${svcList}.` : `Services include ${svcList}.`)
    : lang === 'hinglish'
      ? (warm ? `Hum ${svcList} jaisi services dete hain.` : `Services: ${svcList}.`)
      : (warm ? `हम ${svcList} जैसी सेवाएँ देते हैं।` : `सेवाएँ: ${svcList}।`);

  const area = !areaList ? '' : lang === 'en'
    ? `We serve customers in ${areaList}.`
    : lang === 'hinglish' ? `Hum ${areaList} ke customers ko serve karte hain.` : `हम ${areaList} के ग्राहकों की सेवा करते हैं।`;

  const diff = !different ? '' : lang === 'en'
    ? `What sets us apart: ${endSentence(different, lang)}`
    : lang === 'hinglish' ? `Hamari khaas baat: ${endSentence(different, lang)}` : `हमारी खासियत: ${endSentence(different, lang)}`;

  const spk = !spoken.length ? '' : lang === 'en'
    ? `Our team speaks ${joinList(spoken, lang)}.`
    : lang === 'hinglish' ? `Hamari team ${joinList(spoken, lang)} bolti hai.` : `हमारी टीम ${joinList(spoken, lang)} बोलती है।`;

  const close = lang === 'en'
    ? (warm ? 'Get in touch through this profile and we will be happy to help.' : 'Get in touch through this profile to learn more.')
    : lang === 'hinglish'
      ? (warm ? 'Is profile se humse sampark karein, hum madad ke liye taiyaar hain.' : 'Zyada jaankari ke liye is profile se sampark karein.')
      : (warm ? 'इस प्रोफ़ाइल से हमसे संपर्क करें, हमें मदद करके खुशी होगी।' : 'अधिक जानकारी के लिए इस प्रोफ़ाइल से संपर्क करें।');

  if (tone === 'professional') {
    if (years1) out.push({ text: years1, prio: 4 });
    if (svc) out.push({ text: svc, prio: 1 });
    if (area) out.push({ text: area, prio: 2 });
    if (diff) out.push({ text: diff, prio: 3 });
    if (spk) out.push({ text: spk, prio: 5 });
    out.push({ text: close, prio: 6 });
  } else if (warm) {
    if (svc) out.push({ text: svc, prio: 1 });
    if (diff) out.push({ text: diff, prio: 3 });
    if (years1) out.push({ text: years1, prio: 4 });
    if (area) out.push({ text: area, prio: 2 });
    if (spk) out.push({ text: spk, prio: 5 });
    out.push({ text: close, prio: 6 });
  } else {
    if (svc) out.push({ text: svc, prio: 1 });
    if (area) out.push({ text: area, prio: 2 });
    if (diff && diff.length < 120) out.push({ text: diff, prio: 3 });
  }
  return out;
}

function assemble(list: Sentence[]): string {
  let cur = [...list];
  const join = (l: Sentence[]) => tidy(l.map((s) => s.text).join(' '));
  while (charCount(join(cur)) > DESC_LIMIT && cur.length > 1) {
    const worst = Math.max(...cur.map((s) => s.prio));
    const idx = cur.map((s) => s.prio).lastIndexOf(worst);
    cur = cur.filter((_, i) => i !== idx);
  }
  let text = join(cur);
  if (charCount(text) > DESC_LIMIT) {
    text = [...text].slice(0, DESC_LIMIT - 1).join('').replace(/\s+\S*$/, '').trim();
  }
  return text;
}

const VARIANT_LABEL: Record<VariantId, string> = { warm: 'Warm and friendly', professional: 'Professional', short: 'Short and simple' };
const VARIANT_NOTE: Record<VariantId, string> = {
  warm: 'Speaks to the customer directly. Good for salons, clinics, restaurants, coaching and shops.',
  professional: 'Facts first, a calm tone. Good for real estate, agencies and services.',
  short: 'The essentials in a few lines. Good if you want to add more detail yourself.',
};

export function writeVariants(profile: DescProfile, inputs: DescInputs, hits: Result['hits'], warnings: string[]): Variant[] {
  const type = cleanBusinessType(profile.businessType);
  const lang = inputs.lang;
  const noun = (TYPE_NOUN[type] ?? TYPE_NOUN.other)[lang];
  const biz = sanitise(profile.businessName, 100, 'business name', hits as never) || (lang === 'en' ? 'Our business' : lang === 'hinglish' ? 'Hamara business' : 'हमारा बिज़नेस');
  const city = sanitise(profile.city, 60, 'city', []);
  let services = splitList(inputs.services, MAX_SERVICES, 60, 'service', hits);
  if (!services.length) {
    services = GENERIC_SERVICES[lang];
    warnings.push('You did not list any services, so the descriptions use general wording. Add your real services and press Write again.');
  }
  const areas = splitList(inputs.areas, MAX_AREAS, 40, 'area', hits);
  const years = cleanYears(inputs.years);
  const differentRaw = sanitise(inputs.different, 160, 'what makes you different', hits as never);
  if (PROMO_RE.test(differentRaw)) {
    hits.push({ where: 'what makes you different', what: 'promo', text: differentRaw.slice(0, 60) });
    warnings.push('“What makes you different” has a promotion, price or sale word. Google says to focus on details about your business instead, so check it before you paste the description.');
  }
  if (RISKY_WORDS.test(differentRaw)) {
    hits.push({ where: 'what makes you different', what: 'risky', text: differentRaw.slice(0, 60) });
    warnings.push('“What makes you different” has a risky claim word (guarantee, 100%, cure, best in city and similar). Only keep it if you can prove it and the law allows it.');
  }
  const spoken = splitList(inputs.spoken, MAX_SPOKEN, 30, 'language', hits);

  return (['warm', 'professional', 'short'] as VariantId[]).map((id) => {
    const text = assemble(sentences(id, { biz, noun, city, services, areas, years, different: differentRaw, spoken, lang }));
    const front = [...text].slice(0, FRONT_TIP).join('').toLowerCase();
    const frontOk = (!city || front.includes(city.toLowerCase())) && services.some((s) => front.includes(s.toLowerCase().split(' ')[0]));
    const notes = [VARIANT_NOTE[id]];
    if (!frontOk) notes.push(`Tip: the city or your first service is not in the first ${FRONT_TIP} characters. People often read only the start, so move it up when you edit.`);
    return { id, label: VARIANT_LABEL[id], text, chars: charCount(text), frontOk, notes };
  });
}

// ---------------- services list ----------------

export function writeServices(profile: DescProfile, inputs: DescInputs, hits: Result['hits']): ServiceItem[] {
  const lang = inputs.lang;
  const biz = sanitise(profile.businessName, 100, 'business name', []) || (lang === 'en' ? 'us' : lang === 'hinglish' ? 'humse' : 'हमसे');
  const city = sanitise(profile.city, 60, 'city', []);
  const list = splitList(inputs.services, MAX_SERVICES, 60, 'service', hits);
  const where = !city ? '' : lang === 'en' ? ` in ${city}` : lang === 'hinglish' ? ` ${city} mein` : ` ${city} में`;
  return list.map((name) => ({
    name: upperFirst(name),
    description:
      lang === 'en'
        ? `${upperFirst(name)}${where ? ` ${where.trim()}` : ''} from ${biz}. Message us through this profile to ask what is included.`
        : lang === 'hinglish'
          ? `${biz} se ${name}${where}. Kya-kya shamil hai, yeh poochne ke liye is profile se message karein.`
          : `${biz} से ${name}${where}। क्या-क्या शामिल है, यह पूछने के लिए इस प्रोफ़ाइल से संदेश करें।`,
  }));
}

// ---------------- categories ----------------

export function suggestCategories(profile: DescProfile, services: string[]): CategoryIdeas {
  const text = [...services, profile.about].join(' ; ');
  const hit = CATEGORY_IDEAS.find((c) => c.match.test(` ${text} `));
  if (hit) return { primary: hit.primary, more: hit.more.slice(0, 4), guessed: false };
  const t = TYPE_CATEGORY_IDEAS[cleanBusinessType(profile.businessType) || 'other'] ?? TYPE_CATEGORY_IDEAS.other;
  return { primary: t.primary, more: t.more, guessed: true };
}

// ---------------- check a pasted description ----------------

const STOPWORDS = new Set(['this', 'that', 'with', 'from', 'your', 'have', 'will', 'also', 'best', 'more', 'than', 'they', 'were', 'what', 'when', 'where', 'which', 'their', 'about', 'there', 'been', 'into', 'over', 'such', 'only', 'each', 'other', 'hain', 'aur', 'kare', 'karte', 'hamare', 'hamari']);

export function checkDescription(text: string, profile: DescProfile, services: string[]): Issue[] {
  const t = String(text ?? '').trim();
  const issues: Issue[] = [];
  if (!t) return issues;
  const len = charCount(t);
  if (len > DESC_LIMIT) issues.push({ id: 'too-long', status: 'fail', found: `Your description is ${len} characters; Google's limit is ${DESC_LIMIT}, so ${len - DESC_LIMIT} characters over` });
  else if (len < 100) issues.push({ id: 'too-thin', status: 'warn', found: `Your description is only ${len} characters, so it says very little about what you offer and where (our tip: aim for a few full sentences)` });

  if (LINK_IN_TEXT.test(t) || /<\/?[a-z][^>]*>/i.test(t)) issues.push({ id: 'link-or-html', status: 'fail', found: 'It contains a web link, a website name or HTML code. Google says: do not include URLs or HTML code' });
  const promo = t.match(PROMO_RE);
  if (promo) issues.push({ id: 'promo-price', status: 'fail', found: `It has a promotion, price or sale word (“${promo[0].trim()}”). Google says to focus on details about your business instead of promotions, prices or sales` });
  const phone = [...t.matchAll(/(\+?\d[\d\s().-]{7,}\d)/g)].some((m) => m[1].replace(/\D/g, '').length >= 10);
  if (phone || EMAIL_IN_TEXT.test(t)) issues.push({ id: 'contact-in-text', status: 'warn', found: 'It has a phone number or e-mail address. Our tip, not a rule on Google\'s description page: your profile already has a phone field and buttons, so contact details in the description add little' });
  const letters = t.replace(/[^A-Za-z]/g, '');
  const capsWords = (t.match(/\b[A-Z]{4,}\b/g) ?? []).length;
  if ((letters.length > 20 && letters === letters.toUpperCase()) || capsWords >= 2) issues.push({ id: 'shouting-caps', status: 'warn', found: `It has ${capsWords >= 2 ? `${capsWords} words in ALL CAPS` : 'all its text in capitals'}. Our readability tip: plain sentence case looks trustworthy and is easier to read` });
  if (RISKY_WORDS.test(t)) issues.push({ id: 'risky-claims', status: 'warn', found: `It has a risky claim word (“${t.match(RISKY_WORDS)?.[0]}”). Claims must be true and not misleading` });

  const words = t.toLowerCase().match(/[\p{L}]{4,}/gu) ?? [];
  const freq = new Map<string, number>();
  words.filter((w) => !STOPWORDS.has(w)).forEach((w) => freq.set(w, (freq.get(w) ?? 0) + 1));
  const rep = [...freq.entries()].filter(([, n]) => n >= 4).sort((a, b) => b[1] - a[1]);
  const listy = (t.match(/,/g) ?? []).length >= 12;
  if (rep.length || listy) issues.push({ id: 'keyword-stuffing', status: 'warn', found: rep.length ? `The word “${rep[0][0]}” appears ${rep[0][1]} times; repeated keywords read as keyword stuffing (our tip)` : 'It is mostly a long list of comma-separated words (our tip: write sentences a customer would read)' });

  const low = t.toLowerCase();
  const city = profile.city.trim().toLowerCase();
  const missing: string[] = [];
  if (city && !low.includes(city)) missing.push(`your city (${profile.city})`);
  const own = services.map((s) => s.toLowerCase()).filter(Boolean);
  if (own.length && !own.some((s) => low.includes(s.split(' ')[0]))) missing.push('any of the services you listed');
  if (missing.length) issues.push({ id: 'missing-city-services', status: 'warn', found: `It does not mention ${missing.join(' or ')}. Google suggests saying what you offer; a city is our tip for local customers` });
  return issues;
}

export function buildResult(profile: DescProfile, inputs: DescInputs): Result {
  const hits: Result['hits'] = [];
  const warnings: string[] = [];
  const variants = writeVariants(profile, inputs, hits, warnings);
  const services = writeServices(profile, inputs, hits);
  const svcNames = services.map((s) => s.name);
  const categories = suggestCategories(profile, svcNames);
  const issues: Issue[] = [];
  if (inputs.noneYet && !inputs.current.trim()) issues.push({ id: 'no-description', status: 'fail', found: 'You said your profile has no description yet' });
  issues.push(...checkDescription(inputs.current, profile, svcNames));
  return { variants, services, categories, issues, hits, warnings };
}

// ---------------- copy, CSV ----------------

export function allText(r: Result): string {
  const v = r.variants.map((x) => `${x.label} (${x.chars} / ${DESC_LIMIT} characters)\n${x.text}`).join('\n\n---\n\n');
  const s = r.services.map((x) => `${x.name}: ${x.description}`).join('\n');
  const c = `Primary category idea: ${r.categories.primary}\nAdditional category ideas: ${r.categories.more.join(', ') || '-'}\n(Search for these in the category box and pick the exact name Google lists.)`;
  return `DESCRIPTIONS\n\n${v}\n\nSERVICES\n\n${s}\n\nCATEGORIES\n\n${c}`;
}

const csvCell = (v: string) => {
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${s.replace(/"/g, '""')}"`;
};
export function toCsv(r: Result): string {
  const rows: string[][] = [['Part', 'Name', 'Text', 'Characters']];
  r.variants.forEach((v) => rows.push(['Description', v.label, v.text, String(v.chars)]));
  r.services.forEach((s) => rows.push(['Service', s.name, s.description, String(charCount(s.description))]));
  rows.push(['Category idea (primary)', r.categories.primary, 'Search for this in the category box and pick the exact name Google lists', '']);
  r.categories.more.forEach((m) => rows.push(['Category idea (additional)', m, 'Search for this in the category box and pick the exact name Google lists', '']));
  return '﻿' + rows.map((x) => x.map(csvCell).join(',')).join('\r\n');
}

// ---------------- AI prompts and Fix Kit ----------------

export function profileLinesFor(p: DescProfile): string[] {
  const type = labelFor(cleanBusinessType(p.businessType));
  return [
    `Business name: ${p.businessName || 'not given (ask me)'}`,
    `What it offers: ${p.about || 'not given (ask me)'}`,
    `Business type: ${type || 'not given (ask me)'}`,
    `City / market: ${p.city ? `${p.city}, India` : 'India (city not given, ask me)'}`,
  ];
}

export const ISSUE_LABELS: Record<IssueId, string> = {
  'no-description': 'No description on the profile',
  'too-long': 'Description over 750 characters',
  'link-or-html': 'Link or HTML in the description',
  'promo-price': 'Promotion, price or sale words',
  'contact-in-text': 'Phone number or e-mail in the description',
  'shouting-caps': 'ALL CAPS text',
  'risky-claims': 'Risky claim words',
  'keyword-stuffing': 'Repeated keywords',
  'missing-city-services': 'City or services missing',
  'too-thin': 'Description too thin',
};

export function buildFixKit(r: Result, p: DescProfile, inputs: DescInputs, date: string): FixItem[] {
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
    limit: String(DESC_LIMIT),
    front: String(FRONT_TIP),
  };
  const items: FixItem[] = [];
  for (const x of r.issues) {
    const facts = [
      `Services: ${inputs.services.filter(Boolean).join('; ') || 'none listed'}`,
      `Areas served: ${inputs.areas.filter(Boolean).join('; ') || 'none listed'}`,
      `Years in business: ${cleanYears(inputs.years) ?? 'not given'}`,
      `What makes the business different: ${inputs.different.trim() || 'not given'}`,
      `Languages spoken: ${inputs.spoken.filter(Boolean).join('; ') || 'not given'}`,
      `Language to write in: ${LANGS.find((l) => l.value === inputs.lang)?.label ?? 'English'}`,
      `Current description (${charCount(inputs.current)} characters): ${inputs.current.trim() ? `"${inputs.current.trim().slice(0, 900)}"` : 'none'}`,
    ];
    const ctx: FixContext = { toolName: TOOL_NAME, vars: { ...base, found: x.found }, profile: profileLinesFor(p), facts };
    const item = renderFix(TOOL_SLUG, x.id, x.status, x.found, ctx);
    if (!item) continue;
    item.prompt = item.prompt
      .replace(' It reads the public HTML of the page (and of the Google Tag Manager container, if any). It found:', ' It wrote three descriptions from the details I typed and checked my current description, inside my browser. Here is what it found:')
      .replace('- Built on: ', '- Where the text goes: ')
      .replace('Any code in a code block, with the exact place to paste it.', 'Any description text in a code block, ready to paste into Google.');
    items.push(item);
  }
  return items.sort((a, b) => (a.status === 'fail' ? 0 : 1) - (b.status === 'fail' ? 0 : 1));
}

/** A prompt for more description versions (all three variants share it). */
export function buildMorePrompt(p: DescProfile, inputs: DescInputs, v: Variant): string {
  const langLabel = LANGS.find((l) => l.value === inputs.lang)?.label ?? 'English';
  return [
    'ROLE',
    'You are a local marketing writer who writes Google Business Profile descriptions for small businesses in India. You follow Google Business Profile Help: the description is plain, honest and about the business.',
    '',
    'CONTEXT',
    ...profileLinesFor(p).map((l) => `- ${l}`),
    `- Services: ${inputs.services.filter(Boolean).join('; ') || 'not given (ask me)'}`,
    `- Areas served: ${inputs.areas.filter(Boolean).join('; ') || 'not given (ask me)'}`,
    `- Years in business: ${cleanYears(inputs.years) ?? 'not given, do not mention'}`,
    `- What makes us different: ${inputs.different.trim() || 'not given, do not invent anything'}`,
    `- Languages my team speaks: ${inputs.spoken.filter(Boolean).join('; ') || 'not given'}`,
    `- Current draft from the free ${TOOL_NAME} (${v.label}, ${v.chars} characters): "${v.text}"`,
    '',
    'TASK',
    `Write 5 different versions of my description in ${langLabel}, each in a different tone (friendly, professional, short, story-style, question-led).`,
    '',
    'CONSTRAINTS',
    `- Each version at most ${DESC_LIMIT} characters, which is Google's limit for the description. Count the characters and show the count.`,
    `- Put the most important facts (what we are, what we offer, where) in the first ${FRONT_TIP} characters: a readability tip, not a Google rule.`,
    '- Google\'s description rules: no URLs or HTML code, and focus on details about the business instead of promotions, prices or sales. Also: no phone numbers or e-mail addresses (my profile has fields for them), no ALL CAPS, no keyword stuffing, no fake or misleading claims, no guarantees or "cure" claims.',
    '- Use the city name naturally, once or twice at most. Mention only the services and facts above.',
    '- Do not invent years, awards, certificates, ratings, prices, customer names or results. If you need a fact you do not have, ask me first.',
    ...(cleanBusinessType(p.businessType) === 'clinic' ? ['- This is a healthcare business: no promises of results, no patient details, and keep to the advertising rules of the medical council that applies to me.'] : []),
    '',
    'OUTPUT FORMAT',
    '1. The 5 versions, numbered, each ready to paste, with its character count.',
    '2. One line per version saying who it suits best.',
    '3. One line on anything I must check is true before publishing.',
  ].join('\n');
}
