import { NextResponse } from 'next/server';
import { runLeadLeakCheck } from '../../../../lib/tools/lead-leak';
import { ToolError } from '../../../../lib/tools/safeFetch';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../lib/tools/guard';

// Main page (10 s) + contact page and Tag Manager container in parallel (8 s): well under 30 s.
export const maxDuration = 30;

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) ?? {};
  } catch {
    // empty body falls through to the url check
  }
  const url = String(body.url ?? '').slice(0, 500);
  if (!url.trim()) return NextResponse.json({ error: 'Enter a website address.' }, { status: 400, headers: NOINDEX_HEADERS });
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
    const result = await runLeadLeakCheck({
      url,
      businessType: String(body.businessType ?? ''),
      city: String(body.city ?? ''),
      businessName: String(body.businessName ?? ''),
      about: String(body.about ?? ''),
    });
    return NextResponse.json(result, { headers: NOINDEX_HEADERS });
  } catch (e) {
    if (e instanceof ToolError) return NextResponse.json({ error: e.message }, { status: 422, headers: NOINDEX_HEADERS });
    console.error('Lead leak check failed:', e);
    return NextResponse.json({ error: 'Something went wrong while checking that site. Please try again.' }, { status: 500, headers: NOINDEX_HEADERS });
  }
}
