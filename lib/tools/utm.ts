// UTM Builder: pure functions (no network, no Node APIs) used in the browser. Everything is built client side.
// Rules come from Google's own pages (GA4 Help "URL builders: Collect campaign data with custom URLs" and
// "Default channel group"). The channel guess below is an approximation of those rules, labelled as such in the UI.

export interface UtmFields {
  landing: string;
  source: string;
  medium: string;
  campaign: string;
  term: string;
  content: string;
  id: string;
}

export interface Preset {
  key: string;
  label: string;
  source: string;
  medium: string;
  /** One plain line shown under the picker. */
  note: string;
  /** Optional dynamic values the platform fills in itself. */
  dynamic?: { label: string; fields: Partial<UtmFields>; help: string; helpUrl: string };
  /** Offline / print: GA4 has no channel for it, so "Unassigned" is expected. */
  offline?: boolean;
  /** Google Ads: auto-tagging is preferred. */
  google?: boolean;
}

export const PRESETS: Preset[] = [
  {
    key: 'meta-ads',
    label: 'Meta ads (Facebook and Instagram)',
    source: 'facebook',
    medium: 'paid_social',
    note: 'Paid ads on Facebook and Instagram. Put the link in the ad’s “Website URL” or in “URL parameters”.',
    dynamic: {
      label: 'Let Meta fill in the names (dynamic parameters)',
      fields: { campaign: '{{campaign.name}}', content: '{{ad.name}}', term: '{{adset.name}}', id: '{{campaign.id}}' },
      help: 'Meta swaps each {{…}} for the real campaign, ad set and ad name when someone clicks. Name your campaigns in lowercase with dashes in Ads Manager, because GA4 will show exactly what Meta sends.',
      helpUrl: 'https://www.facebook.com/business/help/1016122818401732',
    },
  },
  {
    key: 'google-ads',
    label: 'Google Ads',
    source: 'google',
    medium: 'cpc',
    google: true,
    note: 'Google Ads is best left to auto-tagging (gclid). Only add UTMs if you have a reason, for example to also see the campaign name in other tools.',
    dynamic: {
      label: 'Optional: ValueTrack values from Google',
      fields: { id: '{campaignid}', content: '{creative}', term: '{keyword}' },
      help: 'ValueTrack parameters are written in single braces and Google fills them when someone clicks. Use them in the Final URL suffix or tracking template.',
      helpUrl: 'https://support.google.com/google-ads/answer/2375447',
    },
  },
  { key: 'instagram-bio', label: 'Instagram bio or story link', source: 'instagram', medium: 'social', note: 'The link in your Instagram profile, a story sticker or a reel caption.' },
  { key: 'facebook-post', label: 'Facebook page post or group', source: 'facebook', medium: 'social', note: 'A normal (not paid) post on your Facebook page or a group.' },
  { key: 'whatsapp', label: 'WhatsApp status, broadcast or catalogue', source: 'whatsapp', medium: 'social', note: 'Links you share in WhatsApp status or a broadcast to people who agreed to hear from you.' },
  { key: 'email', label: 'Email newsletter', source: 'newsletter', medium: 'email', note: 'Links inside your emails. GA4 files medium “email” under the Email channel.' },
  { key: 'youtube', label: 'YouTube description or pinned comment', source: 'youtube', medium: 'organic_video', note: 'Links in a video description. Medium contains “video”, so GA4 reads it as Organic Video.' },
  { key: 'qr-print', label: 'QR code or printed material', source: 'flyer', medium: 'offline', offline: true, note: 'Posters, flyers, visiting cards, packaging. GA4 has no channel for offline, so it shows as “Unassigned” in the channel report; you still see it in Source / medium.' },
  { key: 'custom', label: 'Something else (type your own)', source: '', medium: '', note: 'Type your own source and medium. Use the same words every time.' },
];

export const MEDIUM_HINTS = ['cpc', 'paid_social', 'social', 'email', 'organic_video', 'display', 'affiliate', 'referral', 'sms'];

/* ---------- GA4 default channel group (approximation of the official rules) ---------- */

const PAID_MEDIUM = /^(.*cp.*|ppc|retargeting|paid.*)$/i;
const SOCIAL_SITES = ['facebook', 'fb', 'instagram', 'ig', 'whatsapp', 'twitter', 'x', 't.co', 'linkedin', 'pinterest', 'reddit', 'tiktok', 'snapchat', 'threads', 'telegram', 'quora', 'tumblr'];
const SEARCH_SITES = ['google', 'bing', 'yahoo', 'duckduckgo', 'baidu', 'yandex', 'ecosia'];
const VIDEO_SITES = ['youtube', 'vimeo', 'dailymotion'];
const ORGANIC_SOCIAL_MEDIUMS = ['social', 'social-network', 'social-media', 'sm', 'social network', 'social media'];
const norm = (s: string) => s.trim().toLowerCase().replace(/^www\./, '').replace(/\.(com|in|net|org)$/, '');

/** Which GA4 default channel a manually tagged link should land in. Approximate: GA4's own site lists are longer. */
export function channelFor(source: string, medium: string): string {
  const s = norm(source);
  const m = medium.trim().toLowerCase();
  if (!s && !m) return 'Direct';
  if (PAID_MEDIUM.test(m)) {
    if (SOCIAL_SITES.includes(s)) return 'Paid Social';
    if (SEARCH_SITES.includes(s)) return 'Paid Search';
    if (VIDEO_SITES.includes(s)) return 'Paid Video';
    return 'Paid Other';
  }
  if (['display', 'banner', 'expandable', 'interstitial', 'cpm'].includes(m)) return 'Display';
  if (SOCIAL_SITES.includes(s) || ORGANIC_SOCIAL_MEDIUMS.includes(m)) return 'Organic Social';
  if (VIDEO_SITES.includes(s) || /video/.test(m)) return 'Organic Video';
  if (m === 'organic' || SEARCH_SITES.includes(s)) return 'Organic Search';
  if (['email', 'e-mail', 'e_mail', 'e mail'].includes(m) || ['email', 'e-mail', 'e_mail', 'e mail'].includes(s)) return 'Email';
  if (m === 'affiliate') return 'Affiliates';
  if (['referral', 'app', 'link'].includes(m)) return 'Referral';
  if (s === 'sms' || m === 'sms') return 'SMS';
  return 'Unassigned';
}

/* ---------- Values ---------- */

/** {{campaign.name}} (Meta) or {campaignid} (Google ValueTrack): filled by the ad platform, never edited by us. */
export const isDynamic = (v: string) => /\{\{?[\w.]+\}?\}/.test(v);

/** Lowercase, trim, spaces to dashes. Dynamic placeholders are left alone. */
export function cleanValue(v: string): string {
  if (isDynamic(v)) return v.trim();
  return v.trim().toLowerCase().replace(/\s+/g, '-');
}

const KEYS: [keyof UtmFields, string][] = [
  ['id', 'utm_id'],
  ['source', 'utm_source'],
  ['medium', 'utm_medium'],
  ['campaign', 'utm_campaign'],
  ['term', 'utm_term'],
  ['content', 'utm_content'],
];
const UTM_KEYS = new Set(['utm_id', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_source_platform', 'utm_creative_format', 'utm_marketing_tactic']);

export function parseLanding(raw: string): URL | null {
  const t = raw.trim();
  if (!t) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    return u.hostname.includes('.') ? u : null;
  } catch {
    return null;
  }
}

function encodeValue(v: string): string {
  if (isDynamic(v)) return v; // keep {{ad.name}} / {campaignid} exactly as the platform expects
  return encodeURIComponent(v);
}

export interface BuiltLink {
  url: string;
  /** utm_ keys that were already on the landing link and got replaced. */
  replaced: string[];
  /** Other query parameters kept as they were. */
  kept: number;
  hasFragment: boolean;
}

/** Builds the final link. Keeps other query parameters and the #fragment (the fragment always goes last). */
export function buildLink(f: UtmFields): BuiltLink | null {
  const u = parseLanding(f.landing);
  if (!u) return null;
  const existing = u.search.replace(/^\?/, '').split('&').filter(Boolean);
  const replaced: string[] = [];
  const kept = existing.filter((p) => {
    const k = decodeURIComponentSafe(p.split('=')[0]).toLowerCase();
    if (UTM_KEYS.has(k)) {
      replaced.push(k);
      return false;
    }
    return true;
  });
  const added = KEYS.filter(([k]) => f[k].trim()).map(([k, name]) => `${name}=${encodeValue(f[k].trim())}`);
  const query = [...kept, ...added].join('&');
  const url = `${u.origin}${u.pathname}${query ? `?${query}` : ''}${u.hash}`;
  return { url, replaced, kept: kept.length, hasFragment: !!u.hash };
}

function decodeURIComponentSafe(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/* ---------- Checks ---------- */

export type IssueId =
  | 'bad-url'
  | 'missing-fields'
  | 'uppercase'
  | 'spaces'
  | 'channel-mismatch'
  | 'source-alias'
  | 'internal-link'
  | 'google-autotag'
  | 'pii-in-utm'
  | 'dynamic-names';

export interface Issue {
  id: IssueId;
  status: 'warn' | 'fail';
  /** What exactly was found, plain words. Goes into the Fix Kit and the AI prompt. */
  found: string;
}

const ALIAS_GROUPS: string[][] = [
  ['facebook', 'fb', 'face-book', 'meta'],
  ['instagram', 'ig', 'insta'],
  ['google', 'goog', 'adwords'],
  ['youtube', 'yt'],
  ['whatsapp', 'wa', 'whats-app'],
  ['linkedin', 'li'],
  ['email', 'e-mail', 'newsletter', 'mailer'],
];

/** Another spelling of the same source that the visitor already used in saved links. */
export function aliasClash(source: string, savedSources: string[]): string | null {
  const s = source.trim().toLowerCase();
  const group = ALIAS_GROUPS.find((g) => g.includes(s));
  if (!group) return null;
  const other = savedSources.map((x) => x.trim().toLowerCase()).find((x) => x !== s && group.includes(x));
  return other ?? null;
}

const looksLikePii = (v: string) => /[^\s@]+@[^\s@]+\.[^\s@]+/.test(v) || /(?:\+?91[\s-]?)?[6-9]\d{9}\b/.test(v.replace(/[\s-]/g, ''));

export function checkLink(
  f: UtmFields,
  ctx: { preset?: Preset; onOwnSite: boolean; savedSources: string[] },
): Issue[] {
  const out: Issue[] = [];
  if (!parseLanding(f.landing)) {
    return [{ id: 'bad-url', status: 'fail', found: f.landing.trim() ? `“${f.landing.trim().slice(0, 80)}” is not a full web address.` : 'No landing page address entered.' }];
  }
  const missing = (['source', 'medium', 'campaign'] as const).filter((k) => !f[k].trim());
  if (missing.length) {
    out.push({
      id: 'missing-fields',
      status: missing.includes('source') || missing.includes('medium') ? 'fail' : 'warn',
      found: `Empty: ${missing.map((k) => `utm_${k}`).join(', ')}. Google says to always use utm_source, utm_medium and utm_campaign.`,
    });
  }
  const vals = KEYS.map(([k, name]) => ({ k, name, v: f[k].trim() })).filter((x) => x.v);
  const upper = vals.filter((x) => !isDynamic(x.v) && x.v !== x.v.toLowerCase());
  if (upper.length) out.push({ id: 'uppercase', status: 'warn', found: `Capital letters in ${upper.map((x) => `${x.name}=${x.v}`).join(', ')}. GA4 treats “Facebook” and “facebook” as two different sources.` });
  const spaced = vals.filter((x) => !isDynamic(x.v) && /[\s%&#?=+]/.test(x.v));
  if (spaced.length) out.push({ id: 'spaces', status: 'warn', found: `Spaces or special characters in ${spaced.map((x) => `${x.name}=${x.v}`).join(', ')}.` });
  const pii = vals.filter((x) => looksLikePii(x.v));
  if (pii.length) out.push({ id: 'pii-in-utm', status: 'fail', found: `${pii.map((x) => x.name).join(', ')} looks like an email address or phone number.` });
  if (vals.some((x) => isDynamic(x.v)) && ctx.preset?.key === 'meta-ads') {
    out.push({ id: 'dynamic-names', status: 'warn', found: 'Meta dynamic names are on. GA4 will show your Ads Manager campaign, ad set and ad names exactly as typed there, capitals and spaces included.' });
  }
  if (f.source.trim() && f.medium.trim()) {
    const ch = channelFor(f.source, f.medium);
    if (ch === 'Unassigned' && !ctx.preset?.offline) {
      out.push({ id: 'channel-mismatch', status: 'warn', found: `source “${f.source.trim()}” + medium “${f.medium.trim()}” does not match any GA4 default channel rule, so it would land in “Unassigned”.` });
    } else if (ctx.preset && !ctx.preset.offline && ctx.preset.key !== 'custom') {
      const want = channelFor(ctx.preset.source, ctx.preset.medium);
      if (ch !== want && ch !== 'Unassigned') out.push({ id: 'channel-mismatch', status: 'warn', found: `For “${ctx.preset.label}” the link should land in ${want}, but source “${f.source.trim()}” + medium “${f.medium.trim()}” lands in ${ch}.` });
    }
  }
  const clash = aliasClash(f.source, ctx.savedSources);
  if (clash) out.push({ id: 'source-alias', status: 'warn', found: `You use utm_source=${f.source.trim().toLowerCase()} here but utm_source=${clash} in a saved link. GA4 will show them as two sources.` });
  if (ctx.onOwnSite) out.push({ id: 'internal-link', status: 'fail', found: 'You said this link will sit on your own website. UTMs on internal links restart the visit and hide the real source.' });
  if (ctx.preset?.google && vals.length) out.push({ id: 'google-autotag', status: 'warn', found: 'This link is for Google Ads. With auto-tagging on, Google’s gclid already tells GA4 the source, so manual UTMs are usually not needed.' });
  return out;
}

/* ---------- Business profile -> campaign names ---------- */

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export const monthTag = (d = new Date()) => `${MONTHS[d.getMonth()]}${String(d.getFullYear()).slice(2)}`;

const TYPE_SLUG: Record<string, string> = {
  ecommerce: 'store', clinic: 'clinic', 'real-estate': 'property', 'local-service': 'service', coaching: 'courses', restaurant: 'restaurant', agency: 'agency', other: 'brand',
};

export function suggestCampaigns(p: { type?: string; city?: string; name?: string }, preset: Preset | undefined, when = new Date()): string[] {
  const t = TYPE_SLUG[p.type ?? ''] ?? 'brand';
  const c = slug(p.city ?? '');
  const m = monthTag(when);
  const channel = preset?.key === 'email' ? 'newsletter' : preset?.key === 'qr-print' ? 'poster' : 'leads';
  const list = [c ? `${c}-${t}-${channel}-${m}` : `${t}-${channel}-${m}`, `${t}-offer-${m}`, `${t}-brand-awareness-${m}`];
  return [...new Set(list.filter((x) => x.length > 3))];
}

/* ---------- Bulk, CSV, naming sheet ---------- */

function csvCell(v: string): string {
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}
export function toCsv(rows: string[][]): string {
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}

export function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',' || ch === '\t') { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

export interface BulkRow {
  fields: UtmFields;
  link: string;
  channel: string;
  issues: Issue[];
}

/** Bulk input: one row per line, columns landing,campaign,content,term,source,medium (source and medium default to the preset). */
export function buildBulk(text: string, preset: Preset | undefined, defaults: { landing: string; onOwnSite: boolean }): BulkRow[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const body = /^landing/i.test(lines[0] ?? '') ? lines.slice(1) : lines;
  const used: string[] = [];
  return body.slice(0, 300).map((l) => {
    const c = parseCsvLine(l);
    const fields: UtmFields = {
      landing: c[0] || defaults.landing,
      campaign: c[1] ?? '',
      content: c[2] ?? '',
      term: c[3] ?? '',
      source: c[4] || preset?.source || '',
      medium: c[5] || preset?.medium || '',
      id: '',
    };
    const built = buildLink(fields);
    const issues = checkLink(fields, { preset, onOwnSite: defaults.onOwnSite, savedSources: used });
    used.push(fields.source);
    return { fields, link: built?.url ?? '', channel: channelFor(fields.source, fields.medium), issues };
  });
}

export const BULK_HEADER = ['landing_url', 'campaign', 'content', 'term', 'source', 'medium'];

export interface SavedLink {
  id: string;
  label: string;
  url: string;
  source: string;
  medium: string;
  campaign: string;
  channel: string;
  created: string;
}

export function savedToCsv(list: SavedLink[]): string {
  return toCsv([['name', 'link', 'utm_source', 'utm_medium', 'utm_campaign', 'ga4_channel', 'created'], ...list.map((s) => [s.label, s.url, s.source, s.medium, s.campaign, s.channel, s.created])]);
}

/** A one-page naming convention the visitor can keep and share with whoever runs their ads. */
export function namingSheet(p: { name?: string; type?: string; typeLabel?: string; city?: string }): string {
  const biz = p.name || 'My business';
  const ex = suggestCampaigns({ type: p.type, city: p.city }, undefined)[0];
  const lines = [
    `UTM NAMING CONVENTION: ${biz}${p.city ? `, ${p.city}` : ''}`,
    '',
    'Why: GA4 reads every value exactly as typed. "Facebook", "facebook" and "fb" become three different rows, and your reports stop adding up. One rule sheet fixes that.',
    'Source: Google Analytics Help, "URL builders: Collect campaign data with custom URLs" (https://support.google.com/analytics/answer/10917952)',
    '',
    'THE RULES',
    '1. Always lowercase. No capital letters.',
    '2. No spaces. Use a dash (-) inside names, and an underscore only in the mediums listed below.',
    '3. Always fill utm_source, utm_medium and utm_campaign.',
    '4. One source name per platform, written the same way every time (facebook, not fb or Facebook).',
    '5. Never put UTMs on links inside your own website.',
    '6. Never put an email address, phone number or name of a person in any UTM value.',
    '7. Google Ads: keep auto-tagging on and do not add manual UTMs unless you have a reason.',
    '',
    'SOURCE AND MEDIUM TO USE (medium decides the GA4 channel, see https://support.google.com/analytics/answer/9756891)',
    ...PRESETS.filter((x) => x.key !== 'custom').map((x) => `- ${x.label}: utm_source=${x.source}  utm_medium=${x.medium}`),
    '',
    'CAMPAIGN NAME PATTERN',
    '  <city>-<what you sell>-<goal>-<month><yy>',
    `  Example for ${biz}: ${ex}`,
    '',
    'EXTRA FIELDS',
    '- utm_content = which ad or button (for example video-1, carousel-2, bio-link).',
    '- utm_term = paid keyword or ad set (lowercase).',
    '- utm_id = campaign ID if the platform gives one.',
    '',
    'BEFORE YOU PUBLISH A LINK: build it in the Veloxis UTM Builder (https://www.veloxisglobal.com/tools/utm-builder), click it once, then check GA4 > Reports > Realtime.',
  ];
  return lines.join('\r\n');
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
