import { NextResponse } from 'next/server';
import { runLeadFinder } from '../../../../lib/tools/lead-finder';
import { ToolError } from '../../../../lib/tools/safeFetch';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../lib/tools/guard';

// Map search (~1-2 s) + Overpass (up to 28 s per mirror, usually a few seconds) + the visitor's own site (8 s, in parallel).
export const maxDuration = 60;

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) ?? {};
  } catch {
    // empty body falls through to the checks below
  }
  if (!withinBurst(request)) {
    return NextResponse.json({ error: 'Too many searches in a minute. Please wait a moment and try again.' }, { status: 429, headers: NOINDEX_HEADERS });
  }
  if (!(await verifyCaptcha(body.captcha, request))) {
    return NextResponse.json({ error: 'Please complete the “I’m human” check and try again.', captcha: true }, { status: 403, headers: NOINDEX_HEADERS });
  }
  if (!(await withinToolQuota(request, 'tool-scan'))) {
    return NextResponse.json({ error: 'You’ve reached today’s limit of free searches. Please try again tomorrow.' }, { status: 429, headers: NOINDEX_HEADERS });
  }
  try {
    const { result } = await runLeadFinder({
      category: body.category,
      city: String(body.city ?? '').slice(0, 100),
      country: body.country,
      website: String(body.website ?? '').slice(0, 300),
      visitor: {
        businessName: String(body.businessName ?? ''),
        about: String(body.about ?? ''),
        businessType: String(body.businessType ?? ''),
        city: String(body.myCity ?? ''),
      },
    });
    return NextResponse.json(result, { headers: NOINDEX_HEADERS });
  } catch (e) {
    if (e instanceof ToolError) return NextResponse.json({ error: e.message }, { status: 422, headers: NOINDEX_HEADERS });
    console.error('Lead finder failed:', e);
    return NextResponse.json({ error: 'Something went wrong with the search. Please try again.' }, { status: 500, headers: NOINDEX_HEADERS });
  }
}
