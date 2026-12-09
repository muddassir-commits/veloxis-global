import { NextResponse } from 'next/server';
import { buildBusinessProfile } from '../../../../lib/tools/businessProfile';
import { ToolError, normaliseUrl, tryFetch } from '../../../../lib/tools/safeFetch';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../lib/tools/guard';

// Reads the visitor's own website once (home page only) to learn their business name, type, city and offer,
// so the UTM Builder can suggest campaign names. The link building itself happens in the browser.
export const maxDuration = 20;

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) ?? {};
  } catch {
    // empty body falls through to the url check
  }
  const raw = String(body.url ?? '').slice(0, 500);
  if (!raw.trim()) return NextResponse.json({ error: 'Enter your website address.' }, { status: 400, headers: NOINDEX_HEADERS });
  if (!withinBurst(request)) {
    return NextResponse.json({ error: 'Too many checks in a minute. Please wait a moment and try again.' }, { status: 429, headers: NOINDEX_HEADERS });
  }
  if (!(await verifyCaptcha(body.captcha, request))) {
    return NextResponse.json({ error: 'Please complete the “I’m human” check and try again.', captcha: true }, { status: 403, headers: NOINDEX_HEADERS });
  }
  if (!(await withinToolQuota(request, 'tool-scan'))) {
    return NextResponse.json({ error: 'You’ve reached today’s limit of free checks. Please try again tomorrow.' }, { status: 429, headers: NOINDEX_HEADERS });
  }
  try {
    const u = normaliseUrl(raw);
    const page = await tryFetch(u, { timeoutMs: 8000 });
    const host = u.hostname.replace(/^www\./, '');
    const profile = buildBusinessProfile(page?.body ?? null, host, {});
    return NextResponse.json({ profile, host, readable: !!page, site: u.origin }, { headers: NOINDEX_HEADERS });
  } catch (e) {
    if (e instanceof ToolError) return NextResponse.json({ error: e.message }, { status: 422, headers: NOINDEX_HEADERS });
    console.error('UTM builder profile failed:', e);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500, headers: NOINDEX_HEADERS });
  }
}
