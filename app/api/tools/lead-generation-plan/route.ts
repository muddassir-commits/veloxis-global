import { NextResponse } from 'next/server';
import { buildLeadPlan, NeedsInput } from '../../../../lib/tools/lead-plan';
import { ToolError } from '../../../../lib/tools/safeFetch';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../lib/tools/guard';

// Reads the visitor's site (8 s max, via safeFetch: public addresses only), then builds the plan by rules.
export const maxDuration = 30;

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) ?? {};
  } catch {
    // empty body falls through to the checks below
  }
  if (!withinBurst(request)) {
    return NextResponse.json({ error: 'Too many plans in a minute. Please wait a moment and try again.' }, { status: 429, headers: NOINDEX_HEADERS });
  }
  if (!(await verifyCaptcha(body.captcha, request))) {
    return NextResponse.json({ error: 'Please complete the “I’m human” check and try again.', captcha: true }, { status: 403, headers: NOINDEX_HEADERS });
  }
  if (!(await withinToolQuota(request, 'tool-scan'))) {
    return NextResponse.json({ error: 'You’ve reached today’s limit of free plans. Please try again tomorrow.' }, { status: 429, headers: NOINDEX_HEADERS });
  }
  try {
    const result = await buildLeadPlan({
      url: String(body.url ?? '').slice(0, 500),
      businessType: String(body.businessType ?? ''),
      businessName: String(body.businessName ?? ''),
      about: String(body.about ?? ''),
      offer: String(body.offer ?? ''),
      city: String(body.city ?? ''),
      country: String(body.country ?? 'in'),
      budget: body.budget,
      goal: String(body.goal ?? ''),
    });
    return NextResponse.json(result, { headers: NOINDEX_HEADERS });
  } catch (e) {
    if (e instanceof NeedsInput) return NextResponse.json({ error: e.message, needs: e.fields }, { status: 422, headers: NOINDEX_HEADERS });
    if (e instanceof ToolError) return NextResponse.json({ error: e.message }, { status: 422, headers: NOINDEX_HEADERS });
    console.error('Lead plan failed:', e);
    return NextResponse.json({ error: 'Something went wrong while building your plan. Please try again.' }, { status: 500, headers: NOINDEX_HEADERS });
  }
}
