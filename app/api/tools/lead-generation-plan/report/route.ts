import { NextResponse, after } from 'next/server';
import * as z from 'zod';
import { insertRow, escapeHtml } from '../../../../../lib/db';
import { sendEmail } from '../../../../../lib/mail';
import { spamReason } from '../../../../../lib/spamGuard';
import { buildLeadPlan, TOOL_NAME, TOOL_SLUG } from '../../../../../lib/tools/lead-plan';
import { buildLeadPlanPdf } from '../../../../../lib/tools/lead-plan-pdf';
import { ToolError } from '../../../../../lib/tools/safeFetch';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../../lib/tools/guard';

// "Email me the full plan (PDF)": rebuilds the plan on the server from the inputs (the browser's copy is never
// trusted), emails the PDF and saves the visitor as a CRM lead (tool_reports -> trigger -> crm_leads, source "tools").
export const maxDuration = 60;

const schema = z.object({
  url: z.string().max(500).optional(),
  businessType: z.string().max(40).optional(),
  businessName: z.string().max(120).optional(),
  about: z.string().max(300).optional(),
  offer: z.string().max(120).optional(),
  city: z.string().max(80).optional(),
  country: z.string().max(10).optional(),
  budget: z.union([z.number(), z.string().max(20)]).optional(),
  goal: z.string().max(20),
  name: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/).optional().or(z.literal('')),
  captcha: z.string().max(2048).optional(),
  company_website: z.string().optional(),
  _elapsed: z.number().optional(),
});

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    raw = {};
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Please enter your name and a valid email (and a 10-digit mobile if you add one).' }, { status: 400, headers: NOINDEX_HEADERS });
  }
  const d = parsed.data;
  if (spamReason({ honeypots: [d.company_website], elapsedMs: d._elapsed })) {
    return NextResponse.json({ ok: true }, { headers: NOINDEX_HEADERS });
  }
  if (!withinBurst(request, 3)) {
    return NextResponse.json({ ok: false, error: 'Please wait a moment and try again.' }, { status: 429, headers: NOINDEX_HEADERS });
  }
  if (!(await verifyCaptcha(d.captcha, request))) {
    return NextResponse.json({ ok: false, error: 'Please complete the “I’m human” check and try again.', captcha: true }, { status: 403, headers: NOINDEX_HEADERS });
  }
  if (!(await withinToolQuota(request, 'tool-report'))) {
    return NextResponse.json({ ok: false, error: 'You’ve reached today’s limit of emailed plans. Please try again tomorrow.' }, { status: 429, headers: NOINDEX_HEADERS });
  }

  let result;
  try {
    result = await buildLeadPlan(d);
  } catch (e) {
    const msg = e instanceof ToolError ? e.message : 'We couldn’t rebuild the plan just now. Please try again.';
    return NextResponse.json({ ok: false, error: msg }, { status: 422, headers: NOINDEX_HEADERS });
  }

  const pdf = Buffer.from(await buildLeadPlanPdf(result));
  const p = result.profile;
  const firstName = d.name.split(/\s+/)[0];
  const order = result.channels.map((c) => `${c.order}. ${c.title.split(':')[0]}${c.paid ? ` (${c.budget})` : ''}`);
  const summary = [
    `Business: ${p.name} | ${p.typeLabel || '-'} | ${p.city}, ${result.countryLabel}`,
    `Offer: ${result.offer} | Goal: ${result.goalLabel} | Budget: ${result.budgetLabel}`,
    `Plan: ${order.join(' > ')}`,
  ].join('\n');
  const slug = `${p.name}-${p.city}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

  const [mailed, saved] = await Promise.all([
    sendEmail({
      to: d.email,
      replyTo: 'hello@veloxisglobal.com',
      subject: `Your 30-day lead generation plan for ${p.name}`,
      html: `
        <p>Hi ${escapeHtml(firstName)},</p>
        <p>Here is your full <strong>${TOOL_NAME}</strong> plan for <strong>${escapeHtml(p.name)}</strong> in ${escapeHtml(p.city)} (attached as a PDF).</p>
        <p><strong>Goal:</strong> more ${escapeHtml(result.goalShort)} · <strong>Budget:</strong> ${escapeHtml(result.budgetLabel)}</p>
        <p>Your channels, in order:</p><ol>${result.channels.map((c) => `<li>${escapeHtml(c.title)}${c.paid ? ` (${escapeHtml(c.budget ?? '')})` : ' (free)'}</li>`).join('')}</ol>
        <p>The PDF has the 30-day week-by-week plan, ad copy drafts, click-by-click setup steps with official sources, and a ready AI prompt for every channel. The budget split is a starting suggestion, not a benchmark: after 2-3 weeks, move money to what brings genuine leads.</p>
        <p>Want our team to set it up with you? Book a free marketing audit call: <a href="https://cal.com/veloxisglobal/free-marketing-audit-call">cal.com/veloxisglobal/free-marketing-audit-call</a>, ask for a <a href="https://www.veloxisglobal.com/free-audit">free audit</a>, or reply to this email.</p>
        <p>The Veloxis Global team<br/>WhatsApp: +91 91940 20727 · AI assistant &amp; bookings: +91 81155 12895 · hello@veloxisglobal.com</p>`,
      attachments: [{ filename: `lead-generation-plan-${slug || 'plan'}.pdf`, content: pdf, contentType: 'application/pdf' }],
    }),
    insertRow('tool_reports', {
      tool: TOOL_SLUG,
      name: d.name,
      email: d.email.toLowerCase(),
      phone: d.phone || null,
      url: result.url ? result.url.slice(0, 500) : null,
      business_type: p.typeLabel || null,
      city: p.city.slice(0, 80) || null,
      score: null,
      summary: summary.slice(0, 1900),
    }),
  ]);

  after(() =>
    sendEmail({
      to: process.env.NOTIFICATION_EMAIL || process.env.SMTP_USER || 'hello@veloxisglobal.com',
      subject: `New tool lead: ${d.name} (Lead Plan: ${p.typeLabel || 'business'}, ${p.city}, ${result.budgetLabel})`,
      html: `<h2>New ${TOOL_NAME} request</h2>
        <p><strong>Name:</strong> ${escapeHtml(d.name)}<br/><strong>Email:</strong> ${escapeHtml(d.email)}<br/><strong>Phone:</strong> ${escapeHtml(d.phone || 'not given')}<br/><strong>Website:</strong> ${escapeHtml(result.url || 'not given')}</p>
        <pre>${escapeHtml(summary)}</pre><p>Saved in CRM: ${saved.ok ? 'yes' : 'NO (' + escapeHtml(saved.error) + ')'}</p>`,
    }).then(() => undefined),
  );

  const emailed = mailed.success && !('mock' in mailed);
  if (!emailed) {
    console.error('Lead plan email failed (CRM saved:', saved.ok, ')');
    return NextResponse.json({ ok: false, error: 'We couldn’t send the email just now. Please check the address or try again in a few minutes.' }, { status: 502, headers: NOINDEX_HEADERS });
  }
  return NextResponse.json({ ok: true }, { headers: NOINDEX_HEADERS });
}
