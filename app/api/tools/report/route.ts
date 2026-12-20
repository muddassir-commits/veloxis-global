import { NextResponse, after } from 'next/server';
import * as z from 'zod';
import { insertRow, escapeHtml } from '../../../../lib/db';
import { sendEmail } from '../../../../lib/mail';
import { spamReason } from '../../../../lib/spamGuard';
import { runLeadLeakCheck, TOOL_NAME, TOOL_SLUG } from '../../../../lib/tools/lead-leak';
import { buildLeakReportPdf } from '../../../../lib/tools/pdf';
import { ToolError } from '../../../../lib/tools/safeFetch';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../lib/tools/guard';

// "Email me the full report (PDF)": re-runs the check on the server (the browser's copy is never
// trusted, so nobody can make us email their own text), emails the PDF, and saves the visitor as a
// CRM lead (tool_reports -> trigger crm_from_tool_report -> crm_leads, source "tools").
export const maxDuration = 60;

const schema = z.object({
  tool: z.literal(TOOL_SLUG),
  url: z.string().min(3).max(500),
  businessType: z.string().max(40).optional(),
  city: z.string().max(80).optional(),
  businessName: z.string().max(120).optional(),
  about: z.string().max(300).optional(),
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
    return NextResponse.json({ ok: false, error: 'Please enter your name and a valid email (and a 10-digit mobile if you add one).', fields: parsed.error.flatten().fieldErrors }, { status: 400, headers: NOINDEX_HEADERS });
  }
  const d = parsed.data;

  // Honeypot or filled in under 3 s: look successful, do nothing.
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
    return NextResponse.json({ ok: false, error: 'You’ve reached today’s limit of emailed reports. Please try again tomorrow.' }, { status: 429, headers: NOINDEX_HEADERS });
  }

  let result;
  try {
    result = await runLeadLeakCheck({ url: d.url, businessType: d.businessType, city: d.city, businessName: d.businessName, about: d.about });
  } catch (e) {
    const msg = e instanceof ToolError ? e.message : 'We couldn’t re-check that site just now. Please try again.';
    return NextResponse.json({ ok: false, error: msg }, { status: 422, headers: NOINDEX_HEADERS });
  }

  const pdf = Buffer.from(await buildLeakReportPdf(result));
  const problems = result.checks.filter((c) => c.status === 'fail' || c.status === 'warn');
  const summary = problems.map((c) => `${c.status === 'fail' ? 'FAIL' : 'WARN'}: ${c.label}`).join('\n').slice(0, 1900);
  const firstName = d.name.split(/\s+/)[0];

  const [mailed, saved] = await Promise.all([
    sendEmail({
      to: d.email,
      replyTo: 'hello@veloxisglobal.com',
      subject: `Your Lead Leak report for ${result.host}: ${result.score}/100`,
      html: `
        <p>Hi ${escapeHtml(firstName)},</p>
        <p>Here is your full <strong>${TOOL_NAME}</strong> report for <strong>${escapeHtml(result.finalUrl)}</strong> (attached as a PDF).</p>
        <p><strong>Score: ${result.score}/100</strong> · ${result.counts.pass} passed · ${result.counts.warn} warnings · ${result.counts.fail} failed</p>
        ${problems.length ? `<p>Problems found:</p><ul>${problems.map((c) => `<li>${escapeHtml(c.label)} (${c.status === 'fail' ? 'Fail' : 'Warning'})</li>`).join('')}</ul>` : '<p>No problems found. Nice work.</p>'}
        <p>The PDF has click-by-click steps and a ready AI prompt for each problem.</p>
        <p>Want our team to fix this for you? Ask for a free audit: <a href="https://www.veloxisglobal.com/free-audit">veloxisglobal.com/free-audit</a> or reply to this email.</p>
        <p>The Veloxis Global team<br/>WhatsApp: +91 91940 20727 · AI assistant &amp; bookings: +91 81155 12895 · hello@veloxisglobal.com</p>`,
      attachments: [{ filename: `lead-leak-report-${result.host}.pdf`, content: pdf, contentType: 'application/pdf' }],
    }),
    insertRow('tool_reports', {
      tool: TOOL_SLUG,
      name: d.name,
      email: d.email.toLowerCase(),
      phone: d.phone || null,
      url: result.finalUrl.slice(0, 500),
      business_type: result.profile.typeLabel || null,
      city: result.profile.city || null,
      score: result.score,
      summary: summary || null,
    }),
  ]);

  // Owner alert (after the response, so the visitor does not wait).
  after(() =>
    sendEmail({
      to: process.env.NOTIFICATION_EMAIL || process.env.SMTP_USER || 'hello@veloxisglobal.com',
      subject: `New tool lead: ${d.name} (${result.host}, ${result.score}/100)`,
      html: `<h2>New ${TOOL_NAME} report request</h2>
        <p><strong>Name:</strong> ${escapeHtml(d.name)}<br/><strong>Email:</strong> ${escapeHtml(d.email)}<br/><strong>Phone:</strong> ${escapeHtml(d.phone || 'not given')}</p>
        <p><strong>Site:</strong> ${escapeHtml(result.finalUrl)}<br/><strong>Business:</strong> ${escapeHtml(result.profile.name)} · ${escapeHtml(result.profile.typeLabel || '-')} · <strong>City:</strong> ${escapeHtml(result.profile.city || '-')}<br/><strong>Score:</strong> ${result.score}/100</p>
        <pre>${escapeHtml(summary)}</pre><p>Saved in CRM: ${saved.ok ? 'yes' : 'NO (' + escapeHtml(saved.error) + ')'}</p>`,
    }).then(() => undefined),
  );

  const emailed = mailed.success && !('mock' in mailed);
  if (!emailed) {
    console.error('Tool report email failed (CRM saved:', saved.ok, ')');
    return NextResponse.json({ ok: false, error: 'We couldn’t send the email just now. Please check the address or try again in a few minutes.' }, { status: 502, headers: NOINDEX_HEADERS });
  }
  return NextResponse.json({ ok: true }, { headers: NOINDEX_HEADERS });
}
