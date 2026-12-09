import { NextResponse } from 'next/server';
import { buildBusinessProfile } from '../../../../../lib/tools/businessProfile';
import { normaliseUrl, tryFetch, ToolError } from '../../../../../lib/tools/safeFetch';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../../lib/tools/guard';

// Review Reply Writer, step 1 (optional): read the visitor's website to learn the business (name, type, city,
// offer) so replies fit the business and can use its phone number. Only the website address is sent here; the reviews never leave the browser.
export const maxDuration = 20;

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) ?? {};
  } catch {
    // empty body falls through to the url check
  }
  const raw = String(body.url ?? '').trim().slice(0, 300);
  if (!raw) return NextResponse.json({ error: 'Enter your website address, or fill in your business details by hand.' }, { status: 400, headers: NOINDEX_HEADERS });
  if (!withinBurst(request)) {
    return NextResponse.json({ error: 'Too many requests in a minute. Please wait a moment and try again.' }, { status: 429, headers: NOINDEX_HEADERS });
  }
  if (!(await verifyCaptcha(body.captcha, request))) {
    return NextResponse.json({ error: 'Please complete the “I’m human” check and try again.', captcha: true }, { status: 403, headers: NOINDEX_HEADERS });
  }
  if (!(await withinToolQuota(request, 'tool-scan'))) {
    return NextResponse.json({ error: 'You’ve reached today’s limit of free checks. Please fill in your business details by hand.' }, { status: 429, headers: NOINDEX_HEADERS });
  }
  let host = raw;
  try {
    const u = normaliseUrl(raw);
    host = u.hostname.replace(/^www\./, '');
    const page = await tryFetch(u, { timeoutMs: 8000 });
    const profile = buildBusinessProfile(page?.body ?? null, host, {});
    return NextResponse.json({ profile, website: u.toString() }, { headers: NOINDEX_HEADERS });
  } catch (e) {
    if (e instanceof ToolError) return NextResponse.json({ error: e.message }, { status: 422, headers: NOINDEX_HEADERS });
    console.error('Review reply writer profile read failed:', e);
    return NextResponse.json({ profile: buildBusinessProfile(null, host, {}), website: '' }, { headers: NOINDEX_HEADERS });
  }
}
