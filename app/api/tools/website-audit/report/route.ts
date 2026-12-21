import { NextResponse, after } from 'next/server';
import * as z from 'zod';
import { insertRow, escapeHtml } from '../../../../../lib/db';
import { sendEmail } from '../../../../../lib/mail';
import { spamReason } from '../../../../../lib/spamGuard';
import { runAudit, type AuditResult } from '../../../../../lib/audit';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../../lib/tools/guard';

// "Email me the full report": re-runs the audit on the server (the browser's copy is never trusted,
// so nobody can make us email their own text), emails the report and saves the visitor as a lead
// (tool_reports + a copy to HQ via lib/db.ts).
export const maxDuration = 60;

const TOOL_SLUG = 'website-audit';
const TOOL_NAME = 'Website Audit';

const schema = z.object({
  tool: z.literal(TOOL_SLUG),
  url: z.string().min(3).max(500),
  name: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/).optional().or(z.literal('')),
  captcha: z.string().max(2048).optional(),
  company_website: z.string().optional(),
  _elapsed: z.number().optional(),
});

const STATUS_LABEL = { pass: 'Pass', warn: 'Needs work', fail: 'Fail', info: 'Info' } as const;

function reportHtml(r: AuditResult) {
  return r.categories
    .map((cat) => {
      const rows = r.checks
        .filter((c) => c.category === cat.id)
        .map(
          (c) =>
            `<li><strong>${escapeHtml(c.label)}</strong> (${STATUS_LABEL[c.status]}): ${escapeHtml(c.detail)}${
              c.fix && c.status !== 'pass' ? `<br/><em>Fix:</em> ${escapeHtml(c.fix)}` : ''
            }</li>`,
        )
        .join('');
      return `<h3>${escapeHtml(cat.label)}: ${cat.score}/100</h3><ul>${rows}</ul>`;
    })
    .join('');
}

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
    return NextResponse.json({ ok: false, error: 'You’ve reached today’s limit of emailed reports. Please try again tomorrow.' }, { status: 429, headers: NOINDEX_HEADERS });
  }

  let result: AuditResult;
  try {
    result = await runAudit(d.url);
  } catch {
    return NextResponse.json({ ok: false, error: 'We couldn’t re-check that site just now. Please try again.' }, { status: 422, headers: NOINDEX_HEADERS });
  }

  const problems = result.checks.filter((c) => c.status === 'fail' || c.status === 'warn');
  const summary = problems.map((c) => `${c.status === 'fail' ? 'FAIL' : 'WARN'}: ${c.label}`).join('\n').slice(0, 1900);
  const firstName = d.name.split(/\s+/)[0];

  const [mailed] = await Promise.all([
    sendEmail({
      to: d.email,
      replyTo: 'hello@veloxisglobal.com',
      subject: `Your ${TOOL_NAME} report for ${result.finalUrl}: ${result.score}/100`,
      html: `
        <p>Hi ${escapeHtml(firstName)},</p>
        <p>Here is your full <strong>${TOOL_NAME}</strong> report for <strong>${escapeHtml(result.finalUrl)}</strong>.</p>
        <p><strong>Overall score: ${result.score}/100</strong> · ${problems.length} things to fix</p>
        ${reportHtml(result)}
        <p>Want our team to fix this for you? Ask for a free audit: <a href="https://www.veloxisglobal.com/free-audit">veloxisglobal.com/free-audit</a> or reply to this email.</p>
        <p>The Veloxis Global team<br/>WhatsApp: +91 91940 20727 · hello@veloxisglobal.com</p>`,
    }),
    insertRow('tool_reports', {
      tool: TOOL_SLUG,
      name: d.name,
      email: d.email.toLowerCase(),
      phone: d.phone || null,
      url: result.finalUrl.slice(0, 500),
      score: result.score,
      summary: summary || null,
    }),
  ]);

  after(() =>
    sendEmail({
      to: process.env.NOTIFICATION_EMAIL || process.env.SMTP_USER || 'hello@veloxisglobal.com',
      subject: `New tool lead: ${d.name} (${TOOL_NAME}, ${result.score}/100)`,
      html: `<h2>New ${TOOL_NAME} report request</h2>
        <p><strong>${escapeHtml(d.name)}</strong> · ${escapeHtml(d.email)}${d.phone ? ` · ${escapeHtml(d.phone)}` : ''}</p>
        <p>Site: ${escapeHtml(result.finalUrl)} · Score ${result.score}/100</p>
        <pre>${escapeHtml(summary)}</pre>`,
    }).then(() => undefined),
  );

  if (!(mailed.success && !('mock' in mailed))) {
    return NextResponse.json({ ok: false, error: 'We couldn’t send the email just now. Please try again in a minute.' }, { status: 502, headers: NOINDEX_HEADERS });
  }
  return NextResponse.json({ ok: true }, { headers: NOINDEX_HEADERS });
}
