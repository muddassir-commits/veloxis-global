import { NextResponse, after } from 'next/server';
import * as z from 'zod';
import { insertRow, escapeHtml } from '../../../../../lib/db';
import { sendEmail } from '../../../../../lib/mail';
import { spamReason } from '../../../../../lib/spamGuard';
import { cleanBusinessType, cleanText, labelFor } from '../../../../../lib/tools/businessProfile';
import { analyse, buildFixKit, MAX_REVIEW_CHARS, MAX_REVIEWS, TOOL_NAME, TOOL_SLUG, type ReplyProfile } from '../../../../../lib/tools/review-reply';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../../lib/tools/guard';

// "Email me my replies": the browser sends the reviews the visitor pasted (the page says so), the settings and the
// business details. Replies and the Fix Kit are rebuilt here from our own templates, and every visitor-supplied
// text is escaped. The CRM row (tool_reports -> trigger -> crm_leads, source "tools") keeps only counts, never
// the review text.
export const maxDuration = 30;

const review = z.object({
  text: z.string().max(MAX_REVIEW_CHARS),
  name: z.string().max(60).optional(),
  stars: z.number().int().min(1).max(5),
  notCustomer: z.boolean().optional(),
  ownerReply: z.string().max(MAX_REVIEW_CHARS).optional(),
});
const schema = z.object({
  reviews: z.array(review).min(1).max(MAX_REVIEWS),
  tone: z.enum(['warm', 'professional', 'short']),
  lang: z.enum(['en', 'hi', 'hinglish']),
  seed: z.number().int().min(0).max(1000).optional(),
  businessName: z.string().max(120).optional(),
  businessType: z.string().max(40).optional(),
  about: z.string().max(300).optional(),
  city: z.string().max(80).optional(),
  website: z.string().max(300).optional(),
  bizPhone: z.string().max(20).optional(),
  phoneIsWhatsApp: z.boolean().optional(),
  bizEmail: z.string().max(120).optional(),
  signer: z.string().max(60).optional(),
  name: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/).optional().or(z.literal('')),
  captcha: z.string().max(2048).optional(),
  company_website: z.string().optional(),
  _elapsed: z.number().optional(),
});

const nl2br = (s: string) => escapeHtml(s).replace(/\n/g, '<br/>');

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
  const bizEmail = /^[\w.+-]+@[\w-]+\.[\w.]+$/.test(d.bizEmail ?? '') ? d.bizEmail! : '';
  const profile: ReplyProfile = {
    businessName: cleanText(d.businessName, 100),
    businessType: cleanBusinessType(d.businessType),
    about: cleanText(d.about, 220),
    city: cleanText(d.city),
    website,
    phone: (d.bizPhone ?? '').replace(/[^\d+ -]/g, '').slice(0, 20),
    phoneIsWhatsApp: d.phoneIsWhatsApp ?? true,
    email: bizEmail,
    signer: cleanText(d.signer, 60),
  };
  const a = analyse(
    d.reviews.map((r) => ({ text: r.text, name: r.name ?? '', stars: r.stars, notCustomer: r.notCustomer, ownerReply: r.ownerReply })),
    profile,
    { tone: d.tone, lang: d.lang, seed: d.seed ?? 0 },
  );
  const date = new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });
  const fixes = buildFixKit(a, profile, date);
  const c = a.counts;
  const firstName = d.name.split(/\s+/)[0];
  const text = `Reviews: ${c.total} | positive ${c.positive} | mixed ${c.mixed} | negative ${c.negative} | already answered ${c.answered} | tone ${d.tone} | language ${d.lang}\n`
    + fixes.map((f) => `${f.title}: ${f.status}`).join('\n')
    + `\nBusiness: ${profile.businessName || '-'} | ${labelFor(cleanBusinessType(profile.businessType)) || '-'} | ${profile.city || '-'}`;

  const replyHtml = a.reviews
    .map((r) => `
      <h3 style="margin:24px 0 4px">Review ${r.index + 1}${r.name ? ` · ${escapeHtml(r.name)}` : ''} · ${r.stars}★</h3>
      <p style="margin:0 0 8px;color:#475569"><em>${nl2br(r.text || '(rating only, no text)')}</em></p>
      ${r.replies.map((rep, i) => `<p style="margin:0 0 4px"><strong>Reply ${i + 1}</strong></p><p style="margin:0 0 10px;background:#f1f5f9;padding:10px;border-radius:8px">${nl2br(rep)}</p>`).join('')}`)
    .join('');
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
      subject: `Your review replies: ${c.total} review${c.total === 1 ? '' : 's'}, 3 drafts each`,
      html: `
        <p>Hi ${escapeHtml(firstName)},</p>
        <p>Here are your <strong>${TOOL_NAME}</strong> drafts. Read each one, make sure it is true for your business, then paste it into Google (Business Profile > Read reviews > Reply).</p>
        <p><strong>${c.total} reviews:</strong> ${c.positive} positive · ${c.mixed} mixed · ${c.negative} negative.</p>
        ${replyHtml}
        ${fixes.length ? `<h2 style="margin-top:32px">Fix Kit</h2>${fixHtml}` : ''}
        <p style="margin-top:24px">Want every review answered for you? Book a free call with our team: <a href="https://cal.com/veloxisglobal/free-marketing-audit-call">cal.com/veloxisglobal/free-marketing-audit-call</a>, or reply to this email.</p>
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
      score: c.total ? Math.round((c.positive / c.total) * 100) : null,
      summary: text.slice(0, 1900),
    }),
  ]);

  after(() =>
    sendEmail({
      to: process.env.NOTIFICATION_EMAIL || process.env.SMTP_USER || 'hello@veloxisglobal.com',
      subject: `New tool lead: ${d.name} (Review Reply Writer: ${c.negative}/${c.total} negative)`,
      html: `<h2>New ${TOOL_NAME} request</h2>
        <p><strong>Name:</strong> ${escapeHtml(d.name)}<br/><strong>Email:</strong> ${escapeHtml(d.email)}<br/><strong>Phone:</strong> ${escapeHtml(d.phone || 'not given')}<br/><strong>Website:</strong> ${escapeHtml(website || 'not given')}</p>
        <pre>${escapeHtml(text)}</pre><p>Saved in CRM: ${saved.ok ? 'yes' : 'NO (' + escapeHtml(saved.error) + ')'}</p>`,
    }).then(() => undefined),
  );

  const emailed = mailed.success && !('mock' in mailed);
  if (!emailed) {
    console.error('Review reply email failed (CRM saved:', saved.ok, ')');
    return NextResponse.json({ ok: false, error: 'We couldn’t send the email just now. Please check the address or try again in a few minutes.' }, { status: 502, headers: NOINDEX_HEADERS });
  }
  return NextResponse.json({ ok: true }, { headers: NOINDEX_HEADERS });
}
