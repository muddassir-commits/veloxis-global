// Tool: Review Reply Writer (/tools/review-reply-writer). Pure functions, used in the browser and in the
// email route. The visitor pastes Google reviews; we split them, guess stars from the words (editable), find the
// topics each review mentions and any risky content (health details, legal threats, personal data, abuse, spam),
// then build 3 reply drafts per review from rule-based phrase banks (no paid AI API). Replies thank by name,
// mention what the reviewer said, apologise without admitting fault on 1-3 stars, take problems offline with the
// business's own contact, never offer anything in return and never argue. Phrases rotate across reviews so no two
// replies read the same. A Fix Kit (official Google sources, steps, AI prompt with the exact review text) covers
// each problem found.
import { cleanBusinessType, labelFor } from './businessProfile';
import { renderFix } from '../fix-kit/render';
import type { FixContext, FixItem } from '../fix-kit/types';
import {
  BANKS, CONTACT_WORDS, EMAIL_RE, HEALTH_RE, LANGS, LEGAL_RE, LENGTH_GUIDE, NEG_WORDS, NEGATION, PHONE_RE, POS_WORDS, PROFANITY_RE, SPAM_RE,
  STRONG_NEG, TONES, TOPICS, type Lang, type Sentiment, type Tone, type Topic,
} from './review-reply-data';

export { LANGS, TONES, LENGTH_GUIDE } from './review-reply-data';
export type { Lang, Tone, Sentiment } from './review-reply-data';

export const TOOL_SLUG = 'review-reply-writer';
export const TOOL_NAME = 'Review Reply Writer';
export const MAX_REVIEWS = 30;
export const MAX_REVIEW_CHARS = 2000;

export interface ReplyProfile {
  businessName: string;
  businessType: string;
  about: string;
  city: string;
  website: string;
  /** Business phone for taking problems offline (shown in negative replies). */
  phone: string;
  phoneIsWhatsApp: boolean;
  email: string;
  /** Optional sign-off, e.g. "Anita, Manager". Google suggests a personal sign-off. */
  signer: string;
}

export interface ReplySettings {
  tone: Tone;
  lang: Lang;
  /** Changes which phrases are picked ("Give me other versions"). */
  seed: number;
}

export interface ReviewInput {
  text: string;
  name: string;
  /** 1-5; null = not chosen yet (we guess). */
  stars: number | null;
  /** The visitor thinks the reviewer was never a customer. */
  notCustomer?: boolean;
  /** Owner reply already on Google (found in a Google paste). */
  ownerReply?: string;
}

export type RiskId = 'health' | 'legal' | 'personal-data' | 'abuse' | 'spam';
export const RISK_LABELS: Record<RiskId, string> = {
  health: 'Health details',
  legal: 'Legal threat or accusation',
  'personal-data': 'Personal data in the review',
  abuse: 'Abusive language',
  spam: 'Looks like spam',
};

export interface ReviewAnalysis {
  index: number;
  text: string;
  name: string;
  firstName: string;
  stars: number;
  starsGuessed: boolean;
  /** How sure the guess is: low when no sentiment words were found. */
  guessConfidence: 'high' | 'low';
  sentiment: Sentiment;
  topics: Topic[];
  risks: RiskId[];
  /** Reply without confirming the reviewer is a patient (clinic, or health details in the review). */
  privacy: boolean;
  notCustomer: boolean;
  ownerReply: string;
  replies: string[];
}

export interface Analysis {
  reviews: ReviewAnalysis[];
  counts: { total: number; positive: number; mixed: number; negative: number; unanswered: number; answered: number };
  genericOwnerReplies: number;
}

// ---------------- Parsing ----------------

const TIME_RE = /(?:^|\s)(a|an|one|\d+)\s+(minute|hour|day|week|month|year)s?\s+ago\b/i;
const META_RE = /^(local guide\b|\d+\s+reviews?\b|\d+\s+photos?\b)|·\s*\d+\s+reviews?/i;
const NOISE_RE = /^(like|share|more|less|report review|helpful\??|translated by google|\(translated by google\)|see original.*|show original|see translation.*|hover to react|new|edited|visited in .*|\d+)$/i;
const OWNER_RE = /^response from the owner/i;
const STAR_RE = /(?:^|\s)([1-5])(?:\.0)?\s*(?:\/\s*5|stars?|out of 5)|(★{1,5})/i;

function starsIn(s: string): number | null {
  const m = s.match(STAR_RE);
  if (!m) return null;
  if (m[2]) return m[2].length;
  return Number(m[1]);
}
const stripStars = (s: string) => s.replace(/^\s*(?:[1-5](?:\.0)?\s*(?:\/\s*5|stars?|out of 5)|★{1,5}☆*)\s*[:\-–]?\s*/i, '');

/** Splits a paste into reviews. Understands a copy from Google Maps / Search (name, "Local Guide", "2 weeks ago",
 *  "Response from the owner"), reviews separated by blank lines, or one review per line. */
export function parseReviews(raw: string): ReviewInput[] {
  const text = raw.replace(/\r/g, '').trim();
  if (!text) return [];
  const lines = text.split('\n').map((l) => l.trim());
  const timeIdx = lines.map((l, i) => (l.length < 80 && TIME_RE.test(l) && !OWNER_RE.test(l) && !(i > 0 && OWNER_RE.test(lines[i - 1])) ? i : -1)).filter((i) => i >= 0);
  const looksGoogle = timeIdx.length > 0 && lines.some((l) => META_RE.test(l) || NOISE_RE.test(l) || OWNER_RE.test(l));
  let out: ReviewInput[] = [];

  if (looksGoogle) {
    // Name line of each review: the nearest line above its time line that is not meta, noise or empty.
    const starts = timeIdx.map((t) => {
      let n = t - 1;
      while (n >= 0 && (META_RE.test(lines[n]) || NOISE_RE.test(lines[n]) || !lines[n] || starsIn(lines[n]) !== null && lines[n].length < 20)) n--;
      return { t, name: n >= 0 && !TIME_RE.test(lines[n]) ? n : t };
    });
    starts.forEach((s, k) => {
      const end = k + 1 < starts.length ? starts[k + 1].name : lines.length;
      const head = lines.slice(s.name, s.t + 1).join(' ');
      const body: string[] = [];
      const owner: string[] = [];
      let inOwner = false;
      for (const l of lines.slice(s.t + 1, end)) {
        if (OWNER_RE.test(l)) {
          inOwner = true;
          continue;
        }
        if (!l || NOISE_RE.test(l) || META_RE.test(l) || (l.length < 40 && TIME_RE.test(l))) continue;
        (inOwner ? owner : body).push(l);
      }
      out.push({
        text: body.join(' ').slice(0, MAX_REVIEW_CHARS),
        name: s.name < s.t ? lines[s.name].slice(0, 60) : '',
        stars: starsIn(head) ?? starsIn(lines[s.t]),
        ownerReply: owner.join(' ').slice(0, MAX_REVIEW_CHARS),
      });
    });
  } else {
    const chunks = /\n\s*\n/.test(text) ? text.split(/\n\s*\n/) : text.split('\n');
    out = chunks
      .map((c) => c.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .map((c) => ({ text: stripStars(c).slice(0, MAX_REVIEW_CHARS), name: '', stars: starsIn(c.slice(0, 20)) }));
  }
  return out.filter((r) => r.text || r.stars).slice(0, MAX_REVIEWS);
}

// ---------------- Analysis ----------------

export function firstNameOf(name: string): string {
  const n = name.replace(/[^\p{L}\s.'-]/gu, ' ').trim();
  if (!n || /google user|anonymous|^a\s/i.test(n)) return '';
  const first = n.split(/\s+/).find((w) => w.replace(/\./g, '').length > 1) ?? '';
  return first ? first[0].toUpperCase() + first.slice(1).toLowerCase() : '';
}

/** Positive and negative word counts, with simple negation ("not good" counts as negative). */
export function sentimentScore(text: string): { pos: number; neg: number } {
  let pos = 0;
  let neg = 0;
  for (const m of text.matchAll(POS_WORDS)) {
    const before = text.slice(Math.max(0, (m.index ?? 0) - 20), m.index);
    if (NEGATION.test(before)) neg++;
    else pos++;
  }
  for (const m of text.matchAll(NEG_WORDS)) {
    const before = text.slice(Math.max(0, (m.index ?? 0) - 20), m.index);
    if (!NEGATION.test(before)) neg++;
  }
  return { pos, neg };
}

export function guessStars(text: string): { stars: number; confidence: 'high' | 'low' } {
  const score = sentimentScore(text);
  const pos = score.pos;
  const neg = score.neg + (PROFANITY_RE.test(text) ? 2 : 0);
  if (!pos && !neg) return { stars: 3, confidence: 'low' };
  if (STRONG_NEG.test(text) && pos <= neg) return { stars: 1, confidence: 'high' };
  if (neg && !pos) return { stars: neg >= 2 ? 1 : 2, confidence: 'high' };
  if (pos && !neg) return { stars: pos >= 2 ? 5 : 4, confidence: pos >= 2 ? 'high' : 'low' };
  if (pos > neg) return { stars: 4, confidence: 'low' };
  if (neg > pos) return { stars: 2, confidence: 'low' };
  return { stars: 3, confidence: 'low' };
}

export const sentimentOf = (stars: number): Sentiment => (stars <= 2 ? 'negative' : stars === 3 ? 'mixed' : 'positive');

export function topicsIn(text: string, businessType: string): Topic[] {
  return TOPICS.filter((t) => (!t.types || t.types.includes(businessType)) && t.re.test(text));
}

export function risksIn(text: string, businessType: string): RiskId[] {
  const r: RiskId[] = [];
  if (HEALTH_RE.test(text) && (businessType === 'clinic' || /\b(doctor|clinic|hospital|patient)\b/i.test(text))) r.push('health');
  if (LEGAL_RE.test(text)) r.push('legal');
  if (EMAIL_RE.test(text) || PHONE_RE.test(text)) r.push('personal-data');
  if (PROFANITY_RE.test(text)) r.push('abuse');
  if (SPAM_RE.test(text)) r.push('spam');
  return r;
}

const GENERIC_REPLY = /^(thanks?( you)?( so much| a lot)?( for (the|your) (review|feedback|rating|kind words))?|thank you|thanks|welcome|🙏|😊)[\s.!🙏😊]*$/i;

export function analyse(inputs: ReviewInput[], profile: ReplyProfile, settings: ReplySettings): Analysis {
  const type = cleanBusinessType(profile.businessType);
  const reviews = inputs.slice(0, MAX_REVIEWS).map((r, i): ReviewAnalysis => {
    const text = r.text.slice(0, MAX_REVIEW_CHARS);
    const guess = guessStars(text);
    const stars = r.stars && r.stars >= 1 && r.stars <= 5 ? Math.round(r.stars) : guess.stars;
    const risks = risksIn(text, type);
    const a: ReviewAnalysis = {
      index: i,
      text,
      name: r.name.slice(0, 60),
      firstName: firstNameOf(r.name),
      stars,
      starsGuessed: !r.stars,
      guessConfidence: r.stars ? 'high' : guess.confidence,
      sentiment: sentimentOf(stars),
      topics: topicsIn(text, type),
      risks,
      privacy: type === 'clinic' || risks.includes('health'),
      notCustomer: !!r.notCustomer || risks.includes('spam'),
      ownerReply: (r.ownerReply ?? '').slice(0, MAX_REVIEW_CHARS),
      replies: [],
    };
    a.replies = [0, 1, 2].map((v) => writeReply(a, profile, settings, v));
    return a;
  });
  const owned = reviews.filter((r) => r.ownerReply);
  return {
    reviews,
    counts: {
      total: reviews.length,
      positive: reviews.filter((r) => r.sentiment === 'positive').length,
      mixed: reviews.filter((r) => r.sentiment === 'mixed').length,
      negative: reviews.filter((r) => r.sentiment === 'negative').length,
      answered: owned.length,
      unanswered: reviews.length - owned.length,
    },
    genericOwnerReplies: owned.filter((r) => GENERIC_REPLY.test(r.ownerReply.trim()) || owned.filter((o) => o.ownerReply.trim().toLowerCase() === r.ownerReply.trim().toLowerCase()).length > 1).length,
  };
}

// ---------------- Reply writing ----------------

/** Picks from a bank so the same review gets different options per variant, and neighbouring reviews differ. */
function pick<T>(bank: T[], review: number, variant: number, seed: number, salt: number): T {
  const n = bank.length;
  return bank[(((review * 5 + variant * 7 + seed * 3 + salt * 11) % n) + n) % n];
}

export function contactText(p: ReplyProfile, lang: Lang): string {
  const w = CONTACT_WORDS[lang];
  const parts: string[] = [];
  if (p.phone.trim()) parts.push(p.phoneIsWhatsApp ? `${w.whatsapp} ${p.phone.trim()}` : p.phone.trim());
  if (p.email.trim()) parts.push(parts.length ? `${w.email} ${p.email.trim()}` : p.email.trim());
  return parts.join(` ${w.or} `);
}

function joinTopics(t: string[], lang: Lang): string {
  if (t.length <= 1) return t[0] ?? '';
  return `${t[0]} ${BANKS[lang].and} ${t[1]}`;
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function fillText(s: string, v: Record<string, string>, lang: Lang): string {
  const out = s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');
  return lang === 'hi' ? out : cap(out);
}

/** One reply draft. variant 0 = standard, 1 = topic first, 2 = shorter (no closing line). */
export function writeReply(r: ReviewAnalysis, p: ReplyProfile, s: ReplySettings, variant: number): string {
  const lang = s.lang;
  const b = BANKS[lang];
  const type = cleanBusinessType(p.businessType);
  const i = r.index;
  const pk = <T,>(bank: T[], salt: number) => pick(bank, i, variant, s.seed, salt);
  const contact = contactText(p, lang);
  const business = p.businessName.trim() || (lang === 'hi' ? 'हमें' : lang === 'hinglish' ? 'humein' : 'us');
  // Clinical topics are never mentioned; in privacy mode only non-clinical topics stay.
  const topics = r.topics.filter((t) => !t.clinical).slice(0, 2);
  const legal = r.risks.includes('legal');
  const mention = r.privacy || legal || r.risks.includes('abuse') ? [] : topics;
  const posTopic = joinTopics(mention.map((t) => t.pos[lang]), lang);
  const negTopic = joinTopics(mention.map((t) => t.neg[lang]), lang);
  const name = r.firstName;
  const v: Record<string, string> = { name, business, contact, topic: r.sentiment === 'positive' ? posTopic : negTopic };
  const signer = p.signer.trim();
  const sign = signer ? `– ${signer}${p.businessName.trim() ? `, ${p.businessName.trim()}` : ''}` : p.businessName.trim() ? `– ${CONTACT_WORDS[lang].team} ${p.businessName.trim()}` : '';
  const offline = () => (contact ? pk(b.offline, 6) : pk(b.offlineNoContact, 6));

  if (s.tone === 'short') {
    const nameComma = name ? (lang === 'hi' ? ` ${name} जी` : lang === 'hinglish' ? ` ${name} ji` : ` ${name}`) : '';
    let bank: string[];
    if (r.sentiment === 'negative' || r.notCustomer || legal) bank = contact ? b.short.neg : b.short.private.slice(0, 1);
    else if (r.privacy) bank = contact ? b.short.private : b.short.private.slice(0, 1);
    else if (r.sentiment === 'mixed') bank = v.topic ? b.short.mixed : b.short.private.slice(0, 1);
    else bank = v.topic ? b.short.pos : b.short.pos.filter((x) => !x.includes('{topic}'));
    const line = fillText(pk(bank, 1), { ...v, nameComma }, lang);
    const extra = r.sentiment === 'negative' && !contact ? ` ${fillText(pk(b.offlineNoContact, 2), v, lang)}` : '';
    return [line + extra, variant === 2 ? '' : sign].filter(Boolean).join(' ').trim();
  }

  const tone = s.tone;
  const greet = fillText(name ? pk(b.greetName[tone], 0) : pk(b.greetNone[tone], 0), v, lang);
  const parts: string[] = [];

  if (r.notCustomer) {
    parts.push(pk(b.thanksNeg, 1), pk(b.notFound, 2), offline());
  } else if (legal) {
    parts.push(pk(b.thanksNeg, 1), r.privacy ? pk(b.privateApology, 2) : pk(b.apology, 2), pk(b.legal, 3), offline());
  } else if (r.sentiment === 'negative') {
    const apology = r.privacy || r.risks.includes('abuse') ? pk(b.privateApology, 2) : pk(b.apology, 2);
    const topicLine = v.topic ? pk(b.topicNeg, 3) : '';
    if (variant === 1 && topicLine) parts.push(apology, topicLine, pk(b.thanksNeg, 1), offline());
    else parts.push(pk(b.thanksNeg, 1), apology, topicLine, offline());
    if (variant === 0) parts.push(pk(b.closeNeg, 7));
  } else if (r.sentiment === 'mixed') {
    const topicLine = v.topic ? pk(b.topicNeg, 3) : '';
    parts.push(pk(b.thanksNeg, 1), pk(b.mixedOpen, 4), topicLine, offline());
    if (variant === 0) parts.push(pk(b.closeNeg, 7));
  } else {
    const thanks = pk(b.thanksPos[tone], 1);
    const body = r.privacy ? pk(b.privatePos, 4) : v.topic ? pk(b.topicPos, 4) : pk(b.noTopicPos, 4);
    if (variant === 1) parts.push(body, thanks);
    else parts.push(thanks, body);
    if (variant !== 2) {
      const closings = (type && b.closePos[type]) || b.closePos.default;
      parts.push(pk(r.privacy ? b.closePos.clinic : closings, 5));
    }
  }
  const sentences = parts.filter(Boolean).map((x) => fillText(x, v, lang));
  return [greet, sentences.join(' '), sign].filter(Boolean).join('\n').trim();
}

// ---------------- Outputs ----------------

const csvCell = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;

export function toCsv(a: Analysis): string {
  const head = ['Review #', 'Reviewer', 'Stars', 'Review', 'Topics', 'Risks', 'Reply 1', 'Reply 2', 'Reply 3'];
  const rows = a.reviews.map((r) => [
    r.index + 1, r.name, r.stars, r.text, r.topics.map((t) => t.label).join('; '), r.risks.map((x) => RISK_LABELS[x]).join('; '), ...r.replies,
  ]);
  return '﻿' + [head, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export function allRepliesText(a: Analysis, variant = 0): string {
  return a.reviews.map((r) => `Review ${r.index + 1}${r.name ? ` (${r.name})` : ''}, ${r.stars}★\n${r.replies[variant]}`).join('\n\n---\n\n');
}

export function profileLinesFor(p: ReplyProfile): string[] {
  const type = labelFor(cleanBusinessType(p.businessType));
  return [
    `Business name: ${p.businessName || 'not given (ask me)'}`,
    `What it offers: ${p.about || 'not given (ask me)'}`,
    `Business type: ${type || 'not given (ask me)'}`,
    `City / market: ${p.city ? `${p.city}, India` : 'India (city not given, ask me)'}`,
    `Contact to use in replies: ${contactText(p, 'en') || 'none given (ask me)'}`,
  ];
}

const quote = (r: ReviewAnalysis) => `Review ${r.index + 1}${r.name ? ` by ${r.firstName || 'the reviewer'}` : ''} (${r.stars} star${r.stars === 1 ? '' : 's'}): "${r.text.slice(0, 700) || '(no text, rating only)'}"`;

/** A detailed prompt for one review, to get more versions in ChatGPT, Claude or Gemini. */
export function buildReviewPrompt(r: ReviewAnalysis, p: ReplyProfile, s: ReplySettings): string {
  const langLabel = LANGS.find((l) => l.value === s.lang)?.label ?? 'English';
  const toneLabel = TONES.find((t) => t.value === s.tone)?.label ?? 'Warm';
  return [
    'ROLE',
    'You are a customer experience manager who writes replies to Google reviews for small businesses in India. You follow Google Business Profile Help: replies are short, specific, polite and conversational, never promotional.',
    '',
    'CONTEXT',
    ...profileLinesFor(p).map((l) => `- ${l}`),
    `- The review I must answer: ${quote(r)}`,
    `- Topics it mentions: ${r.topics.filter((t) => !t.clinical).map((t) => t.label).join(', ') || 'none detected'}`,
    `- Risks found: ${r.risks.map((x) => RISK_LABELS[x]).join(', ') || 'none'}`,
    r.ownerReply ? `- Our current reply on Google: "${r.ownerReply.slice(0, 400)}"` : '- We have not replied yet.',
    '',
    'TASK',
    `Write 5 different replies to this review in ${langLabel}, ${toneLabel.toLowerCase()} tone. Each must thank the reviewer${r.firstName ? ` by first name (${r.firstName})` : ''} and refer to what they actually said.`,
    '',
    'CONSTRAINTS',
    '- Never offer a discount, gift, refund or anything else in exchange for changing or removing the review, and no promotions in the reply.',
    '- Never argue, blame the customer or say they are lying.',
    r.sentiment !== 'positive' ? `- Apologise for how they feel without admitting fault or liability, and invite them to continue offline${contactText(p, 'en') ? ` at ${contactText(p, 'en')}` : ''}.` : '- Keep it warm and specific; no generic "thanks for the review".',
    r.privacy ? '- This is a healthcare business: do not confirm the reviewer is or was a patient, and do not mention any treatment, condition, visit or health detail, even if they did.' : '- Do not repeat any personal detail from the review (phone, email, order or booking numbers).',
    r.risks.includes('legal') ? '- The review mentions legal action or an accusation: keep the reply neutral and short, admit nothing, and add a note telling me to check with my lawyer before posting.' : '- Keep each reply under about 450 characters.',
    '- Do not invent facts about what happened.',
    '',
    'OUTPUT FORMAT',
    '1. The 5 replies, numbered, each ready to paste into Google.',
    '2. For each, one line on when to use it.',
    '3. If something in the review needs checking before replying (an order, a booking, a staff member), list it.',
  ].join('\n');
}

// ---------------- Fix Kit ----------------

export type ProblemId = 'negative-unanswered' | 'generic-replies' | 'clinic-privacy' | 'legal-threat' | 'personal-data' | 'fake-review' | 'abusive-review' | 'no-contact';
export const PROBLEM_LABELS: Record<ProblemId, string> = {
  'negative-unanswered': 'Negative reviews to answer',
  'generic-replies': 'Generic owner replies',
  'clinic-privacy': 'Health details: privacy risk',
  'legal-threat': 'Legal threat or accusation',
  'personal-data': 'Personal data in a review',
  'fake-review': 'Possible fake or spam review',
  'abusive-review': 'Abusive or offensive review',
  'no-contact': 'No contact for taking problems offline',
};

export function buildFixKit(a: Analysis, p: ReplyProfile, date: string): FixItem[] {
  const type = cleanBusinessType(p.businessType);
  const host = p.website.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  const base: Record<string, string> = {
    url: p.website || 'no website given',
    host: host || 'my website',
    platform: 'Google Business Profile (Google Search and Maps)',
    businessType: labelFor(type) || 'business',
    businessName: p.businessName || 'my business',
    city: p.city || 'my city',
    contact: contactText(p, 'en') || 'none given',
    date,
    total: String(a.counts.total),
  };
  const problems: { id: ProblemId; status: 'fail' | 'warn'; reviews: ReviewAnalysis[]; found: string }[] = [];
  const add = (id: ProblemId, status: 'fail' | 'warn', reviews: ReviewAnalysis[], found: string) => problems.push({ id, status, reviews, found });
  const list = (rs: ReviewAnalysis[]) => rs.map((r) => `#${r.index + 1}`).join(', ');

  const neg = a.reviews.filter((r) => r.sentiment !== 'positive' && !r.ownerReply);
  if (neg.length) add('negative-unanswered', neg.some((r) => r.stars <= 2) ? 'fail' : 'warn', neg, `${neg.length} review${neg.length === 1 ? '' : 's'} with 1-3 stars and no owner reply (${list(neg)})`);
  if (a.genericOwnerReplies) {
    const g = a.reviews.filter((r) => r.ownerReply && (GENERIC_REPLY.test(r.ownerReply.trim()) || a.reviews.filter((o) => o.ownerReply && o.ownerReply.trim().toLowerCase() === r.ownerReply.trim().toLowerCase()).length > 1));
    add('generic-replies', 'warn', g, `${a.genericOwnerReplies} existing owner repl${a.genericOwnerReplies === 1 ? 'y is' : 'ies are'} generic or copied word for word (${list(g)})`);
  }
  const health = a.reviews.filter((r) => r.risks.includes('health') || (type === 'clinic' && r.ownerReply && HEALTH_RE.test(r.ownerReply)));
  if (health.length) {
    const leaking = health.filter((r) => r.ownerReply && HEALTH_RE.test(r.ownerReply));
    add('clinic-privacy', leaking.length ? 'fail' : 'warn', health, leaking.length ? `${leaking.length} existing owner repl${leaking.length === 1 ? 'y mentions' : 'ies mention'} health or treatment details (${list(leaking)})` : `${health.length} review${health.length === 1 ? '' : 's'} mention health or treatment details (${list(health)})`);
  }
  const legal = a.reviews.filter((r) => r.risks.includes('legal'));
  if (legal.length) add('legal-threat', 'fail', legal, `${legal.length} review${legal.length === 1 ? '' : 's'} mention legal action, police, fraud or cheating (${list(legal)})`);
  const pd = a.reviews.filter((r) => r.risks.includes('personal-data'));
  if (pd.length) add('personal-data', 'warn', pd, `${pd.length} review${pd.length === 1 ? '' : 's'} contain a phone number or email address (${list(pd)})`);
  const fake = a.reviews.filter((r) => r.notCustomer);
  if (fake.length) add('fake-review', 'warn', fake, `${fake.length} review${fake.length === 1 ? '' : 's'} marked as not a real customer or looking like spam (${list(fake)})`);
  const abuse = a.reviews.filter((r) => r.risks.includes('abuse'));
  if (abuse.length) add('abusive-review', 'warn', abuse, `${abuse.length} review${abuse.length === 1 ? '' : 's'} use abusive or offensive words (${list(abuse)})`);
  if (!contactText(p, 'en') && a.reviews.some((r) => r.sentiment !== 'positive')) add('no-contact', 'warn', [], 'No business phone, WhatsApp or email was given, so replies to unhappy reviewers cannot say where to reach you');

  const items: FixItem[] = [];
  for (const x of problems) {
    const facts = [
      `Reviews pasted: ${a.counts.total} (positive ${a.counts.positive}, mixed ${a.counts.mixed}, negative ${a.counts.negative}; ${a.counts.answered} already have an owner reply)`,
      ...x.reviews.slice(0, 5).map((r) => quote(r) + (r.ownerReply ? ` Our current reply: "${r.ownerReply.slice(0, 300)}"` : '')),
    ];
    const vars = { ...base, count: String(x.reviews.length), reviews: list(x.reviews) || 'none', found: x.found };
    const ctx: FixContext = { toolName: TOOL_NAME, vars, profile: profileLinesFor(p), facts };
    const item = renderFix(TOOL_SLUG, x.id, x.status, x.found, ctx);
    if (!item) continue;
    item.prompt = item.prompt
      .replace(' It reads the public HTML of the page (and of the Google Tag Manager container, if any). It found:', ' It worked on Google reviews I pasted, inside my browser. Here is what it found, with the exact review text:')
      .replace('- Built on: ', '- Where the reviews are: ')
      .replace('Any code in a code block, with the exact place to paste it.', 'Any reply text in a code block, ready to paste into Google.');
    items.push(item);
  }
  return items.sort((a1, b1) => (a1.status === 'fail' ? 0 : 1) - (b1.status === 'fail' ? 0 : 1));
}

/** Length status for the character counter. */
export function lengthNote(text: string, tone: Tone): { chars: number; over: boolean; limit: number } {
  const chars = [...text].length;
  return { chars, over: chars > LENGTH_GUIDE[tone], limit: LENGTH_GUIDE[tone] };
}
