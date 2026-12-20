import { NextResponse, after } from 'next/server';
import * as z from 'zod';
import { insertRow, escapeHtml } from '../../../../../lib/db';
import { sendEmail } from '../../../../../lib/mail';
import { spamReason } from '../../../../../lib/spamGuard';
import { labelFor, cleanBusinessType, cleanText } from '../../../../../lib/tools/businessProfile';
import { buildFixKit, checkNap, cleanProfile, scoreGbp, TOOL_NAME, TOOL_SLUG } from '../../../../../lib/tools/gbp-score';
import { buildGbpScorePdf } from '../../../../../lib/tools/gbp-score-pdf';
import { ITEM_IDS, type Answers } from '../../../../../lib/tools/gbp-score-data';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../../lib/tools/guard';

// "Email me the report (PDF)": the browser sends the checklist answers, the business details and the NAP fields.
// The score, Fix Kit and PDF are rebuilt here from our own templates (the browser's result is never trusted), then
// emailed, and the visitor is saved as a CRM lead (tool_reports -> trigger -> crm_leads, source "tools").
export const maxDuration = 60;

const text = (max: number) => z.string().max(max).optional();
const schema = z.object({
  answers: z.record(z.string().max(40), z.enum(['yes', 'no', 'unsure', 'na'])),
  businessName: text(120),
  businessType: text(40),
  about: text(300),
  city: text(80),
  phone: text(20),
  website: text(300),
  site: z.object({ name: text(120), phones: z.array(z.string().max(20)).max(3).optional(), city: text(80) }).nullable().optional(),
  google: z.object({ name: text(120), phone: text(20), city: text(80) }).nullable().optional(),
  name: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/).optional().or(z.literal('')),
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

  const answers: Answers = {};
  for (const id of ITEM_IDS) if (d.answers[id]) answers[id] = d.answers[id];
  const profile = cleanProfile(d);
  const nap =
    d.site && d.google && (d.google.name || d.google.phone || d.google.city)
      ? checkNap(
          { name: cleanText(d.site.name, 120), phones: (d.site.phones ?? []).map((p) => p.replace(/\D/g, '')), city: cleanText(d.site.city) },
          { name: cleanText(d.google.name, 120), phone: String(d.google.phone ?? '').replace(/\D/g, ''), city: cleanText(d.google.city) },
          [profile.city],
        )
      : null;
  const result = scoreGbp(answers, nap);
  const checkedAt = new Date().toISOString();
  const date = new Date(checkedAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });
  const fixes = buildFixKit(result, profile, date);
  const pdf = Buffer.from(await buildGbpScorePdf(result, profile, fixes, checkedAt));

  const bizName = profile.businessName || 'your business';
  const type = labelFor(cleanBusinessType(profile.businessType));
  const firstName = d.name.split(/\s+/)[0];
  const top = result.fixesOrder.slice(0, 5);
  const summary = [
    `Score: ${result.score}/100 | yes ${result.counts.pass} | no ${result.counts.fail} | not sure ${result.counts.warn} | n/a ${result.counts.na}`,
    `Business: ${profile.businessName || '-'} | ${type || '-'} | ${profile.city || '-'} | phone ${profile.phone || '-'}`,
    `Top fixes: ${top.map((t) => t.item.id).join(', ') || 'none'}`,
    nap ? `NAP: ${nap.rows.map((r) => `${r.field} ${r.status}`).join(', ')}${nap.nameWords.length ? ` | name words: ${nap.nameWords.join(', ')}` : ''}` : 'NAP: not checked',
  ].join('\n');
  const slug = `${profile.businessName}-${profile.city}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

  const [mailed, saved] = await Promise.all([
    sendEmail({
      to: d.email,
      replyTo: 'hello@veloxisglobal.com',
      subject: `Your Google Business Profile Score: ${result.score}/100 for ${bizName}`,
      html: `
        <p>Hi ${escapeHtml(firstName)},</p>
        <p>Here is your <strong>${TOOL_NAME}</strong> report for <strong>${escapeHtml(bizName)}</strong> (attached as a PDF).</p>
        <p><strong>Score: ${result.score}/100.</strong> This is our own weighting of Google’s guidelines for a complete, accurate profile, based on your answers. It is not a Google score.</p>
        ${top.length ? `<p>Fix these first:</p><ol>${top.map((t) => `<li>${escapeHtml(t.item.q)}</li>`).join('')}</ol>` : '<p>Every item is done. Keep adding photos, posts and review replies every month.</p>'}
        <p>The PDF has every answer, the NAP check, and for each item to fix: why it matters with Google’s own help page, click-by-click steps and a ready AI prompt.</p>
        <p>Free tools that help: <a href="https://www.veloxisglobal.com/tools/google-review-link">Google Review Link and QR</a> · <a href="https://www.veloxisglobal.com/tools/review-reply-writer">Review Reply Writer</a></p>
        <p>Want this done for you every month? Book a free marketing audit call: <a href="https://cal.com/veloxisglobal/free-marketing-audit-call">cal.com/veloxisglobal/free-marketing-audit-call</a>, ask for a <a href="https://www.veloxisglobal.com/free-audit">free audit</a>, or reply to this email.</p>
        <p>The Veloxis Global team<br/>WhatsApp: +91 91940 20727 · AI assistant &amp; bookings: +91 81155 12895 · hello@veloxisglobal.com</p>`,
      attachments: [{ filename: `google-business-profile-score-${slug || 'report'}.pdf`, content: pdf, contentType: 'application/pdf' }],
    }),
    insertRow('tool_reports', {
      tool: TOOL_SLUG,
      name: d.name,
      email: d.email.toLowerCase(),
      phone: d.mobile || null,
      url: profile.website || null,
      business_type: type || null,
      city: profile.city || null,
      score: result.score,
      summary: summary.slice(0, 1900),
    }),
  ]);

  after(() =>
    sendEmail({
      to: process.env.NOTIFICATION_EMAIL || process.env.SMTP_USER || 'hello@veloxisglobal.com',
      subject: `New tool lead: ${d.name} (GBP Score ${result.score}/100: ${type || 'business'}, ${profile.city || 'city not given'})`,
      html: `<h2>New ${TOOL_NAME} report request</h2>
        <p><strong>Name:</strong> ${escapeHtml(d.name)}<br/><strong>Email:</strong> ${escapeHtml(d.email)}<br/><strong>Phone:</strong> ${escapeHtml(d.mobile || 'not given')}<br/><strong>Website:</strong> ${escapeHtml(profile.website || 'not given')}</p>
        <pre>${escapeHtml(summary)}</pre><p>Saved in CRM: ${saved.ok ? 'yes' : 'NO (' + escapeHtml(saved.error) + ')'}</p>`,
    }).then(() => undefined),
  );

  const emailed = mailed.success && !('mock' in mailed);
  if (!emailed) {
    console.error('GBP score email failed (CRM saved:', saved.ok, ')');
    return NextResponse.json({ ok: false, error: 'We couldn’t send the email just now. Please check the address or try again in a few minutes.' }, { status: 502, headers: NOINDEX_HEADERS });
  }
  return NextResponse.json({ ok: true }, { headers: NOINDEX_HEADERS });
}
