// Index check: inspects every sitemap URL with the Search Console URL Inspection API and prints a summary.
// Run: node scripts/seo/index-check.mjs [--json out.json]
// Credentials: env GOOGLE_SA_JSON (cloud) or ~/.gsc/service_account.json (PC). Quota: 2,000 inspections/day.
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { createSign } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';

const SITE = 'sc-domain:veloxisglobal.com';
const SITEMAP = 'https://www.veloxisglobal.com/sitemap.xml';

function sa() {
  if (process.env.GOOGLE_SA_JSON) return JSON.parse(process.env.GOOGLE_SA_JSON);
  const p = join(homedir(), '.gsc', 'service_account.json');
  if (existsSync(p)) return JSON.parse(readFileSync(p, 'utf8'));
  throw new Error('No Google service account');
}

async function token() {
  const k = sa(); const now = Math.floor(Date.now() / 1000);
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = `${b({ alg: 'RS256', typ: 'JWT' })}.${b({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
  const sig = createSign('RSA-SHA256').update(unsigned).sign(k.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${unsigned}.${sig}` });
  return (await r.json()).access_token;
}

const xml = await (await fetch(SITEMAP)).text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const tok = await token();
const rows = [];
for (let i = 0; i < urls.length; i += 8) {
  const part = await Promise.all(urls.slice(i, i + 8).map(async (u) => {
    const r = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
      method: 'POST', headers: { authorization: `Bearer ${tok}`, 'content-type': 'application/json' },
      body: JSON.stringify({ inspectionUrl: u, siteUrl: SITE }),
    });
    const j = await r.json(); const x = j.inspectionResult?.indexStatusResult || {};
    return { url: u.replace('https://www.veloxisglobal.com', '') || '/', verdict: x.verdict || j.error?.message || '?', state: x.coverageState || '', crawled: (x.lastCrawlTime || '').slice(0, 10), canonical: x.googleCanonical || '' };
  }));
  rows.push(...part);
}
const bad = rows.filter((r) => r.verdict !== 'PASS');
console.log(`${urls.length} sitemap URLs, ${urls.length - bad.length} indexed (PASS), ${bad.length} not`);
for (const r of bad) console.log(`${r.state.padEnd(45)} ${r.crawled.padEnd(11)} ${r.url}`);
const out = process.argv.indexOf('--json');
if (out > -1) writeFileSync(process.argv[out + 1], JSON.stringify(rows, null, 1));
