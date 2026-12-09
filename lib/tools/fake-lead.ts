// Tool 4: Fake Lead Checker (/tools/fake-lead-checker).
// Everything here runs in the visitor's BROWSER: the lead list is parsed and checked on their device and is
// never uploaded. Pure functions, no Node or network code. The only server part is the optional
// "email me the report" route, which receives summary counts (no names, phones or emails).
//
// Each lead gets flags with a plain reason; any "high" flag = Likely fake, any other flag = Check, none = Good.
// Phone rules are deliberately simple and documented on the page:
//   India  : 10 digits starting 6-9 after removing +91 / 91 / 0 (mobile numbers)
//   UAE    : after +971 / 0: 9 digits starting 50/52/54/55/56/58 (mobile) or 8 digits starting 2,3,4,6,7,9 (landline)
//   US     : after +1: 10 digits, area code and exchange start 2-9 (North American Numbering Plan)
//   UK     : after +44 / 0: 10 digits starting 7 (mobile) or 9-10 digits starting 1, 2 or 3 (landline)
//   Other  : only length (7-15 digits, the E.164 maximum); otherwise "not checked"
import { renderFix, fill } from '../fix-kit/render';
import type { FixContext, FixItem } from '../fix-kit/types';
import { labelFor, cleanBusinessType } from './businessProfile';
import {
  CITY_ALIASES, DISPOSABLE_DOMAINS, EXAMPLE_DOMAINS, KEYBOARD_ROWS, PLACEHOLDER_EMAIL_USERS, PLACEHOLDER_NAMES, TYPO_DOMAINS,
} from './fake-lead-data';
import { fakeLeadSourceSteps } from '../fix-kit/templates/fake-lead-checker';

export const TOOL_SLUG = 'fake-lead-checker';
export const TOOL_NAME = 'Fake Lead Checker';
export const MAX_ROWS = 20000;

export type Country = 'IN' | 'AE' | 'US' | 'GB' | 'OTHER';
export const COUNTRIES: { value: Country; label: string; code: string }[] = [
  { value: 'IN', label: 'India', code: '91' },
  { value: 'AE', label: 'UAE', code: '971' },
  { value: 'US', label: 'USA', code: '1' },
  { value: 'GB', label: 'UK', code: '44' },
  { value: 'OTHER', label: 'Other country', code: '' },
];
const countryLabel = (c: Country) => COUNTRIES.find((x) => x.value === c)?.label ?? 'another country';

export type LeadSource = 'meta' | 'google' | 'website' | 'other';
export const LEAD_SOURCES: { value: LeadSource; label: string }[] = [
  { value: 'meta', label: 'Meta lead ads (Facebook / Instagram instant form)' },
  { value: 'google', label: 'Google Ads lead form' },
  { value: 'website', label: 'My website form' },
  { value: 'other', label: 'CRM / other / mixed' },
];

export type ProblemId =
  | 'phone-invalid' | 'phone-pattern' | 'duplicate' | 'junk-name' | 'email-invalid'
  | 'email-disposable' | 'email-typo' | 'bot-burst' | 'outside-area' | 'missing-contact';
export const PROBLEM_IDS: ProblemId[] = ['phone-invalid', 'phone-pattern', 'junk-name', 'email-invalid', 'email-disposable', 'missing-contact', 'bot-burst', 'duplicate', 'email-typo', 'outside-area'];
export const PROBLEM_LABELS: Record<ProblemId, string> = {
  'phone-invalid': 'Invalid phone number',
  'phone-pattern': 'Fake-looking phone pattern',
  duplicate: 'Duplicate lead',
  'junk-name': 'Junk or placeholder name',
  'email-invalid': 'Invalid or placeholder email',
  'email-disposable': 'Throwaway email address',
  'email-typo': 'Email domain typo',
  'bot-burst': 'Many leads within seconds',
  'outside-area': 'Outside your service area',
  'missing-contact': 'Missing contact details',
};

export type Severity = 'high' | 'medium' | 'low';
export interface Flag {
  id: ProblemId;
  severity: Severity;
  reason: string;
}
export type Verdict = 'good' | 'check' | 'fake';
export const VERDICT_LABEL: Record<Verdict, string> = { good: 'Good', check: 'Check', fake: 'Likely fake' };

export type ColumnKey = 'name' | 'phone' | 'email' | 'time' | 'city';
export const COLUMN_KEYS: ColumnKey[] = ['name', 'phone', 'email', 'time', 'city'];
export type Mapping = Record<ColumnKey, number>; // -1 = not in the file

export interface Table {
  headers: string[];
  rows: string[][];
  hadHeader: boolean;
  truncated: boolean;
}

export interface LeadResult {
  /** 1-based row number in the data (not counting the header). */
  row: number;
  name: string;
  phone: string;
  email: string;
  time: string;
  city: string;
  verdict: Verdict;
  flags: Flag[];
}

export interface ProblemSummary {
  id: ProblemId;
  count: number;
  /** Short, privacy-safe examples: masked numbers, domains, junk names, cities, times. */
  examples: string[];
  rows: number[];
}

export interface Analysis {
  total: number;
  counts: Record<Verdict, number>;
  leads: LeadResult[];
  problems: ProblemSummary[];
  /** What could not be checked and why. */
  notes: string[];
}

export interface FakeLeadProfile {
  businessName: string;
  businessType: string;
  about: string;
  city: string;
  country: Country;
  /** Cities / areas you serve, comma separated. Empty = no area check. */
  serviceArea: string;
  website: string;
  source: LeadSource;
}

// ---------------- CSV / pasted text ----------------

/** Decodes an uploaded file: Meta's lead download is UTF-16 with tabs; most others are UTF-8. */
export function decodeFile(buf: ArrayBuffer): string {
  const b = new Uint8Array(buf.slice(0, 2));
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(buf);
  return new TextDecoder('utf-8').decode(buf).replace(/^\uFEFF/, '');
}

function detectDelimiter(text: string): string {
  const first = text.split(/\r?\n/).find((l) => l.trim()) ?? '';
  const score = (d: string) => first.split(d).length - 1;
  const opts = ['\t', ',', ';', '|'];
  return opts.reduce((best, d) => (score(d) > score(best) ? d : best), ',');
}

/** RFC 4180 style parser (quotes, doubled quotes, newlines inside quotes). Stops at MAX_ROWS data rows. */
export function parseDelimited(text: string): string[][] {
  const delim = detectDelimiter(text);
  const out: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"' && cell.trim() === '') {
      quoted = true;
      cell = '';
    } else if (ch === delim) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      if (row.some((c) => c.trim())) out.push(row.map((c) => c.trim()));
      row = [];
      if (out.length > MAX_ROWS + 1) break;
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim())) out.push(row.map((c) => c.trim()));
  return out;
}

const HEADER_RE: Record<ColumnKey, RegExp> = {
  email: /e-?mail/i,
  phone: /phone|mobile|contact.?(no|num)|whats.?app|cell|^tel|number/i,
  name: /name/i,
  time: /created|time|date|submitted|received/i,
  city: /city|town|location|district|area|locality|place/i,
};
const NOT_NAME = /ad.?name|adset|ad_set|campaign|form|page|platform|company|business|brand|product|file|user.?name/i;

const looksEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const looksPhone = (s: string) => /^(p:)?\+?[\d\s().-]{7,20}$/i.test(s) && (s.replace(/\D/g, '').length >= 7);

export function toTable(text: string): Table {
  const all = parseDelimited(text);
  if (!all.length) return { headers: [], rows: [], hadHeader: false, truncated: false };
  const first = all[0];
  const hadHeader = first.some((c) => Object.values(HEADER_RE).some((re) => re.test(c))) && !first.some((c) => looksEmail(c) || looksPhone(c));
  const width = Math.max(...all.slice(0, 200).map((r) => r.length));
  const headers = hadHeader ? first.map((h, i) => h || `Column ${i + 1}`) : Array.from({ length: width }, (_, i) => `Column ${i + 1}`);
  while (headers.length < width) headers.push(`Column ${headers.length + 1}`);
  let rows = hadHeader ? all.slice(1) : all;
  const truncated = rows.length > MAX_ROWS;
  if (truncated) rows = rows.slice(0, MAX_ROWS);
  return { headers, rows, hadHeader, truncated };
}

/** Guesses which column is which, from the header text first and then from the values. */
export function guessMapping(t: Table): Mapping {
  const m: Mapping = { name: -1, phone: -1, email: -1, time: -1, city: -1 };
  const used = new Set<number>();
  const take = (k: ColumnKey, i: number) => {
    if (i >= 0 && !used.has(i)) {
      m[k] = i;
      used.add(i);
    }
  };
  if (t.hadHeader) {
    const h = t.headers.map((x) => x.toLowerCase());
    const idOnly = (s: string) => /(^|_|\s)id$/.test(s);
    take('email', h.findIndex((x) => HEADER_RE.email.test(x) && !idOnly(x)));
    take('phone', h.findIndex((x, i) => !used.has(i) && HEADER_RE.phone.test(x) && !idOnly(x)));
    const full = h.findIndex((x) => /full.?name|^name$|customer.?name|lead.?name|contact.?name/.test(x));
    take('name', full >= 0 ? full : h.findIndex((x, i) => !used.has(i) && HEADER_RE.name.test(x) && !NOT_NAME.test(x)));
    const created = h.findIndex((x) => /created|submitted|timestamp/.test(x));
    take('time', created >= 0 ? created : h.findIndex((x, i) => !used.has(i) && HEADER_RE.time.test(x) && !idOnly(x)));
    take('city', h.findIndex((x, i) => !used.has(i) && HEADER_RE.city.test(x)));
  }
  // Fill gaps from the values in the first 50 rows.
  const sample = t.rows.slice(0, 50);
  const share = (i: number, fn: (s: string) => boolean) => {
    const vals = sample.map((r) => r[i] ?? '').filter(Boolean);
    return vals.length ? vals.filter(fn).length / vals.length : 0;
  };
  for (let i = 0; i < t.headers.length; i++) {
    if (used.has(i)) continue;
    if (m.email < 0 && share(i, looksEmail) > 0.6) take('email', i);
    else if (m.phone < 0 && share(i, looksPhone) > 0.6) take('phone', i);
  }
  if (m.name < 0) {
    for (let i = 0; i < t.headers.length; i++) {
      if (!used.has(i) && share(i, (s) => /^[\p{L} .'-]{2,60}$/u.test(s) && /\p{L}/u.test(s)) > 0.7) {
        take('name', i);
        break;
      }
    }
  }
  return m;
}

// ---------------- Phone ----------------

export interface PhoneCheck {
  status: 'empty' | 'ok' | 'invalid' | 'unchecked';
  country: Country;
  /** Explicit international prefix in the number (+91 etc). */
  international: boolean;
  national: string;
  key: string;
  reason: string;
}

const CODES: [string, Country][] = [['971', 'AE'], ['91', 'IN'], ['44', 'GB'], ['1', 'US']];

export function checkPhone(raw: string, home: Country): PhoneCheck {
  const s = raw.trim().replace(/^p:/i, '').trim();
  let d = s.replace(/\D/g, '');
  const empty: PhoneCheck = { status: 'empty', country: home, international: false, national: '', key: '', reason: '' };
  if (!d) return empty;
  let international = s.startsWith('+') || s.startsWith('00');
  if (s.startsWith('00')) d = d.slice(2);
  let country: Country = home;
  let nat = d;
  const lenFor: Record<string, number> = { '971': 12, '91': 12, '44': 12, '1': 11 };
  if (international) {
    const hit = CODES.find(([c]) => d.startsWith(c));
    if (hit) {
      country = hit[1];
      nat = d.slice(hit[0].length);
    } else country = 'OTHER';
  } else {
    // Country code typed without "+", e.g. 919876543210 (common in exports).
    const hit = CODES.find(([c, k]) => d.startsWith(c) && d.length === lenFor[c] && (k !== 'US' || home === 'US'));
    if (hit) {
      country = hit[1];
      nat = d.slice(hit[0].length);
      international = hit[1] !== home;
    }
  }
  const out = (status: PhoneCheck['status'], reason = ''): PhoneCheck => ({ status, country, international, national: nat, key: `${country}:${nat}`, reason });
  const len = nat.length;

  if (country === 'IN') {
    if (len === 11 && nat.startsWith('0')) nat = nat.slice(1);
    if (/^[6-9]\d{9}$/.test(nat)) return out('ok');
    if (nat.length !== 10) return out('invalid', `${nat.length} digits; an Indian mobile number has 10`);
    return out('invalid', `starts with ${nat[0]}; Indian mobile numbers start with 6, 7, 8 or 9`);
  }
  if (country === 'AE') {
    if (nat.startsWith('0')) nat = nat.slice(1);
    if (/^5[024568]\d{7}$/.test(nat) || /^[2-4679]\d{7}$/.test(nat)) return out('ok');
    return out('invalid', 'not a UAE mobile (05X XXX XXXX) or landline number');
  }
  if (country === 'US') {
    if (nat.length === 11 && nat.startsWith('1')) nat = nat.slice(1);
    if (/^[2-9]\d{2}[2-9]\d{6}$/.test(nat)) return out('ok');
    return out('invalid', nat.length !== 10 ? `${nat.length} digits; a US number has 10 after +1` : 'area code or exchange starts with 0 or 1, which US numbers never do');
  }
  if (country === 'GB') {
    if (nat.startsWith('0')) nat = nat.slice(1);
    if (/^7\d{9}$/.test(nat) || /^[123]\d{8,9}$/.test(nat)) return out('ok');
    return out('invalid', 'not a UK mobile (07…) or landline (01…, 02…, 03…) number');
  }
  if (len < 7) return out('invalid', `only ${len} digits`);
  if (len > 15) return out('invalid', `${len} digits; international numbers have at most 15`);
  return out('unchecked');
}

/** Repeated or sequential digits: returns a flag or null. */
export function phonePattern(nat: string): Flag | null {
  if (nat.length < 7) return null;
  if (/^(\d)\1+$/.test(nat)) return { id: 'phone-pattern', severity: 'high', reason: 'every digit is the same' };
  const up = '01234567890123456789';
  const down = '98765432109876543210';
  if (up.includes(nat) || down.includes(nat) || up.includes(nat.slice(1)) || down.includes(nat.slice(1))) {
    return { id: 'phone-pattern', severity: 'high', reason: 'the digits run in a straight sequence (like 1234567890)' };
  }
  if (/^(\d{2,3})\1{2,}\d{0,2}$/.test(nat)) return { id: 'phone-pattern', severity: 'medium', reason: 'a short block of digits repeated (like 9898989898)' };
  const counts = new Map<string, number>();
  for (const ch of nat) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  const top = Math.max(...counts.values());
  if (top >= nat.length - 2) return { id: 'phone-pattern', severity: 'medium', reason: 'almost every digit is the same' };
  if (/(\d)\1{5,}$/.test(nat)) return { id: 'phone-pattern', severity: 'medium', reason: 'ends in a long run of the same digit' };
  return null;
}

/** Shows enough of a number to recognise the pattern without exposing a real person's full number. */
export function maskPhone(nat: string): string {
  if (nat.length <= 6) return nat;
  if (/^(\d)\1+$/.test(nat) || '01234567890123456789'.includes(nat) || '98765432109876543210'.includes(nat)) return nat;
  return `${nat.slice(0, 2)}${'x'.repeat(nat.length - 4)}${nat.slice(-2)}`;
}

// ---------------- Name ----------------

const MASH = KEYBOARD_ROWS.slice(0, 3).flatMap((r) => {
  const out: string[] = [];
  for (let i = 0; i + 5 <= r.length; i++) out.push(r.slice(i, i + 5), [...r.slice(i, i + 5)].reverse().join(''));
  return out;
});

export function checkName(raw: string): Flag | null {
  const n = raw.trim();
  if (!n) return { id: 'junk-name', severity: 'low', reason: 'no name given' };
  const l = n.toLowerCase().replace(/\s+/g, ' ');
  const lettersOnly = l.replace(/[^\p{L} ]/gu, '').trim();
  if (PLACEHOLDER_NAMES.has(l) || PLACEHOLDER_NAMES.has(lettersOnly)) return { id: 'junk-name', severity: 'high', reason: `"${n.slice(0, 30)}" is a placeholder, not a name` };
  if (!/\p{L}/u.test(n)) return { id: 'junk-name', severity: 'high', reason: 'the name has no letters' };
  const ascii = l.replace(/[^a-z]/g, '');
  if (MASH.some((m) => ascii.includes(m))) return { id: 'junk-name', severity: 'high', reason: 'looks like keys pressed in a row (like "asdfg")' };
  if (/\d/.test(n)) return { id: 'junk-name', severity: 'medium', reason: 'the name has numbers in it' };
  if (/^\p{L}\.?$/u.test(n)) return { id: 'junk-name', severity: 'medium', reason: 'the name is a single letter' };
  if (/(\p{L})\1\1/u.test(l)) return { id: 'junk-name', severity: 'medium', reason: 'the same letter three times in a row' };
  if (l.split(' ').some((w) => /^[a-z]{5,}$/.test(w) && !/[aeiouy]/.test(w))) return { id: 'junk-name', severity: 'medium', reason: 'a word with no vowels, like random letters' };
  return null;
}

// ---------------- Email ----------------

const FREE_MAIL = new Set(['gmail.com', 'yahoo.com', 'yahoo.co.in', 'yahoo.in', 'hotmail.com', 'outlook.com', 'rediffmail.com', 'icloud.com', 'live.com', 'ymail.com']);

export function checkEmail(raw: string): Flag | null {
  const e = raw.trim().toLowerCase();
  if (!e) return null;
  const at = e.lastIndexOf('@');
  const local = e.slice(0, at);
  const domain = e.slice(at + 1);
  const valid =
    at > 0 &&
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local) &&
    !local.startsWith('.') && !local.endsWith('.') && !e.includes('..') &&
    /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(domain);
  if (!valid) return { id: 'email-invalid', severity: 'high', reason: 'not a valid email address' };
  if (DISPOSABLE_DOMAINS.has(domain)) return { id: 'email-disposable', severity: 'high', reason: `${domain} is a throwaway inbox service` };
  if (EXAMPLE_DOMAINS.has(domain)) return { id: 'email-invalid', severity: 'high', reason: `${domain} is a placeholder domain` };
  if (PLACEHOLDER_EMAIL_USERS.has(local) && FREE_MAIL.has(domain)) return { id: 'email-invalid', severity: 'high', reason: `"${local}@" is a placeholder address` };
  if (TYPO_DOMAINS[domain]) return { id: 'email-typo', severity: 'medium', reason: `${domain} is probably a typo of ${TYPO_DOMAINS[domain]}` };
  return null;
}

function emailKey(raw: string): string {
  const e = raw.trim().toLowerCase();
  const at = e.lastIndexOf('@');
  if (at <= 0) return '';
  let local = e.slice(0, at).split('+')[0];
  const domain = e.slice(at + 1);
  if (domain === 'gmail.com' || domain === 'googlemail.com') local = local.replace(/\./g, '');
  return `${local}@${domain === 'googlemail.com' ? 'gmail.com' : domain}`;
}

// ---------------- Time ----------------

/** Parses common export formats to { ms, seconds }; day-first for dd/mm/yyyy (India, UK, UAE). */
export function parseTime(raw: string): { ms: number; seconds: boolean } | null {
  const s = raw.trim();
  if (!s) return null;
  if (/^\d{10}$/.test(s)) return { ms: Number(s) * 1000, seconds: true };
  if (/^\d{13}$/.test(s)) return { ms: Number(s), seconds: true };
  const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})[,\sT]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (m) {
    let [d, mo] = [Number(m[1]), Number(m[2])];
    if (mo > 12 && d <= 12) [d, mo] = [mo, d];
    let y = Number(m[3]);
    if (y < 100) y += 2000;
    let h = Number(m[4]);
    if (m[7]) h = (h % 12) + (m[7].toLowerCase() === 'pm' ? 12 : 0);
    return { ms: Date.UTC(y, mo - 1, d, h, Number(m[5]), Number(m[6] ?? 0)), seconds: m[6] !== undefined };
  }
  const ms = Date.parse(s.replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T'));
  if (Number.isNaN(ms)) return null;
  return { ms, seconds: /\d{1,2}:\d{2}:\d{2}/.test(s) };
}

// ---------------- Area ----------------

function canonCity(c: string): string {
  const l = c.toLowerCase().replace(/[^\p{L} ]/gu, ' ').replace(/\s+/g, ' ').trim();
  const group = CITY_ALIASES.find((g) => g.includes(l));
  return group ? group[0] : l;
}
export function parseAreas(s: string): string[] {
  return s.split(/[,;\n]/).map(canonCity).filter((x) => x.length >= 2);
}
function inArea(city: string, areas: string[]): boolean {
  const c = canonCity(city);
  if (!c) return true;
  return areas.some((a) => c === a || c.includes(a) || a.includes(c));
}

// ---------------- Analysis ----------------

const SEV_RANK: Record<Severity, number> = { high: 3, medium: 2, low: 1 };

export function analyse(t: Table, m: Mapping, profile: Pick<FakeLeadProfile, 'country' | 'serviceArea'>): Analysis {
  const get = (r: string[], k: ColumnKey) => (m[k] >= 0 ? (r[m[k]] ?? '').trim() : '');
  const areas = parseAreas(profile.serviceArea);
  const notes: string[] = [];
  const leads: LeadResult[] = t.rows.map((r, i) => ({
    row: i + 1,
    name: get(r, 'name'),
    phone: get(r, 'phone'),
    email: get(r, 'email'),
    time: get(r, 'time'),
    city: get(r, 'city'),
    verdict: 'good',
    flags: [],
  }));
  const phoneSeen = new Map<string, number>();
  const emailSeen = new Map<string, number>();
  const examples = new Map<ProblemId, string[]>();
  const addEx = (id: ProblemId, ex: string) => {
    const list = examples.get(id) ?? [];
    if (list.length < 5 && ex && !list.includes(ex)) list.push(ex);
    examples.set(id, list);
  };

  for (const lead of leads) {
    const f = lead.flags;
    // Phone
    if (m.phone >= 0) {
      const p = checkPhone(lead.phone, profile.country);
      if (p.status === 'invalid') {
        f.push({ id: 'phone-invalid', severity: 'high', reason: `Phone ${p.reason}` });
        addEx('phone-invalid', `${maskPhone(p.national)} (${p.reason})`);
      }
      if (p.status === 'ok' || p.status === 'invalid' || p.status === 'unchecked') {
        const pat = phonePattern(p.national);
        if (pat) {
          f.push({ ...pat, reason: `Phone: ${pat.reason}` });
          addEx('phone-pattern', maskPhone(p.national));
        }
        if (p.key && p.national.length >= 7) {
          const first = phoneSeen.get(p.key);
          if (first) {
            f.push({ id: 'duplicate', severity: 'medium', reason: `Same phone as row ${first}` });
            addEx('duplicate', `row ${lead.row} = row ${first} (phone)`);
          } else phoneSeen.set(p.key, lead.row);
        }
        if (p.international && p.country !== profile.country && profile.country !== 'OTHER' && p.status !== 'invalid') {
          f.push({ id: 'outside-area', severity: 'low', reason: `Phone is from ${countryLabel(p.country)}, but you serve ${countryLabel(profile.country)}` });
          addEx('outside-area', `phone from ${countryLabel(p.country)}`);
        }
      }
    }
    // Email
    if (m.email >= 0 && lead.email) {
      const e = checkEmail(lead.email);
      if (e) {
        f.push({ ...e, reason: `Email: ${e.reason}` });
        const domain = lead.email.split('@')[1]?.toLowerCase() ?? '';
        addEx(e.id, e.id === 'email-invalid' && !domain ? 'not an email' : e.id === 'email-invalid' ? e.reason : domain);
      }
      const k = emailKey(lead.email);
      const first = k ? emailSeen.get(k) : undefined;
      if (k && !first) emailSeen.set(k, lead.row);
      if (first && !f.some((x) => x.id === 'duplicate')) {
        f.push({ id: 'duplicate', severity: 'medium', reason: `Same email as row ${first}` });
        addEx('duplicate', `row ${lead.row} = row ${first} (email)`);
      }
    }
    // Contact details
    const noPhone = m.phone < 0 || !lead.phone.replace(/\D/g, '');
    const noEmail = m.email < 0 || !lead.email;
    if ((m.phone >= 0 || m.email >= 0) && noPhone && noEmail) {
      f.push({ id: 'missing-contact', severity: 'high', reason: 'No phone and no email: there is no way to reach this lead' });
      addEx('missing-contact', `row ${lead.row}`);
    } else if (m.phone >= 0 && noPhone) {
      f.push({ id: 'missing-contact', severity: 'low', reason: 'No phone number' });
      addEx('missing-contact', `row ${lead.row} (no phone)`);
    }
    // Name
    if (m.name >= 0) {
      const n = checkName(lead.name);
      if (n) {
        f.push({ ...n, reason: `Name: ${n.reason}` });
        addEx('junk-name', lead.name ? `"${lead.name.slice(0, 24)}"` : '(empty)');
      }
    }
    // Area
    if (m.city >= 0 && areas.length && lead.city && !inArea(lead.city, areas)) {
      f.push({ id: 'outside-area', severity: 'medium', reason: `City "${lead.city.slice(0, 40)}" is outside the area you serve` });
      addEx('outside-area', lead.city.slice(0, 30));
    }
  }

  // Bot pattern: 3+ leads chained less than 5 seconds apart.
  if (m.time >= 0) {
    const parsed = leads.map((l) => ({ l, t: parseTime(l.time) }));
    const ok = parsed.filter((p) => p.t);
    if (ok.length < Math.max(3, leads.length * 0.5)) {
      notes.push('Bot check skipped: the time column could not be read for most rows.');
    } else if (ok.filter((p) => p.t!.seconds).length < ok.length * 0.5) {
      notes.push('Bot check skipped: the time column has no seconds, so leads seconds apart cannot be told apart.');
    } else {
      ok.sort((a, b) => a.t!.ms - b.t!.ms);
      let start = 0;
      for (let i = 1; i <= ok.length; i++) {
        if (i < ok.length && ok[i].t!.ms - ok[i - 1].t!.ms <= 5000) continue;
        const group = ok.slice(start, i);
        if (group.length >= 3) {
          const span = Math.round((group[group.length - 1].t!.ms - group[0].t!.ms) / 1000);
          const rows = group.map((g) => g.l.row);
          const rowText = rows.slice(0, 5).join(', ') + (rows.length > 5 ? '…' : '');
          for (const g of group) g.l.flags.push({ id: 'bot-burst', severity: 'medium', reason: `${group.length} leads arrived within ${span} seconds (rows ${rowText})` });
          addEx('bot-burst', `${group.length} leads in ${span}s at ${group[0].l.time.slice(0, 25)}`);
        }
        start = i;
      }
    }
  } else notes.push('Bot check skipped: no time column.');
  if (m.phone < 0) notes.push('Phone checks skipped: no phone column.');
  if (m.email < 0) notes.push('Email checks skipped: no email column.');
  if (m.name < 0) notes.push('Name checks skipped: no name column.');
  if (m.city >= 0 && !areas.length) notes.push('Area check skipped: add the cities you serve to check the city column.');
  if (profile.country === 'OTHER') notes.push('Phone numbers outside India, the UAE, the USA and the UK are only checked for length.');

  const counts: Record<Verdict, number> = { good: 0, check: 0, fake: 0 };
  const byProblem = new Map<ProblemId, number[]>();
  for (const lead of leads) {
    const worst = lead.flags.reduce((w, x) => Math.max(w, SEV_RANK[x.severity]), 0);
    lead.verdict = worst >= 3 ? 'fake' : worst >= 1 ? 'check' : 'good';
    counts[lead.verdict]++;
    for (const id of new Set(lead.flags.map((x) => x.id))) {
      const list = byProblem.get(id) ?? [];
      list.push(lead.row);
      byProblem.set(id, list);
    }
  }
  const problems = PROBLEM_IDS.filter((id) => byProblem.has(id)).map((id) => ({
    id,
    count: byProblem.get(id)!.length,
    rows: byProblem.get(id)!.slice(0, 10),
    examples: examples.get(id) ?? [],
  }));
  return { total: leads.length, counts, leads, problems, notes };
}

// ---------------- CSV out ----------------

const csvCell = (v: string) => {
  let s = v ?? '';
  if (/^[=+\-@\t\r]/.test(s) && !/^\+?[\d\s()-]+$/.test(s)) s = `'${s}`; // stop spreadsheet formulas
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV of the original columns plus Verdict and Reasons, for the chosen rows. UTF-8 with BOM for Excel. */
export function toCsv(t: Table, a: Analysis, keep: (l: LeadResult) => boolean): string {
  const lines = [[...t.headers, 'Verdict', 'Reasons'].map(csvCell).join(',')];
  a.leads.forEach((l, i) => {
    if (!keep(l)) return;
    lines.push([...t.rows[i], VERDICT_LABEL[l.verdict], l.flags.map((f) => f.reason).join('; ')].map(csvCell).join(','));
  });
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/** Cleaned list: drops Likely fake leads and repeat copies; keeps Check leads with their reasons. */
export const keepClean = (l: LeadResult) => l.verdict !== 'fake' && !l.flags.some((f) => f.id === 'duplicate');
export const keepReview = (l: LeadResult) => l.verdict !== 'good';

// ---------------- Fix Kit ----------------

/** Problems that make a lead Likely fake show as Fail; the rest as Warning. */
export const PROBLEM_STATUS: Record<ProblemId, 'fail' | 'warn'> = {
  'phone-invalid': 'fail', 'phone-pattern': 'fail', 'junk-name': 'fail', 'email-invalid': 'fail', 'email-disposable': 'fail',
  'missing-contact': 'fail', 'bot-burst': 'warn', duplicate: 'warn', 'email-typo': 'warn', 'outside-area': 'warn',
};

export interface Summary {
  total: number;
  counts: Record<Verdict, number>;
  problems: { id: ProblemId; count: number; examples?: string[] }[];
}

export function profileLinesFor(p: FakeLeadProfile): string[] {
  const type = labelFor(cleanBusinessType(p.businessType));
  return [
    `Business name: ${p.businessName || 'not given (ask me)'}`,
    `What it offers: ${p.about || 'not given (ask me)'}`,
    `Business type: ${type || 'not given (ask me)'}`,
    `City / market: ${[p.city, countryLabel(p.country)].filter(Boolean).join(', ')}`,
    `Area I serve: ${p.serviceArea || 'not given (ask me)'}`,
  ];
}

const pct = (n: number, total: number) => (total ? `${Math.round((n / total) * 1000) / 10}%` : '0%');

/** Builds the Fix Kit (one item per problem found). Runs in the browser and in the report route. */
export function buildFixKit(s: Summary, p: FakeLeadProfile, date: string): FixItem[] {
  const source = LEAD_SOURCES.find((x) => x.value === p.source) ?? LEAD_SOURCES[3];
  const host = p.website.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  const vars: Record<string, string> = {
    url: p.website || 'no website given',
    host: host || 'your website',
    platform: source.label,
    source: source.label,
    businessType: labelFor(cleanBusinessType(p.businessType)) || 'business',
    businessName: p.businessName || 'my business',
    city: p.city || 'my city',
    country: countryLabel(p.country),
    serviceArea: p.serviceArea || 'not given',
    date,
    total: String(s.total),
    good: String(s.counts.good),
    check: String(s.counts.check),
    fake: String(s.counts.fake),
    fakeShare: pct(s.counts.fake, s.total),
  };
  const facts = [
    `Leads checked: ${s.total} (source: ${source.label})`,
    `Good: ${s.counts.good} · Check: ${s.counts.check} · Likely fake: ${s.counts.fake} (${vars.fakeShare} of this list)`,
    ...s.problems.map((x) => `${PROBLEM_LABELS[x.id]}: ${x.count} lead${x.count === 1 ? '' : 's'}${x.examples?.length ? ` (examples: ${x.examples.slice(0, 3).join('; ')})` : ''}`),
  ];
  const ctx: FixContext = { toolName: TOOL_NAME, vars, profile: profileLinesFor(p), facts };
  const items: FixItem[] = [];
  for (const x of s.problems) {
    const status = PROBLEM_STATUS[x.id];
    const found = `${x.count} of ${s.total} leads (${pct(x.count, s.total)})${x.examples?.length ? `. Examples: ${x.examples.slice(0, 3).join('; ')}` : ''}`;
    const v = { ...vars, count: String(x.count), found };
    ctx.vars = v;
    const item = renderFix(TOOL_SLUG, x.id, status, found, ctx);
    if (!item) continue;
    const own = fakeLeadSourceSteps[x.id]?.[p.source];
    if (own) item.steps = own.map((st) => fill(st, v));
    item.prompt = item.prompt
      .replace(' It reads the public HTML of the page (and of the Google Tag Manager container, if any).', ' It checked my exported lead list inside my browser (the list itself was not uploaded or shared).')
      .replace('- Built on: ', '- Where these leads come from: ');
    items.push(item);
  }
  return items.sort((a, b) => (a.status === 'fail' ? 0 : 1) - (b.status === 'fail' ? 0 : 1));
}
