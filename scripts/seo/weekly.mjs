// Weekly SEO + AEO + GEO check in one command (about a minute). Read-only: it changes nothing.
// Runs in parallel: site health, Search Console (7 and 28 days vs the period before), Google AI features,
// index status of every sitemap URL, a full crawl with link check, and AI-crawler access + llms.txt.
// Credentials: env GOOGLE_SA_JSON (cloud) or ~/.gsc/service_account.json (PC).
// Usage: node scripts/seo/weekly.mjs   (exit code is always 0; read the "NEEDS ACTION" list at the end)
import { readFileSync, existsSync } from 'node:fs';
import { createSign } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';

const BASE = 'https://www.veloxisglobal.com';
const SITE = 'sc-domain:veloxisglobal.com';
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot', 'Bingbot'];
const action = [];
const out = [];

const get = async (url, headers = {}) => {
  try {
    const r = await fetch(url, { redirect: 'manual', headers, signal: AbortSignal.timeout(15000) });
    return { status: r.status, location: r.headers.get('location') ?? '', text: await r.text() };
  } catch (e) {
    return { status: `failed (${e.name})`, location: '', text: '' };
  }
};
const pool = async (items, size, fn) => {
  const res = [];
  let i = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (i < items.length) { const k = i++; res[k] = await fn(items[k]); }
  }));
  return res;
};

async function token() {
  const f = join(homedir(), '.gsc', 'service_account.json');
  const raw = process.env.GOOGLE_SA_JSON || (existsSync(f) ? readFileSync(f, 'utf8') : '');
  if (!raw) throw new Error('No Google service account: set GOOGLE_SA_JSON');
  const sa = JSON.parse(raw);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
  const sig = createSign('RSA-SHA256').update(unsigned).sign(sa.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${unsigned}.${sig}`,
  });
  if (!r.ok) throw new Error(`Google token: ${r.status}`);
  return (await r.json()).access_token;
}

const api = async (tok, url, body) => {
  const r = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${tok}`, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.json();
};
// Search Console data settles after about 2 days, so every window ends 3 days ago.
const day = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
const search = async (tok, from, to, extra = {}) =>
  (await api(tok, `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`, { startDate: day(from), endDate: day(to), rowLimit: 5000, ...extra })).rows ?? [];
const line = (r) => (r ? `${r.clicks} clicks, ${r.impressions} impressions, CTR ${(r.ctr * 100).toFixed(2)}%${r.position ? `, position ${r.position.toFixed(1)}` : ''}` : 'no data');

async function searchConsole(tok) {
  const [w, wp, m, mp, ai, aip, pw, pwp, q] = await Promise.all([
    search(tok, 9, 3), search(tok, 16, 10), search(tok, 30, 3), search(tok, 58, 31),
    search(tok, 30, 3, { scope: 'generativeAi' }), search(tok, 58, 31, { scope: 'generativeAi' }),
    search(tok, 16, 3, { dimensions: ['page'] }), search(tok, 30, 17, { dimensions: ['page'] }),
    search(tok, 30, 3, { dimensions: ['query'] }),
  ]);
  const s = [`Last 7 days (${day(9)} to ${day(3)}): ${line(w[0])}`, `Week before: ${line(wp[0])}`, `Last 28 days: ${line(m[0])}`, `28 days before: ${line(mp[0])}`,
    `Google AI answers, last 28 days: ${line(ai[0])}`, `Google AI answers, 28 days before: ${line(aip[0])}`];
  const before = new Map(pwp.map((r) => [r.keys[0], r]));
  const now = new Map(pw.map((r) => [r.keys[0], r]));
  const diff = [...new Set([...before.keys(), ...now.keys()])]
    .map((u) => ({ u: u.replace(BASE, '') || '/', c: now.get(u)?.clicks ?? 0, pc: before.get(u)?.clicks ?? 0, i: now.get(u)?.impressions ?? 0, pi: before.get(u)?.impressions ?? 0 }))
    .sort((a, b) => a.c - a.pc - (b.c - b.pc));
  const fmt = (d) => `  ${d.u}: clicks ${d.pc} -> ${d.c}, impressions ${d.pi} -> ${d.i}`;
  s.push('Biggest click losses (14 days vs 14 before):', ...diff.filter((d) => d.c < d.pc).slice(0, 6).map(fmt));
  s.push('Biggest click gains:', ...diff.filter((d) => d.c > d.pc).reverse().slice(0, 6).map(fmt));
  s.push('Close to page 1 (position 8-20, 28 days):', ...q.filter((r) => r.position >= 8 && r.position <= 20).sort((a, b) => b.impressions - a.impressions).slice(0, 12).map((r) => `  "${r.keys[0].slice(0, 90)}" ${r.impressions} impressions, position ${r.position.toFixed(1)}`));
  if ((w[0]?.clicks ?? 0) < (wp[0]?.clicks ?? 0) * 0.7) action.push('Search clicks fell more than 30% week on week: find the pages above and the cause before changing titles');
  return s;
}

// Kept on purpose: holds our 749-website research, which the homepage and llms.txt cite.
const KEEP = ['real-estate-landing-page-conversion-hacks'];
// Posts that never found readers: live 60+ days, no click in 16 months of data and under 60 impressions.
async function deadPosts(tok) {
  const seen = new Map();
  for (const r of await search(tok, 480, 3, { dimensions: ['page'] })) {
    const u = r.keys[0].split('#')[0];
    const s = seen.get(u) ?? { c: 0, i: 0 };
    seen.set(u, { c: s.c + r.clicks, i: s.i + r.impressions });
  }
  const live = readFileSync('content/blog/published.txt', 'utf8').split('\n').map((x) => x.trim()).filter(Boolean);
  const dead = live
    .map((slug) => ({ slug, date: JSON.parse(readFileSync(`content/blog/${slug}/post.json`, 'utf8')).date, ...(seen.get(`${BASE}/blog/${slug}`) ?? { c: 0, i: 0 }) }))
    .filter((p) => !KEEP.includes(p.slug) && p.date <= day(60) && p.c === 0 && p.i < 60);
  if (dead.length) action.push(`${dead.length} post(s) could be archived: owner decides`);
  return dead.length ? dead.map((p) => `  /blog/${p.slug}: live since ${p.date}, 0 clicks, ${p.i} impressions`) : ['None'];
}

async function indexing(tok, urls) {
  const rows = await pool(urls, 24, async (u) => {
    try {
      const x = (await api(tok, 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', { inspectionUrl: u, siteUrl: SITE })).inspectionResult?.indexStatusResult ?? {};
      return { u, ok: x.verdict === 'PASS', state: x.coverageState ?? 'unknown', seen: (x.lastCrawlTime ?? 'never').slice(0, 10) };
    } catch (e) {
      return { u, error: e.message.slice(0, 80) };
    }
  });
  const failed = rows.filter((r) => r.error);
  const bad = rows.filter((r) => !r.error && !r.ok);
  if (bad.length) action.push(`${bad.length} page(s) not indexed by Google: owner requests indexing for new ones, Claude adds internal links`);
  if (failed.length) action.push(`${failed.length} index check(s) failed: result is incomplete, run again`);
  return [`${rows.length - bad.length - failed.length} of ${rows.length} indexed`, ...bad.map((r) => `  ${r.u.replace(BASE, '')}: ${r.state}, last crawl ${r.seen}`), ...failed.slice(0, 3).map((r) => `  check failed: ${r.u} ${r.error}`)];
}

async function crawl(urls) {
  const problems = [];
  const links = new Map();
  const titles = new Map();
  await pool(urls, 8, async (u) => {
    const { status, text: h } = await get(u);
    const p = u.replace(BASE, '') || '/';
    if (status !== 200) { problems.push(`${p}: ${status}`); return; }
    const body = h.replace(/<script[\s\S]*?<\/script>/g, '');
    const title = h.match(/<title>([^<]*)/)?.[1] ?? '';
    if (!title) problems.push(`${p}: no title`);
    else if (titles.has(title)) problems.push(`${p}: same title as ${titles.get(title)}`);
    titles.set(title, p);
    if (!/<meta name="description" content="[^"]+/.test(h)) problems.push(`${p}: no meta description`);
    const canonical = h.match(/rel="canonical" href="([^"]*)/)?.[1];
    if ((canonical ?? '').replace(/\/$/, '') !== u.replace(/\/$/, '')) problems.push(`${p}: canonical is ${canonical ?? 'missing'}`);
    const h1 = (body.match(/<h1/g) ?? []).length;
    if (h1 !== 1) problems.push(`${p}: ${h1} h1 tags`);
    if (/name="robots" content="[^"]*noindex/.test(h)) problems.push(`${p}: noindex but in the sitemap`);
    if (p.startsWith('/blog/') && !p.startsWith('/blog/industry') && !/"FAQPage"/.test(h)) problems.push(`${p}: no FAQ schema`);
    for (const [, l] of body.matchAll(/href="(\/[^"#?]*)/g)) {
      if (l.startsWith('/_next')) continue;
      if (!links.has(l)) links.set(l, new Set());
      links.get(l).add(p);
    }
  });
  const known = new Set(urls.map((u) => u.replace(BASE, '') || '/'));
  const others = [...links.keys()].filter((l) => !known.has(l));
  const res = await pool(others, 8, (l) => get(BASE + l));
  others.forEach((l, i) => { if (res[i].status !== 200) problems.push(`link ${l}: ${res[i].status} ${res[i].location} (on ${links.get(l).size} pages)`); });
  for (const p of known) if (![...(links.get(p) ?? [])].some((x) => x !== p)) problems.push(`${p}: no internal link points here`);
  if (problems.length) action.push(`${problems.length} crawl problem(s): fix in the PR`);
  return [`${urls.length} pages and ${others.length} other links checked, ${problems.length} problems`, ...problems.slice(0, 30).map((x) => `  ${x}`)];
}

async function aiAccess(urls) {
  const [robots, llms, full, ...bots] = await Promise.all([get(`${BASE}/robots.txt`), get(`${BASE}/llms.txt`), get(`${BASE}/llms-full.txt`),
    ...AI_BOTS.map((b) => get(`${BASE}/`, { 'user-agent': `Mozilla/5.0 (compatible; ${b}/1.0)` }))]);
  const s = [];
  AI_BOTS.forEach((b, i) => {
    const named = robots.text.includes(b);
    s.push(`  ${b}: homepage ${bots[i].status}, ${named ? 'named in robots.txt' : 'NOT named in robots.txt'}`);
    if (bots[i].status !== 200 || !named) action.push(`${b} may be blocked (homepage ${bots[i].status})`);
  });
  const posts = urls.filter((u) => u.includes('/blog/') && !u.includes('/blog/industry'));
  const missing = posts.filter((u) => !llms.text.includes(u) && !full.text.includes(u));
  s.push(`  llms.txt ${llms.status}, llms-full.txt ${full.status}, ${posts.length - missing.length} of ${posts.length} blog posts listed`);
  if (llms.status !== 200 || full.status !== 200 || missing.length) action.push(`llms files: status ${llms.status}/${full.status}, ${missing.length} posts missing`);
  return s;
}

async function health() {
  const r = await get(`${BASE}/api/health`);
  if (r.status !== 200) action.push(`URGENT: website health check failed: ${r.text.slice(0, 120)}`);
  return [r.text.slice(0, 200)];
}

const urls = [...(await get(`${BASE}/sitemap.xml`)).text.matchAll(/<loc>([^<]+)/g)].map((m) => m[1]);
if (!urls.length) action.push('URGENT: sitemap.xml is empty or unreachable');
let tok = null;
let tokError = '';
try { tok = await token(); } catch (e) { tokError = e.message; }
const google = (fn) => (tok ? fn() : Promise.reject(new Error(tokError)));
const jobs = [
  ['Site health', health()],
  ['Google Search Console', google(() => searchConsole(tok))],
  ['Posts nobody finds (60+ days, 0 clicks, under 60 impressions)', google(() => deadPosts(tok))],
  ['Google index', google(() => indexing(tok, urls))],
  ['Crawl', crawl(urls)],
  ['AI crawlers and llms.txt', aiAccess(urls)],
];
const done = await Promise.allSettled(jobs.map(([, p]) => p));
done.forEach((r, i) => {
  out.push(`\n## ${jobs[i][0]}`);
  if (r.status === 'fulfilled') out.push(...r.value);
  else { out.push(`NOT CHECKED: ${r.reason.message}`); action.push(`${jobs[i][0]} was not checked: ${r.reason.message}`); }
});
console.log(`# Weekly SEO, AEO and GEO check, ${day(0)}`);
console.log(out.join('\n'));
console.log(`\n## NEEDS ACTION (${action.length})`);
console.log(action.length ? action.map((a) => `- ${a}`).join('\n') : 'Nothing');
