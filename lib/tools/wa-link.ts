// Tool: WhatsApp Link and QR Generator (/tools/whatsapp-link-qr).
// Builds the official WhatsApp click-to-chat link and checks the number, message and setup. Pure functions, no
// network: used in the browser and in the report API.
//
// Source (checked 9 Dec 2026): WhatsApp Help Center, "How to use click to chat"
//   https://faq.whatsapp.com/general/chats/how-to-use-click-to-chat/
//   - Link: https://wa.me/<number> where <number> is the full phone number in international format, omitting any
//     zeroes, brackets or dashes (their example: https://wa.me/1XXXXXXXXXX).
//   - Pre-filled message: https://wa.me/<number>?text=<urlencoded text> (their example uses %20 for spaces).
// The page does not mention QR codes: the QR code here simply encodes this same link.
// Brand: we use plain text only, no WhatsApp logo (WhatsApp brand guidelines: official assets only, no changes,
// do not combine with other marks): https://www.meta.com/brand/resources/whatsapp/whatsapp-brand/
import type { FixContext, FixItem } from '../fix-kit/types';
import { fill, renderFix } from '../fix-kit/render';
import { labelFor, cleanBusinessType } from './businessProfile';
import { COUNTRIES, GOALS, type Country } from './wa-link-data';

export const TOOL_SLUG = 'whatsapp-link-qr';
export const TOOL_NAME = 'WhatsApp Link and QR Generator';

export type NumberCheck = { ok: true; number: string; display: string; notes: string[] } | { ok: false; error: string };

/** Validates a WhatsApp number and returns it in the format wa.me wants: digits only, with country code. */
export function normaliseNumber(countryId: string, raw: string): NumberCheck {
  const country: Country = COUNTRIES.find((c) => c.id === countryId) ?? COUNTRIES[0];
  const input = String(raw || '').trim();
  if (!input) return { ok: false, error: 'Enter your WhatsApp number.' };
  if (/[a-z]/i.test(input)) return { ok: false, error: 'A phone number has digits only (spaces, + and - are fine). Remove the letters.' };
  let d = input.replace(/\D/g, '');
  const notes: string[] = [];
  if (country.id === 'OTHER') {
    d = d.replace(/^0+/, '');
    if (d.length < 7 || d.length > 15) return { ok: false, error: 'Type the full number with the country code, 7 to 15 digits in all (for example 14155550123 for a US number).' };
    return { ok: true, number: d, display: `+${d}`, notes: ['Check the country code is the first part of the number.'] };
  }
  if (d.startsWith('00')) d = d.slice(2);
  // Remove the country code if the visitor typed it as well.
  if (d.startsWith(country.dial) && d.length === country.dial.length + country.max) {
    d = d.slice(country.dial.length);
    notes.push(`We removed the +${country.dial} you typed, to add it once.`);
  }
  if (d.startsWith('0')) {
    d = d.replace(/^0+/, '');
    notes.push('We removed the leading 0: WhatsApp links use the country code instead of a 0.');
  }
  if (country.id === 'IN') {
    if (d.length !== 10) return { ok: false, error: `An Indian mobile number has 10 digits (without +91). You typed ${d.length}. Check for a missing or extra digit.` };
    if (!/^[6-9]/.test(d)) return { ok: false, error: 'Indian mobile numbers start with 6, 7, 8 or 9. This one does not: check the first digit (a landline with STD code will not work on WhatsApp).' };
  } else if (d.length < country.min || d.length > country.max) {
    return { ok: false, error: `A ${country.label.replace(/ \(.*/, '')} number should have ${country.min === country.max ? country.min : `${country.min} to ${country.max}`} digits after the country code. You typed ${d.length}.` };
  }
  return { ok: true, number: `${country.dial}${d}`, display: `+${country.dial} ${d}`, notes };
}

/** The official click-to-chat link. */
export function buildLink(number: string, text: string): string {
  const t = text.trim();
  return `https://wa.me/${number}${t ? `?text=${encodeURIComponent(t)}` : ''}`;
}

export const MESSAGE_SOFT_LIMIT = 300;

/** Looks for things a pre-filled message should never carry. Returns plain reasons. */
export function personalDataIn(text: string): string[] {
  const out: string[] = [];
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) out.push('an email address');
  if (/(?:\d[\s-]?){10,}/.test(text)) out.push('a long number (phone, Aadhaar, card or account number)');
  if (/\b(otp|password|cvv|pin\s*code|upi\s*pin|aadhaar|aadhar|pan\s*number)\b/i.test(text)) out.push('a word such as OTP, password, PIN or Aadhaar');
  return out;
}

// ---------------------------------------------------------------- business details

export type WaType = 'business' | 'personal' | 'not-on-wa' | 'not-sure';
export type Greeting = 'yes' | 'no' | 'not-sure';
export type Usage = 'inbound' | 'outbound';

export interface WaProfile {
  businessName: string;
  businessType: string;
  city: string;
  about: string;
  website: string;
  waType: WaType;
  greeting: Greeting;
  usage: Usage;
}

export const WA_TYPES: { value: WaType; label: string }[] = [
  { value: 'business', label: 'WhatsApp Business app (the green “B” app)' },
  { value: 'personal', label: 'Normal WhatsApp on my personal number' },
  { value: 'not-on-wa', label: 'This number is not on WhatsApp yet' },
  { value: 'not-sure', label: 'Not sure' },
];

export const USAGES: { value: Usage; label: string }[] = [
  { value: 'inbound', label: 'People contact me first (website, QR, ads, bio)' },
  { value: 'outbound', label: 'I also want to message people who never contacted me' },
];

// ---------------------------------------------------------------- snippets

export interface Snippets {
  html: string;
  instagram: string;
  gbp: string;
  email: string;
}

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function buildSnippets(link: string, name: string): Snippets {
  const n = name.trim();
  return {
    html: `<a href="${attr(link)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#16a34a;color:#ffffff;padding:12px 20px;border-radius:8px;font-family:Arial,sans-serif;font-weight:700;text-decoration:none">Chat with us on WhatsApp</a>`,
    instagram: `Chat on WhatsApp: ${link}`,
    gbp: `Google Business Profile has no special WhatsApp field. If Google accepts it for your account, add the link under your website or appointment link, or use it behind a post button such as “Learn more”. Keep your phone number out of the post text (Google may remove posts with contact details in the text). Link: ${link}`,
    email: `${n ? `${n} · ` : ''}Message us on WhatsApp: ${link}`,
  };
}

// ---------------------------------------------------------------- saved links and CSV

export interface SavedLink {
  id: string;
  label: string;
  number: string;
  message: string;
  link: string;
  savedAt: string;
}

const csvCell = (v: string) => {
  // Cells that start with = + - @ can run as formulas in Excel: prefix them.
  const safe = /^[=+\-@]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
};

export function savedToCsv(list: SavedLink[]): string {
  const rows = [['label', 'whatsapp_number', 'prefilled_message', 'link', 'saved_on'], ...list.map((s) => [s.label, s.number, s.message, s.link, s.savedAt])];
  return rows.map((r) => r.map((c) => csvCell(c)).join(',')).join('\r\n');
}

export function download(name: string, text: string, type = 'text/csv') {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------------------------------------------------------------- Fix Kit

export type IssueId = 'number-invalid' | 'not-on-whatsapp' | 'personal-number' | 'message-too-long' | 'message-personal-data' | 'no-greeting' | 'cold-outreach';
export const ISSUE_IDS: IssueId[] = ['number-invalid', 'not-on-whatsapp', 'personal-number', 'message-too-long', 'message-personal-data', 'no-greeting', 'cold-outreach'];

export interface Issue {
  id: IssueId;
  status: 'warn' | 'fail';
  found: string;
}

export function findIssues(num: NumberCheck, message: string, p: WaProfile): Issue[] {
  const out: Issue[] = [];
  if (!num.ok) out.push({ id: 'number-invalid', status: 'fail', found: `The number could not be used: ${num.error}` });
  if (p.waType === 'not-on-wa') out.push({ id: 'not-on-whatsapp', status: 'fail', found: 'You said this number is not on WhatsApp yet.' });
  if (p.waType === 'not-sure') out.push({ id: 'not-on-whatsapp', status: 'warn', found: 'You are not sure this number is on WhatsApp.' });
  if (p.waType === 'personal') out.push({ id: 'personal-number', status: 'warn', found: 'The link opens a normal WhatsApp account on a personal number.' });
  if (message.trim().length > MESSAGE_SOFT_LIMIT) out.push({ id: 'message-too-long', status: 'warn', found: `The pre-filled message is ${message.trim().length} characters long.` });
  const pd = personalDataIn(message);
  if (pd.length) out.push({ id: 'message-personal-data', status: 'fail', found: `The pre-filled message contains ${pd.join(', ')}.` });
  if (p.greeting === 'no') out.push({ id: 'no-greeting', status: 'warn', found: 'You have not set a greeting or away message.' });
  if (p.greeting === 'not-sure') out.push({ id: 'no-greeting', status: 'warn', found: 'You are not sure a greeting or away message is set.' });
  if (p.usage === 'outbound') out.push({ id: 'cold-outreach', status: 'fail', found: 'You plan to message people who never contacted you.' });
  return out;
}

export function profileLinesFor(p: WaProfile): string[] {
  return [
    `Business name: ${p.businessName || 'not given (ask me)'}`,
    `What it offers: ${p.about || 'not given (ask me)'}`,
    `Business type: ${labelFor(cleanBusinessType(p.businessType)) || 'not given (ask me)'}`,
    `City / market: ${p.city ? `${p.city}, India` : 'India (city not given, ask me)'}`,
    `WhatsApp account type: ${WA_TYPES.find((w) => w.value === p.waType)?.label ?? 'not sure'}`,
    `Greeting / away message set: ${p.greeting === 'yes' ? 'yes' : p.greeting === 'no' ? 'no' : 'not sure'}`,
    `How I plan to use the link: ${USAGES.find((u) => u.value === p.usage)?.label ?? 'not given'}`,
  ];
}

export function buildFixKit(issues: Issue[], num: NumberCheck, link: string, message: string, p: WaProfile, date: string): FixItem[] {
  const vars: Record<string, string> = {
    url: p.website || 'no website given',
    platform: 'WhatsApp',
    businessName: p.businessName || 'my business',
    businessType: labelFor(cleanBusinessType(p.businessType)) || 'local business',
    city: p.city || 'my city',
    link: link || 'none yet',
    message: message.trim() || 'no message',
    date,
  };
  const facts = [
    `Number: ${num.ok ? num.display : 'invalid'}`,
    `Click-to-chat link: ${link || 'none yet'}`,
    `Pre-filled message (${message.trim().length} characters): ${message.trim() || 'none'}`,
  ];
  const ctx: FixContext = { toolName: TOOL_NAME, vars, profile: profileLinesFor(p), facts };
  const items: FixItem[] = [];
  const ordered = [...issues].sort((x, y) => (x.status === y.status ? 0 : x.status === 'fail' ? -1 : 1));
  for (const i of ordered) {
    ctx.vars = { ...vars, found: i.found };
    const item = renderFix(TOOL_SLUG, i.id, i.status, i.found, ctx);
    if (!item) continue;
    item.prompt = item.prompt
      .replace(' It reads the public HTML of the page (and of the Google Tag Manager container, if any).', ' It checks my WhatsApp number format, my pre-filled message and how I plan to use the link (no WhatsApp account access).')
      .replace('- Built on: ', '- Platform: ');
    item.title = fill(item.title, ctx.vars);
    items.push(item);
  }
  return items;
}

export const GOAL_LABEL = (g: string) => GOALS.find((x) => x.value === g)?.label ?? g;
