// Tool 2: Lead Finder (/tools/lead-finder). Server-only.
// Business type + city in, a list of businesses (name, phone, website, email, address) out, from
// OpenStreetMap: Nominatim finds the city, Overpass lists the businesses inside it.
// Usage policies followed: Nominatim max 1 request/second with an identifying User-Agent and caching
// (https://operations.osmfoundation.org/policies/nominatim/); Overpass shared servers with mirrors and a
// result cap. Data is ODbL: every list and CSV carries the OpenStreetMap attribution.
// No invented data: every field is what the map has; empty means the map has nothing.
import { buildBusinessProfile, profileLines, type BusinessProfile, type VisitorProfile, cleanText } from './businessProfile';
import { ToolError, tryFetch, normaliseUrl } from './safeFetch';
import { outreachTemplates } from '../fix-kit/templates/lead-finder';
import { CATEGORIES, COUNTRIES, type CategoryValue } from './lead-finder-data';
export { CATEGORIES, COUNTRIES };

export const TOOL_SLUG = 'lead-finder';
export const TOOL_NAME = 'Lead Finder';
export const ATTRIBUTION = 'Data © OpenStreetMap contributors, available under the Open Database Licence (ODbL 1.0): https://www.openstreetmap.org/copyright';
const UA = 'VeloxisGlobal-LeadFinder/1.0 (+https://www.veloxisglobal.com/tools/lead-finder; hello@veloxisglobal.com)';

const catOf = (v: unknown) => CATEGORIES.find((c) => c.value === v);

export interface FoundBusiness {
  name: string;
  category: string;
  phone: string;
  website: string;
  /** Facebook, Instagram, Google Maps or similar link: a way to reach them, not a website. */
  social: string;
  email: string;
  address: string;
  hours: string;
  mapUrl: string;
}

export interface Place {
  name: string;
  /** Search box: south, west, north, east. Every Overpass mirror supports a box (area queries fail on some). */
  bbox: [number, number, number, number];
}

export interface FinderResult {
  tool: typeof TOOL_SLUG;
  category: CategoryValue;
  categoryLabel: string;
  place: string;
  country: string;
  total: number;
  capped: boolean;
  counts: { phone: number; website: number; email: number; noWebsite: number; phoneNoWebsite: number };
  /** The first rows, shown on screen. The full list goes out only by email (CSV). */
  preview: FoundBusiness[];
  /** The visitor's own business (read from their website or typed), used for the Outreach Kit. */
  profile: BusinessProfile | null;
  outreach: OutreachItem[];
  attribution: string;
  checkedAt: string;
}

export interface OutreachItem {
  id: string;
  title: string;
  what: string;
  sources: { label: string; url: string }[];
  steps: string[];
  prompt: string;
}

export const PREVIEW_ROWS = 25;
export const MAX_RESULTS = 500;

// ---- small in-memory caches (per server instance) ----
const cache = new Map<string, { at: number; value: unknown }>();
function cached<T>(key: string, ttlMs: number): T | undefined {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  return undefined;
}
function store(key: string, value: unknown) {
  if (cache.size > 500) cache.clear();
  cache.set(key, { at: Date.now(), value });
}

let lastNominatim = 0;
async function politeWait() {
  const wait = lastNominatim + 1100 - Date.now();
  lastNominatim = Math.max(Date.now(), lastNominatim + 1100);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
}

/** Finds the city or area with Nominatim. Prefers an administrative boundary (searchable as an area). */
/** "Noida, Uttar Pradesh" rather than "Noida, Dadri, Gautam Buddha Nagar, Uttar Pradesh, India". */
function shortName(r: Record<string, string>): string {
  const parts = String(r.display_name || r.name || '').split(',').map((p) => p.trim()).filter((p) => p && !/^\d+$/.test(p));
  if (parts.length <= 2) return parts.join(', ');
  const state = parts[parts.length - 2];
  return parts[0] === state ? parts[0] : `${parts[0]}, ${state}`;
}

export async function findPlace(query: string, country: string): Promise<Place> {
  const q = cleanText(query, 80);
  if (q.length < 2) throw new ToolError('Enter a city or area, for example “Noida” or “Koramangala, Bengaluru”.');
  const key = `geo:${country}:${q.toLowerCase()}`;
  const hit = cached<Place>(key, 7 * 864e5);
  if (hit) return hit;

  await politeWait();
  const params = new URLSearchParams({ q, format: 'jsonv2', limit: '5', 'accept-language': 'en' });
  if (country) params.set('countrycodes', country);
  let rows: Array<Record<string, string>> = [];
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
      headers: { 'User-Agent': UA, Referer: 'https://www.veloxisglobal.com/tools/lead-finder' },
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(String(res.status));
    rows = await res.json();
  } catch (e) {
    console.error('Nominatim failed:', e);
    throw new ToolError('The map search is busy right now. Please try again in a minute.');
  }
  if (!rows.length) throw new ToolError(`We couldn’t find “${q}” on the map. Check the spelling or add the state, e.g. “Kharar, Punjab”.`);

  // Prefer the town or locality itself over the district around it (Pune city, not "Pune District").
  const LOCAL = /^(city|town|village|suburb|quarter|neighbourhood|city_district|borough|municipality|hamlet)$/;
  const pick = rows.find((r) => LOCAL.test(r.addresstype ?? '')) ?? rows[0];
  const rank = Number(pick.place_rank ?? 0);
  if (rank > 0 && rank <= 8) {
    throw new ToolError(`“${pick.name || q}” is a whole state or country. Search one city or locality at a time.`);
  }
  const bb = (pick.boundingbox as unknown as string[] | undefined)?.map(Number);
  const big = bb ? (bb[1] - bb[0]) * (bb[3] - bb[2]) > 0.25 : false;
  // The place's own box; for a point or a very large district, a box of about 16 x 16 km around the centre.
  const lat = Number(pick.lat);
  const lon = Number(pick.lon);
  const d = 0.075;
  const place: Place = {
    name: shortName(pick),
    bbox: bb && !big && (bb[1] - bb[0]) > 0.01 ? [bb[0], bb[2], bb[1], bb[3]] : [lat - d, lon - d, lat + d, lon + d],
  };
  store(key, place);
  return place;
}

const OVERPASS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

type OsmEl = { type: string; id: number; tags?: Record<string, string>; center?: { lat: number; lon: number }; lat?: number; lon?: number };

async function overpass(place: Place, cat: (typeof CATEGORIES)[number]): Promise<OsmEl[]> {
  const box = place.bbox.map((n) => n.toFixed(4)).join(',');
  const key = `op:${box}:${cat.value}`;
  const hit = cached<OsmEl[]>(key, 6 * 3600e3);
  if (hit) return hit;
  // Saved copy under 30 days old: use it and spare the shared Overpass servers.
  const saved = await dbCacheGet(key, 720);
  if (saved) {
    store(key, saved);
    return saved;
  }
  const parts = cat.tags.map(([k, v]) => `nwr["${k}"="${v}"]["name"];`).join('');
  const query = `[out:json][timeout:25][bbox:${box}];(${parts});out tags center ${MAX_RESULTS + 1};`;
  let lastErr: unknown;
  for (const url of OVERPASS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(15_000),
        cache: 'no-store',
      });
      const text = await res.text();
      // Busy servers answer 429/504, or 200 with an XML/HTML error page instead of JSON.
      if (!res.ok || !text.trimStart().startsWith('{')) throw new Error(`Overpass ${url} ${res.status}: ${text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 160)}`);
      const data = JSON.parse(text) as { elements?: OsmEl[]; remark?: string };
      if (data.remark && /runtime error|timed out|out of memory/i.test(data.remark)) throw new Error(`Overpass ${url}: ${data.remark.slice(0, 160)}`);
      const els = (data.elements ?? []).map((e) => ({ type: e.type, id: e.id, tags: e.tags }));
      store(key, els);
      await dbCachePut(key, els);
      return els;
    } catch (e) {
      lastErr = e;
      console.warn('Overpass mirror failed:', String(e).slice(0, 200));
    }
  }
  console.error('Overpass failed on all mirrors:', lastErr);
  // All servers busy: an older saved copy (up to 90 days) beats an error.
  const stale = await dbCacheGet(key, 2160);
  if (stale) return stale;
  throw new ToolError('The open map servers are busy right now. Please try again in a minute.');
}

// Saved results in Supabase (public map data only). Reads are open; writes need LEAD_FINDER_CACHE_KEY.
async function dbCacheGet(key: string, maxAgeHours: number): Promise<OsmEl[] | null> {
  const url = process.env.SUPABASE_URL;
  const anon = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anon) return null;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/lf_cache_get`, {
      method: 'POST',
      headers: { apikey: anon, Authorization: `Bearer ${anon}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_key: key, p_max_age_hours: maxAgeHours }),
      signal: AbortSignal.timeout(4000),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? (data as OsmEl[]) : null;
  } catch {
    return null;
  }
}

async function dbCachePut(key: string, els: OsmEl[]): Promise<void> {
  const url = process.env.SUPABASE_URL;
  const anon = process.env.SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.LEAD_FINDER_CACHE_KEY;
  if (!url || !anon || !secret) return;
  try {
    await fetch(`${url}/rest/v1/rpc/lf_cache_put`, {
      method: 'POST',
      headers: { apikey: anon, Authorization: `Bearer ${anon}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_key: key, p_data: els, p_secret: secret }),
      signal: AbortSignal.timeout(4000),
      cache: 'no-store',
    });
  } catch (e) {
    console.warn('Lead finder cache save failed:', e);
  }
}

const SOCIAL_HOSTS = /^https?:\/\/([a-z0-9-]+\.)*(facebook\.com|fb\.com|instagram\.com|wa\.me|whatsapp\.com|linktr\.ee|goo\.gl|maps\.app\.goo\.gl|google\.[a-z.]+\/maps|g\.page|justdial\.com|indiamart\.com|sulekha\.com|practo\.com|zomato\.com|swiggy\.com)(\/|$)/i;

const firstOf = (t: Record<string, string>, keys: string[]) => keys.map((k) => t[k]).find((v) => v && v.trim())?.trim() ?? '';

function cleanPhone(raw: string, country: string): string {
  const first = raw.split(/[;,/]/)[0].trim();
  const digits = first.replace(/[^\d+]/g, '');
  if (country === 'in') {
    const d = digits.replace(/^(\+|00)?91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
    if (/^[6-9]\d{9}$/.test(d)) return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
  }
  return first.slice(0, 30);
}

function toRow(el: OsmEl, catLabel: string, country: string): FoundBusiness {
  const t = el.tags ?? {};
  let website = firstOf(t, ['website', 'contact:website', 'url']).split(/[;\s]/)[0];
  if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;
  let social = firstOf(t, ['contact:facebook', 'facebook', 'contact:instagram', 'instagram']);
  if (SOCIAL_HOSTS.test(website)) {
    social = website;
    website = '';
  }
  if (social && !/^https?:\/\//i.test(social)) social = /^[\w.]+$/.test(social) ? '' : `https://${social}`;
  const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
  const address = t['addr:full'] || [street, t['addr:suburb'] || t['addr:neighbourhood'], t['addr:city'], t['addr:postcode']].filter(Boolean).join(', ');
  return {
    name: t.name.slice(0, 120),
    category: catLabel,
    phone: cleanPhone(firstOf(t, ['phone', 'contact:phone', 'contact:mobile', 'mobile']), country),
    website: website.slice(0, 200),
    social: social.slice(0, 200),
    email: firstOf(t, ['email', 'contact:email']).slice(0, 120),
    address: address.slice(0, 200),
    hours: (t.opening_hours ?? '').slice(0, 100),
    mapUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
  };
}

const rank = (b: FoundBusiness) => (b.phone ? 0 : 2) + (b.website ? 0 : 1);

/** Runs the search. Returns every row (for the CSV) plus the on-screen result. */
export async function runLeadFinder(input: {
  category: unknown;
  city: unknown;
  country?: unknown;
  website?: unknown;
  visitor?: VisitorProfile;
}): Promise<{ result: FinderResult; rows: FoundBusiness[] }> {
  const cat = catOf(input.category);
  if (!cat) throw new ToolError('Pick a business type.');
  const country = COUNTRIES.some((c) => c.value === input.country) ? String(input.country) : 'in';
  const place = await findPlace(String(input.city ?? ''), country);

  // Business profile first (owner rule): read the visitor's own site if given, else use what they typed.
  const profileP = readVisitorBusiness(input.website, input.visitor ?? {});
  const [els, profile] = await Promise.all([overpass(place, cat), profileP]);

  const seen = new Set<string>();
  const rows: FoundBusiness[] = [];
  for (const el of els) {
    if (!el.tags?.name) continue;
    if (el.tags.brand || el.tags['brand:wikidata']) continue; // chain outlets: not decision makers locally
    const row = toRow(el, cat.label, country);
    const k = `${row.name.toLowerCase()}|${row.phone || row.address}`;
    if (seen.has(k)) continue;
    seen.add(k);
    rows.push(row);
  }
  const capped = rows.length > MAX_RESULTS;
  rows.splice(MAX_RESULTS);
  rows.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));

  const counts = {
    phone: rows.filter((r) => r.phone).length,
    website: rows.filter((r) => r.website).length,
    email: rows.filter((r) => r.email).length,
    noWebsite: rows.filter((r) => !r.website).length,
    phoneNoWebsite: rows.filter((r) => r.phone && !r.website).length,
  };
  const result: FinderResult = {
    tool: TOOL_SLUG,
    category: cat.value,
    categoryLabel: cat.label,
    place: place.name,
    country,
    total: rows.length,
    capped,
    counts,
    preview: rows.slice(0, PREVIEW_ROWS),
    profile,
    outreach: [],
    attribution: ATTRIBUTION,
    checkedAt: new Date().toISOString(),
  };
  result.outreach = buildOutreachKit(result);
  return { result, rows };
}

async function readVisitorBusiness(website: unknown, visitor: VisitorProfile): Promise<BusinessProfile | null> {
  const raw = String(website ?? '').trim().slice(0, 300);
  const hasTyped = Boolean(visitor.about || visitor.businessName || visitor.businessType);
  if (!raw) return hasTyped ? buildBusinessProfile(null, visitor.businessName || 'Your business', visitor) : null;
  let host = raw;
  try {
    const u = normaliseUrl(raw);
    host = u.hostname.replace(/^www\./, '');
    const page = await tryFetch(u, { timeoutMs: 8000 });
    return buildBusinessProfile(page?.body ?? null, host, visitor);
  } catch {
    return buildBusinessProfile(null, host, visitor);
  }
}

// ---------------- Outreach Kit (the Fix Kit standard, for a lead list) ----------------

function buildOutreachKit(r: FinderResult): OutreachItem[] {
  const date = new Date(r.checkedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
  const vars: Record<string, string> = {
    category: r.categoryLabel.toLowerCase(),
    place: r.place,
    total: String(r.total),
    phone: String(r.counts.phone),
    website: String(r.counts.website),
    email: String(r.counts.email),
    noWebsite: String(r.counts.noWebsite),
    phoneNoWebsite: String(r.counts.phoneNoWebsite),
    india: r.country === 'in' ? 'yes' : 'no',
    date,
  };
  const me = r.profile ? profileLines(r.profile) : ['My business: not given yet (ask me what I sell, to whom, my city and my price range before writing anything)'];
  return outreachTemplates
    .filter((t) => !t.when || t.when(r))
    .map((t) => ({
      id: t.id,
      title: fill(t.title, vars),
      what: fill(t.what, vars),
      sources: t.sources.filter((s) => r.country === 'in' || !s.indiaOnly).map(({ label, url }) => ({ label, url })),
      steps: t.steps.map((s) => fill(s, vars)),
      prompt: [
        'ROLE',
        `You are ${t.role}. You help small business owners win their first customers without spamming anyone.`,
        '',
        'CONTEXT',
        ...me.map((l) => `- ${l}`),
        `- I used the free ${TOOL_NAME} by Veloxis Global on ${date}. It lists businesses from OpenStreetMap (community map data, may be incomplete or out of date).`,
        `- Search: ${r.categoryLabel} in ${r.place}`,
        `- Found ${r.total} businesses: ${r.counts.phone} with a phone number, ${r.counts.website} with a website, ${r.counts.email} with an email, ${r.counts.noWebsite} with no website listed.`,
        '',
        'TASK',
        fill(t.task, vars),
        '',
        'CONSTRAINTS',
        ...[...t.constraints.map((c) => fill(c, vars)), ...SHARED_OUTREACH_RULES(r.country === 'in')].map((c) => `- ${c}`),
        '',
        'OUTPUT FORMAT',
        ...t.output.map((o, i) => `${i + 1}. ${fill(o, vars)}`),
      ].join('\n'),
    }));
}

function SHARED_OUTREACH_RULES(india: boolean): string[] {
  return [
    'Fit everything to my business and to this type of customer: their daily problems, the words they use, what they already pay for. If my business details are missing or look wrong, ask me first and stop.',
    'Do not guess facts about any listed business. Only use what I paste in or what is on their own website or Google listing.',
    'No fake urgency, no fake discounts, no invented results, case studies, client names or numbers. If you mention a figure, name its source.',
    'Every message must say who I am and give an easy way to say no (for example "Reply STOP and I won’t message again"). Respect a no at once.',
    india
      ? 'I am in India: no bulk or automated WhatsApp to people who have not opted in (WhatsApp Business Policy), and follow TRAI rules on unsolicited commercial calls and SMS. Keep it one-to-one and personal.'
      : 'Follow the email and calling rules of the country I am selling in, and keep outreach one-to-one and personal.',
    'Write in simple, warm language a busy owner reads in 10 seconds on a phone. Offer Hindi/Hinglish versions if I ask.',
  ];
}

function fill(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? 'not found');
}

/** CSV with a header row and the ODbL attribution as the last line. */
export function toCsv(rows: FoundBusiness[]): string {
  const esc = (v: string) => {
    // Stop spreadsheet formula injection; phone numbers we formatted ourselves (+91 98xxx xxxxx) are safe.
    const s = /^[=+\-@\t\r]/.test(v) && !/^\+[\d ]{6,20}$/.test(v) ? `'${v}` : v;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ['Name', 'Category', 'Phone', 'Website', 'Social or listing link', 'Email', 'Address', 'Opening hours', 'Map link'];
  const lines = rows.map((r) => [r.name, r.category, r.phone, r.website, r.social, r.email, r.address, r.hours, r.mapUrl].map(esc).join(','));
  return `﻿${[head.join(','), ...lines, '', esc(ATTRIBUTION)].join('\r\n')}\r\n`;
}

