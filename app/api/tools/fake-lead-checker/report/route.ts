import { NextResponse, after } from 'next/server';
import * as z from 'zod';
import { insertRow, escapeHtml } from '../../../../../lib/db';
import { sendEmail } from '../../../../../lib/mail';
import { spamReason } from '../../../../../lib/spamGuard';
import { cleanBusinessType, cleanText, labelFor } from '../../../../../lib/tools/businessProfile';
import { buildFixKit, LEAD_SOURCES, PROBLEM_IDS, PROBLEM_LABELS, TOOL_NAME, TOOL_SLUG, type Country, type FakeLeadProfile, type LeadSource } from '../../../../../lib/tools/fake-lead';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../../lib/tools/guard';

// "Email me the report": the lead list itself never reaches this server. The browser sends only the summary
// counts (how many leads, how many per problem) plus the visitor's business details. The Fix Kit is rebuilt here
// from our own templates, so the email contains no visitor-supplied text except cleaned business fields.
// Saves the visitor as a CRM lead (tool_reports -> trigger crm_from_tool_report -> crm_leads, source "tools").
export const maxDuration = 30;

const count = z.number().int().min(0).max(100000);
const schema = z.object({
  total: z.number().int().min(1).max(100000),
  counts: z.object({ good: count, check: count, fake: count }),
  problems: z.array(z.object({ id: z.enum(PROBLEM_IDS as [string, ...string[]]), count })).max(PROBLEM_IDS.length),
  businessName: z.string().max(120).optional(),
  businessType: z.string().max(40).optional(),
  about: z.string().max(300).optional(),
  city: z.string().max(80).optional(),
  country: z.enum(['IN', 'AE', 'US', 'GB', 'OTHER']).optional(),
  serviceArea: z.string().max(200).optional(),
  website: z.string().max(300).optional(),
  source: z.enum(['meta', 'google', 'website', 'other']).optional(),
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
    return NextResponse.json({ ok: false, error: 'You’ve reached today’s limit of emailed reports. Please try again tomorrow.' }, { status: 429, headers: NOINDEX_HEADERS });
  }

  const website = /^[\w.-]+\.[a-z]{2,}(\/[\w./-]*)?$/i.test(d.website?.replace(/^https?:\/\//, '') ?? '') ? d.website!.slice(0, 300) : '';
  const profile: FakeLeadProfile = {
    businessName: cleanText(d.businessName, 100),
    businessType: cleanBusinessType(d.businessType),
    about: cleanText(d.about, 220),
    city: cleanText(d.city),
    country: (d.country ?? 'IN') as Country,
    serviceArea: cleanText(d.serviceArea, 200),
    website,
    source: (d.source ?? 'other') as LeadSource,
  };
  const problems = d.problems.map((p) => ({ id: p.id as (typeof PROBLEM_IDS)[number], count: Math.min(p.count, d.total) }));
  const summary = { total: d.total, counts: d.counts, problems };
  const date = new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });
  const fixes = buildFixKit(summary, profile, date);
  const sourceLabel = LEAD_SOURCES.find((s) => s.value === profile.source)?.label ?? 'Other';
  const firstName = d.name.split(/\s+/)[0];
  const c = d.counts;
  const text = `Leads: ${d.total} | Good ${c.good} | Check ${c.check} | Likely fake ${c.fake} | Source: ${sourceLabel}\n`
    + problems.map((p) => `${PROBLEM_LABELS[p.id]}: ${p.count}`).join('\n')
    + `\nBusiness: ${profile.businessName || '-'} | ${labelFor(cleanBusinessType(profile.businessType)) || '-'} | ${profile.city || '-'} | serves: ${profile.serviceArea || '-'}`;

  const fixHtml = fixes
    .map((f, i) => `
      <h3 style="margin:24px 0 4px">${i + 1}. ${escapeHtml(f.title)} (${f.status === 'fail' ? 'Fail' : 'Warning'})</h3>
      <p style="margin:0 0 6px"><strong>What we found:</strong> ${escapeHtml(f.found)}</p>
      <p style="margin:0 0 6px">${escapeHtml(f.problem)} ${escapeHtml(f.why)}</p>
      <p style="margin:0 0 6px">${f.sources.map((s) => `<a href="${s.url}">${escapeHtml(s.label)}</a>`).join('<br/>')}</p>
      <p style="margin:8px 0 4px"><strong>How to fix it</strong></p>
      <ol>${f.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
      <p style="margin:8px 0 4px"><strong>Copy-paste AI prompt</strong> (ChatGPT, Claude or Gemini)</p>
      <pre style="white-space:pre-wrap;background:#0f172a;color:#e2e8f0;padding:12px;border-radius:8px;font-size:12px">${escapeHtml(f.prompt)}</pre>`)
    .join('');

  const [mailed, saved] = await Promise.all([
    sendEmail({
      to: d.email,
      replyTo: 'hello@veloxisglobal.com',
      subject: `Your Fake Lead Checker report: ${c.fake} likely fake of ${d.total} leads`,
      html: `
        <p>Hi ${escapeHtml(firstName)},</p>
        <p>Here is your <strong>${TOOL_NAME}</strong> report. Your lead list stayed in your browser: this email only has the counts.</p>
        <p><strong>${d.total} leads checked</strong> (${escapeHtml(sourceLabel)}): ${c.good} good · ${c.check} to check · ${c.fake} likely fake.</p>
        ${problems.length ? `<ul>${problems.map((p) => `<li>${escapeHtml(PROBLEM_LABELS[p.id])}: ${p.count}</li>`).join('')}</ul>` : '<p>No problems found.</p>'}
        ${fixHtml}
        <p style="margin-top:24px">Want our team to look at your forms and ads with you? Book a free audit call: <a href="https://cal.com/veloxisglobal/free-marketing-audit-call">cal.com/veloxisglobal/free-marketing-audit-call</a>, or reply to this email.</p>
        <p>The Veloxis Global team<br/>WhatsApp: +91 91940 20727 · AI assistant &amp; bookings: +91 81155 12895 · hello@veloxisglobal.com</p>`,
    }),
    insertRow('tool_reports', {
      tool: TOOL_SLUG,
      name: d.name,
      email: d.email.toLowerCase(),
      phone: d.phone || null,
      url: website || null,
      business_type: labelFor(cleanBusinessType(profile.businessType)) || null,
      city: profile.city || null,
      score: d.total ? Math.round((c.good / d.total) * 100) : null,
      summary: text.slice(0, 1900),
    }),
  ]);

  after(() =>
    sendEmail({
      to: process.env.NOTIFICATION_EMAIL || process.env.SMTP_USER || 'hello@veloxisglobal.com',
      subject: `New tool lead: ${d.name} (Fake Lead Checker: ${c.fake}/${d.total} likely fake)`,
      html: `<h2>New ${TOOL_NAME} report request</h2>
        <p><strong>Name:</strong> ${escapeHtml(d.name)}<br/><strong>Email:</strong> ${escapeHtml(d.email)}<br/><strong>Phone:</strong> ${escapeHtml(d.phone || 'not given')}<br/><strong>Website:</strong> ${escapeHtml(website || 'not given')}</p>
        <pre>${escapeHtml(text)}</pre><p>Saved in CRM: ${saved.ok ? 'yes' : 'NO (' + escapeHtml(saved.error) + ')'}</p>`,
    }).then(() => undefined),
  );

  const emailed = mailed.success && !('mock' in mailed);
  if (!emailed) {
    console.error('Fake lead report email failed (CRM saved:', saved.ok, ')');
    return NextResponse.json({ ok: false, error: 'We couldn’t send the email just now. Please check the address or try again in a few minutes.' }, { status: 502, headers: NOINDEX_HEADERS });
  }
  return NextResponse.json({ ok: true }, { headers: NOINDEX_HEADERS });
}
