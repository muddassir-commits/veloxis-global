// Tool: Google Review Link and QR (/tools/google-review-link).
// No Google API key is used. The visitor brings their own review link (copied from their Business Profile,
// "Get more reviews" / "Ask for reviews") or a Place ID (from Google's official Place ID Finder). This file
// checks that the link is an official Google link, builds the clean link, the review-request messages and the
// Fix Kit. Pure functions, no network: used in the browser and in the report API.
//
// Sources (checked 9 Dec 2026):
// - Google Business Profile Help, "Create a Google link or QR code to request reviews":
//   https://support.google.com/business/answer/16816815 (business.google.com > Read reviews > Get more reviews > Copy).
// - Google Maps Platform, "Place IDs" + Place ID Finder: https://developers.google.com/maps/documentation/places/web-service/place-id
// - Google Maps Platform, "Link to Google Maps": the Places API returns a "write a review" link
//   (googleMapsLinks.writeAReviewUri) of the form https://www.google.com/maps/place//data=...!12e1.
// - The Place ID link https://search.google.com/local/writereview?placeid=<ID> was published in an older Google
//   Business Profile help article that Google has since removed; it is NOT in Google's current docs. We build it
//   only as a fallback, label it that way and ask the visitor to test it.
import type { FixContext, FixItem } from '../fix-kit/types';
import { fill, renderFix } from '../fix-kit/render';
import { labelFor, cleanBusinessType } from './businessProfile';

export const TOOL_SLUG = 'google-review-link';
export const TOOL_NAME = 'Google Review Link and QR';

export const OFFICIAL = {
  getReviews: 'https://support.google.com/business/answer/16816815',
  reviewTips: 'https://support.google.com/business/answer/7035772',
  policy: 'https://support.google.com/contributionpolicy/answer/7400114',
  placeIdFinder: 'https://developers.google.com/maps/documentation/places/web-service/place-id',
  verify: 'https://support.google.com/business/answer/7107242',
  replyReviews: 'https://support.google.com/business/answer/3474050',
} as const;

export type LinkKind = 'review-short' | 'writereview' | 'maps-review' | 'maps-share' | 'kg-share';

export type ParsedLink =
  | { ok: true; url: string; kind: LinkKind; placeId?: string; notes: string[] }
  | { ok: false; error: string };

/** Kinds that open the review box directly. The others open the listing (customer must tap "Write a review"). */
export const OPENS_REVIEW_BOX: Record<LinkKind, boolean> = {
  'review-short': true,
  writereview: true,
  'maps-review': true,
  'maps-share': false,
  'kg-share': false,
};

export const KIND_LABEL: Record<LinkKind, string> = {
  'review-short': 'Google Business Profile review link (from “Get more reviews”)',
  writereview: 'Google review link built from a Place ID',
  'maps-review': 'Google Maps “write a review” link',
  'maps-share': 'Google Maps share link (opens your listing, not the review box)',
  'kg-share': 'Google Search share link (opens your listing, not the review box)',
};

const PLACE_ID_RE = /^[A-Za-z0-9_-]{16,300}$/;
const GOOGLE_HOST_RE = /^(www\.)?google\.(com|co\.in|co\.uk|ae|com\.au|ca|co\.nz|com\.sg|de|fr|es|it|nl|ie)$/;

export function cleanPlaceId(raw: string): string {
  return String(raw || '').trim().replace(/^place_id:/i, '').replace(/\s+/g, '');
}

export function placeIdError(id: string): string {
  if (!id) return 'Paste your Place ID first.';
  if (!PLACE_ID_RE.test(id)) return 'That does not look like a Place ID. It is one long word of letters, numbers, - and _ (often starting “ChIJ”), with no spaces or links.';
  return '';
}

/** Builds the Place ID review link (fallback; see the note at the top of this file). */
export function linkFromPlaceId(raw: string): ParsedLink {
  const id = cleanPlaceId(raw);
  const err = placeIdError(id);
  if (err) return { ok: false, error: err };
  const notes = ['Built from your Place ID. This link format is widely used but is not in Google’s current help pages, so open it once on your phone before you print anything.'];
  if (!/^(ChIJ|GhIJ|EiI|Ei)/.test(id)) notes.push('Most business Place IDs start with “ChIJ”. Yours does not: check that you copied the ID of your business, not of an area or a street.');
  return { ok: true, url: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(id)}`, kind: 'writereview', placeId: id, notes };
}

/** Checks a pasted link: official Google hosts only, https, no passwords, no odd ports. Returns a clean link. */
export function parseReviewLink(input: string): ParsedLink {
  let raw = String(input || '').trim().slice(0, 600);
  if (!raw) return { ok: false, error: 'Paste the review link you copied from your Business Profile.' };
  // People sometimes paste a whole message: take the first http(s) link or g.page/maps link in it.
  const found = raw.match(/(https?:\/\/[^\s"'<>]+)|((?:g\.page|maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs|search\.google\.com|(?:www\.)?google\.[a-z.]+\/maps)[^\s"'<>]*)/i);
  if (found) raw = found[0];
  if (PLACE_ID_RE.test(raw) && /^(ChIJ|GhIJ)/.test(raw)) return linkFromPlaceId(raw);
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = `https://${raw}`;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return { ok: false, error: 'That is not a web link. Copy the link again with the Copy button in your Business Profile.' };
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return { ok: false, error: 'Only https:// links from Google are accepted.' };
  if (u.username || u.password || (u.port && u.port !== '443' && u.port !== '80')) return { ok: false, error: 'That link has unusual parts in it. Copy it again from your Business Profile.' };
  const host = u.hostname.toLowerCase();
  const path = u.pathname.replace(/\/+$/, '');
  const notes: string[] = [];

  if (host === 'g.page') {
    const r = path.match(/^\/r\/([A-Za-z0-9_-]{6,200})(\/review)?$/);
    if (r) {
      if (!r[2]) notes.push('We added “/review” to the end so the link opens the review box directly.');
      return { ok: true, url: `https://g.page/r/${r[1]}/review`, kind: 'review-short', notes };
    }
    const named = path.match(/^\/([A-Za-z0-9_-]{2,100})\/review$/);
    if (named) return { ok: true, url: `https://g.page/${named[1]}/review`, kind: 'review-short', notes };
    if (/^\/[A-Za-z0-9_/-]{2,200}$/.test(path)) {
      return { ok: true, url: `https://g.page${path}`, kind: 'maps-share', notes: ['This g.page link opens your profile, not the review box. Copy the link from “Get more reviews” instead (steps below).'] };
    }
    return { ok: false, error: 'That g.page link is not complete. Copy it again from “Get more reviews”.' };
  }

  if (host === 'search.google.com' && /^\/local\/(writereview|reviews)$/.test(path)) {
    const id = cleanPlaceId(u.searchParams.get('placeid') || '');
    if (!PLACE_ID_RE.test(id)) return { ok: false, error: 'That review link is missing a valid Place ID after “placeid=”.' };
    const built = linkFromPlaceId(id);
    if (built.ok && path.endsWith('/reviews')) built.notes.unshift('Your link opened the list of reviews; we changed it to open the “write a review” box.');
    return built;
  }

  if (GOOGLE_HOST_RE.test(host) && path.startsWith('/maps')) {
    const clean = `https://www.google.com${u.pathname}${u.search}`.slice(0, 500);
    if (/!12e1/.test(u.pathname + u.search)) return { ok: true, url: clean, kind: 'maps-review', notes };
    const pid = u.searchParams.get('query_place_id') || u.searchParams.get('place_id');
    if (pid && PLACE_ID_RE.test(pid)) {
      const built = linkFromPlaceId(pid);
      if (built.ok) built.notes.unshift('Your Maps link had a Place ID in it, so we built a review link from it.');
      return built;
    }
    return { ok: true, url: clean, kind: 'maps-share', notes: ['This Google Maps link opens your listing, not the review box. Customers then have to find “Write a review” themselves.'] };
  }

  if (host === 'maps.app.goo.gl' && /^\/[A-Za-z0-9_-]{4,100}$/.test(path)) {
    return { ok: true, url: `https://maps.app.goo.gl${path}`, kind: 'maps-share', notes: ['This is a Google Maps share link: it opens your listing, not the review box.'] };
  }
  if (host === 'goo.gl' && /^\/maps\/[A-Za-z0-9_-]{4,100}$/.test(path)) {
    return { ok: true, url: `https://goo.gl${path}`, kind: 'maps-share', notes: ['This is an old Google Maps share link: it opens your listing, not the review box.'] };
  }
  if (host === 'g.co' && /^\/kgs\/[A-Za-z0-9_-]{4,100}$/.test(path)) {
    return { ok: true, url: `https://g.co${path}`, kind: 'kg-share', notes: ['This is a Google Search share link: it opens your business panel, not the review box.'] };
  }
  if (host === 'business.google.com') {
    return { ok: false, error: 'This is your own dashboard link: customers cannot open it. Use the link from Read reviews > Get more reviews instead.' };
  }
  if (/(^|\.)google\.[a-z.]+$/.test(host) || host.endsWith('.goo.gl')) {
    return { ok: false, error: 'This Google link is not a review link. Copy the link from Read reviews > Get more reviews (steps below).' };
  }
  return { ok: false, error: 'Only official Google review links are accepted (g.page/r/…, search.google.com/local/writereview…, or a Google Maps link).' };
}

// ---------------------------------------------------------------- business details and plan

export type AskPlan = 'everyone' | 'happy-only' | 'incentive' | 'not-sure';
export const ASK_PLANS: { value: AskPlan; label: string }[] = [
  { value: 'everyone', label: 'Every customer, after the visit or job' },
  { value: 'happy-only', label: 'Only customers who seem happy' },
  { value: 'incentive', label: 'With a discount, gift or offer for reviewing' },
  { value: 'not-sure', label: 'Not decided yet' },
];
export type Verified = 'yes' | 'no' | 'not-sure';

export interface ReviewProfile {
  businessName: string;
  businessType: string;
  city: string;
  about: string;
  website: string;
  verified: Verified;
  askPlan: AskPlan;
}

export type Lang = 'en' | 'hinglish' | 'hi';
export const LANGS: { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'hinglish', label: 'Hinglish' },
  { value: 'hi', label: 'हिन्दी' },
];

export interface ReviewMessages {
  whatsapp: string;
  sms: string;
  emailSubject: string;
  emailBody: string;
  counter: string;
}

/**
 * Review-request messages. Every one follows Google's fake engagement policy: same message for every
 * customer, no reward, no star rating asked for, no "only if you are happy", honest review good or bad,
 * and a private way to raise a problem offered next to (never instead of) the Google link.
 */
export function buildMessages(nameIn: string, link: string, lang: Lang): ReviewMessages {
  const name = nameIn.trim() || (lang === 'hi' ? 'हमारी टीम' : 'our team');
  if (lang === 'hinglish') {
    return {
      whatsapp: `Hi {customer}, ${name} choose karne ke liye thank you!\n\nAapka experience kaisa raha? Agar 1 minute ho, toh Google par apna honest review likh dijiye. Jo bhi sach mein laga, achha ya bura, wahi likhiye. Isse humein behtar banne mein aur doosre logon ko sahi choice karne mein madad milti hai.\n\n${link}\n\nKuch theek nahi laga toh isi number par reply kariye, hum khud baat karenge.`,
      sms: `${name}: thank you! Google par apna honest review dena chahein toh yeh link hai: ${link} Koi problem ho toh isi number par reply karein.`,
      emailSubject: `${name} ke saath aapka experience kaisa raha?`,
      emailBody: `Namaste {customer},\n\n${name} choose karne ke liye dhanyavaad.\n\nAgar aapke paas 1 minute ho, toh Google par apna honest review likh dijiye. Achha ya bura, jo bhi aapka asli experience hai, wahi likhiye. Isse humein sudhaarne mein aur doosre customers ko sahi faisla lene mein madad milti hai.\n\nReview likhne ka link: ${link}\n\nAgar kuch theek nahi laga, toh is email ka reply kijiye. Hum khud aapse baat karenge.\n\nDhanyavaad,\n${name}`,
      counter: `"Aane ke liye thank you! Agar aapko time mile, toh counter par rakha yeh QR code scan karke Google par apna honest review de dijiye. Jo bhi sach mein laga, wahi likhiye. Abhi zaroori nahi, ghar jaakar bhi de sakte hain."`,
    };
  }
  if (lang === 'hi') {
    return {
      whatsapp: `नमस्ते {customer}, ${name} को चुनने के लिए धन्यवाद!\n\nआपका अनुभव कैसा रहा? अगर एक मिनट हो, तो Google पर अपना सच्चा रिव्यू लिखिए। अच्छा या बुरा, जो भी आपको सच में लगा, वही लिखिए। इससे हमें बेहतर बनने में और दूसरों को सही चुनाव करने में मदद मिलती है।\n\n${link}\n\nअगर कुछ ठीक नहीं लगा, तो इसी नंबर पर जवाब दीजिए, हम खुद बात करेंगे।`,
      sms: `${name}: धन्यवाद! Google पर अपना सच्चा रिव्यू देना चाहें तो यह लिंक है: ${link} कोई समस्या हो तो इसी नंबर पर जवाब दें।`,
      emailSubject: `${name} के साथ आपका अनुभव कैसा रहा?`,
      emailBody: `नमस्ते {customer},\n\n${name} को चुनने के लिए धन्यवाद।\n\nअगर आपके पास एक मिनट हो, तो Google पर अपना सच्चा रिव्यू लिखिए। अच्छा या बुरा, जो भी आपका असली अनुभव है, वही लिखिए। इससे हमें सुधार करने में और दूसरे ग्राहकों को सही फ़ैसला लेने में मदद मिलती है।\n\nरिव्यू लिखने का लिंक: ${link}\n\nअगर कुछ ठीक नहीं लगा, तो इस ईमेल का जवाब दीजिए। हम खुद आपसे बात करेंगे।\n\nधन्यवाद,\n${name}`,
      counter: `"आने के लिए धन्यवाद! अगर आपको समय मिले, तो काउंटर पर रखा यह QR कोड स्कैन करके Google पर अपना सच्चा रिव्यू दीजिए। जो भी सच में लगा, वही लिखिए। अभी ज़रूरी नहीं, घर जाकर भी दे सकते हैं।"`,
    };
  }
  return {
    whatsapp: `Hi {customer}, thank you for choosing ${name}!\n\nHow was your experience? If you have a minute, please share an honest review on Google. Good or bad, write what you really felt. It helps us improve and helps others choose.\n\n${link}\n\nIf anything was not right, just reply here and we will sort it out with you.`,
    sms: `Thank you for choosing ${name}. If you'd like to share an honest review on Google: ${link} Any problem? Reply to this number.`,
    emailSubject: `How was your experience with ${name}?`,
    emailBody: `Hi {customer},\n\nThank you for choosing ${name}.\n\nIf you have a minute, we would value an honest review on Google. Whatever your experience was, good or bad, please write it as it was. It helps us improve and helps other people decide.\n\nWrite a review: ${link}\n\nIf something was not right, reply to this email and we will talk to you directly.\n\nThank you,\n${name}`,
    counter: `"Thank you for coming in! If you get a moment, you can scan this QR code on the counter to leave an honest review on Google. Write whatever you really felt. No need to do it now, later at home is fine."`,
  };
}

export const WHATSAPP_PLACEHOLDER = '{customer}';

/** wa.me share link (no number: WhatsApp asks which chat to send it to). */
export function waShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text.replace(/\{customer\}/g, '').replace(/^Hi ,/, 'Hi,').replace(/^नमस्ते ,/, 'नमस्ते,'))}`;
}

// ---------------------------------------------------------------- QR sizes

export const QR_SIZES = [
  { id: 'bill', label: 'Bill / receipt', note: 'about 2.5 cm wide on a printed bill', px: 300 },
  { id: 'tent', label: 'Table tent', note: 'about 5 cm wide on a folded table card', px: 600 },
  { id: 'counter', label: 'Counter card / A5 poster', note: 'about 8 to 10 cm wide', px: 1200 },
] as const;

// ---------------------------------------------------------------- Fix Kit

export type IssueId = 'no-link' | 'link-invalid' | 'not-review-link' | 'placeid-fallback' | 'profile-not-verified' | 'gating-risk' | 'incentive-risk';
export const ISSUE_IDS: IssueId[] = ['no-link', 'link-invalid', 'not-review-link', 'placeid-fallback', 'profile-not-verified', 'gating-risk', 'incentive-risk'];

export interface Issue {
  id: IssueId;
  status: 'warn' | 'fail';
  found: string;
}

export type LinkState = { mode: 'none' } | { mode: 'invalid'; input: string; error: string } | { mode: 'ok'; parsed: Extract<ParsedLink, { ok: true }> };

export function findIssues(link: LinkState, p: ReviewProfile): Issue[] {
  const out: Issue[] = [];
  if (link.mode === 'none') out.push({ id: 'no-link', status: 'fail', found: 'You do not have your review link yet.' });
  if (link.mode === 'invalid') out.push({ id: 'link-invalid', status: 'fail', found: `The link you pasted could not be used: ${link.error}` });
  if (link.mode === 'ok' && !OPENS_REVIEW_BOX[link.parsed.kind]) out.push({ id: 'not-review-link', status: 'warn', found: `${KIND_LABEL[link.parsed.kind]}: ${link.parsed.url}` });
  if (link.mode === 'ok' && link.parsed.kind === 'writereview') out.push({ id: 'placeid-fallback', status: 'warn', found: `Review link built from Place ID ${link.parsed.placeId}.` });
  if (p.verified === 'no') out.push({ id: 'profile-not-verified', status: 'fail', found: 'You said your Business Profile is not verified.' });
  if (p.verified === 'not-sure') out.push({ id: 'profile-not-verified', status: 'warn', found: 'You are not sure whether your Business Profile is verified.' });
  if (p.askPlan === 'happy-only') out.push({ id: 'gating-risk', status: 'fail', found: 'You plan to ask only customers who seem happy.' });
  if (p.askPlan === 'not-sure') out.push({ id: 'gating-risk', status: 'warn', found: 'You have not decided who to ask yet.' });
  if (p.askPlan === 'incentive') out.push({ id: 'incentive-risk', status: 'fail', found: 'You plan to offer a discount, gift or offer for reviews.' });
  return out;
}

export function profileLinesFor(p: ReviewProfile): string[] {
  return [
    `Business name: ${p.businessName || 'not given (ask me)'}`,
    `What it offers: ${p.about || 'not given (ask me)'}`,
    `Business type: ${labelFor(cleanBusinessType(p.businessType)) || 'not given (ask me)'}`,
    `City / market: ${p.city ? `${p.city}, India` : 'India (city not given, ask me)'}`,
    `Google Business Profile verified: ${p.verified === 'yes' ? 'yes' : p.verified === 'no' ? 'no' : 'not sure'}`,
    `Who I plan to ask for reviews: ${ASK_PLANS.find((a) => a.value === p.askPlan)?.label ?? 'not decided'}`,
  ];
}

export function buildFixKit(issues: Issue[], link: LinkState, p: ReviewProfile, date: string): FixItem[] {
  const vars: Record<string, string> = {
    url: p.website || 'no website given',
    platform: 'Google Business Profile',
    businessName: p.businessName || 'my business',
    businessType: labelFor(cleanBusinessType(p.businessType)) || 'local business',
    city: p.city || 'my city',
    link: link.mode === 'ok' ? link.parsed.url : 'none yet',
    linkKind: link.mode === 'ok' ? KIND_LABEL[link.parsed.kind] : link.mode === 'invalid' ? 'invalid' : 'none',
    date,
  };
  const facts = [
    `Review link: ${vars.link} (${vars.linkKind})`,
    `Business Profile verified: ${p.verified === 'not-sure' ? 'not sure' : p.verified}`,
    `Planned way of asking: ${ASK_PLANS.find((a) => a.value === p.askPlan)?.label ?? 'not decided'}`,
  ];
  const ctx: FixContext = { toolName: TOOL_NAME, vars, profile: profileLinesFor(p), facts };
  const items: FixItem[] = [];
  const ordered = [...issues].sort((x, y) => (x.status === y.status ? 0 : x.status === 'fail' ? -1 : 1));
  for (const i of ordered) {
    ctx.vars = { ...vars, found: i.found };
    const item = renderFix(TOOL_SLUG, i.id, i.status, i.found, ctx);
    if (!item) continue;
    item.prompt = item.prompt
      .replace(' It reads the public HTML of the page (and of the Google Tag Manager container, if any).', ' It checks my Google review link and how I plan to ask for reviews (no Google account access).')
      .replace('- Built on: ', '- Platform: ');
    item.title = fill(item.title, ctx.vars);
    items.push(item);
  }
  return items;
}
