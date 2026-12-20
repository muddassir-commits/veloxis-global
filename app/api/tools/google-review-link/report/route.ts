import { NextResponse, after } from 'next/server';
import * as z from 'zod';
import QRCode from 'qrcode';
import { insertRow, escapeHtml } from '../../../../../lib/db';
import { sendEmail } from '../../../../../lib/mail';
import { spamReason } from '../../../../../lib/spamGuard';
import { cleanBusinessType, cleanText, labelFor } from '../../../../../lib/tools/businessProfile';
import {
  ASK_PLANS, buildFixKit, buildMessages, findIssues, OFFICIAL, parseReviewLink, TOOL_NAME, TOOL_SLUG,
  type AskPlan, type LinkState, type ReviewProfile, type Verified,
} from '../../../../../lib/tools/review-link';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../../lib/tools/guard';

// "Email me my review kit": the server re-checks the link itself (only official Google review links pass, so
// nobody can make us email an arbitrary link), makes the QR code (PNG + SVG attachments), and rebuilds the
// messages and Fix Kit from our own templates. Saves the visitor as a CRM lead
// (tool_reports -> trigger crm_from_tool_report -> crm_leads, source "tools"). Nothing is fetched from the link.
export const maxDuration = 30;

const schema = z.object({
  link: z.string().trim().min(5).max(600),
  businessName: z.string().max(120).optional(),
  businessType: z.string().max(40).optional(),
  about: z.string().max(300).optional(),
  city: z.string().max(80).optional(),
  website: z.string().max(300).optional(),
  verified: z.enum(['yes', 'no', 'not-sure']).optional(),
  askPlan: z.enum(['everyone', 'happy-only', 'incentive', 'not-sure']).optional(),
  name: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/).optional().or(z.literal('')),
  captcha: z.string().max(2048).optional(),
  company_website: z.string().optional(),
  _elapsed: z.number().optional(),
});

const pre = (s: string) => `<pre style="white-space:pre-wrap;background:#f1f5f9;padding:12px;border-radius:8px;font-size:13px;font-family:inherit">${escapeHtml(s)}</pre>`;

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
  const link = parseReviewLink(d.link);
  if (!link.ok) {
    return NextResponse.json({ ok: false, error: link.error }, { status: 422, headers: NOINDEX_HEADERS });
  }
  if (!(await withinToolQuota(request, 'tool-report'))) {
    return NextResponse.json({ ok: false, error: 'You’ve reached today’s limit of emailed kits. Please try again tomorrow.' }, { status: 429, headers: NOINDEX_HEADERS });
  }

  const website = /^[\w.-]+\.[a-z]{2,}(\/[\w./-]*)?$/i.test(d.website?.replace(/^https?:\/\//, '') ?? '') ? d.website!.slice(0, 300) : '';
  const profile: ReviewProfile = {
    businessName: cleanText(d.businessName, 100),
    businessType: cleanBusinessType(d.businessType),
    about: cleanText(d.about, 220),
    city: cleanText(d.city),
    website,
    verified: (d.verified ?? 'not-sure') as Verified,
    askPlan: (d.askPlan ?? 'not-sure') as AskPlan,
  };
  const state: LinkState = { mode: 'ok', parsed: link };
  const date = new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });
  const fixes = buildFixKit(findIssues(state, profile), state, profile, date);
  const en = buildMessages(profile.businessName, link.url, 'en');
  const hg = buildMessages(profile.businessName, link.url, 'hinglish');

  const qrOpts = { errorCorrectionLevel: 'M' as const, margin: 4, color: { dark: '#000000', light: '#ffffff' } };
  const [png, svg] = await Promise.all([QRCode.toBuffer(link.url, { ...qrOpts, type: 'png', width: 1200 }), QRCode.toString(link.url, { ...qrOpts, type: 'svg' })]);
  const slug = (profile.businessName || 'business').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'business';
  const firstName = d.name.split(/\s+/)[0];
  const plan = ASK_PLANS.find((a) => a.value === profile.askPlan)?.label ?? 'Not decided yet';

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

  const summary = `Review link: ${link.url} (${link.kind})\nBusiness: ${profile.businessName || '-'} | ${labelFor(cleanBusinessType(profile.businessType)) || '-'} | ${profile.city || '-'}\nVerified: ${profile.verified} | Plan: ${plan}\nIssues: ${fixes.map((f) => f.id).join(', ') || 'none'}`;

  const [mailed, saved] = await Promise.all([
    sendEmail({
      to: d.email,
      replyTo: 'hello@veloxisglobal.com',
      subject: `Your Google review kit${profile.businessName ? ` for ${profile.businessName}` : ''}`,
      html: `
        <p>Hi ${escapeHtml(firstName)},</p>
        <p>Here is your <strong>${TOOL_NAME}</strong> kit. The QR code is attached as a PNG (for printing) and an SVG (sharp at any size).</p>
        <p><strong>Your review link:</strong> <a href="${escapeHtml(link.url)}">${escapeHtml(link.url)}</a><br/>Open it once on your phone to check that your review box opens.</p>
        <h3>WhatsApp message (English)</h3>${pre(en.whatsapp)}
        <h3>WhatsApp message (Hinglish)</h3>${pre(hg.whatsapp)}
        <h3>SMS</h3>${pre(en.sms)}
        <h3>What to say at the counter</h3>${pre(en.counter)}
        <p>Replace {customer} with the customer’s first name. More languages and the email version are on the tool page: <a href="https://www.veloxisglobal.com/tools/google-review-link">veloxisglobal.com/tools/google-review-link</a></p>
        <h3>Google’s rules, in short</h3>
        <ul><li>Ask every customer the same way. Never only the happy ones.</li><li>No discount, gift or offer for a review.</li><li>Never ask for 5 stars or tell people what to write.</li><li>No reviews from staff, family or yourself, and no pressure to review in the shop.</li></ul>
        <p>Source: <a href="${OFFICIAL.policy}">Google Maps fake engagement policy</a> · <a href="${OFFICIAL.getReviews}">Create a Google link or QR code to request reviews</a></p>
        ${fixHtml}
        <p style="margin-top:24px">Want this done for you every month? Book a free call with our team: <a href="https://cal.com/veloxisglobal/free-marketing-audit-call">cal.com/veloxisglobal/free-marketing-audit-call</a>, or reply to this email.</p>
        <p>The Veloxis Global team<br/>WhatsApp: +91 91940 20727 · AI assistant &amp; bookings: +91 81155 12895 · hello@veloxisglobal.com</p>`,
      attachments: [
        { filename: `google-review-qr-${slug}.png`, content: png, contentType: 'image/png' },
        { filename: `google-review-qr-${slug}.svg`, content: Buffer.from(svg, 'utf8'), contentType: 'image/svg+xml' },
      ],
    }),
    insertRow('tool_reports', {
      tool: TOOL_SLUG,
      name: d.name,
      email: d.email.toLowerCase(),
      phone: d.phone || null,
      url: website || null,
      business_type: labelFor(cleanBusinessType(profile.businessType)) || null,
      city: profile.city || null,
      score: null,
      summary: summary.slice(0, 1900),
    }),
  ]);

  after(() =>
    sendEmail({
      to: process.env.NOTIFICATION_EMAIL || process.env.SMTP_USER || 'hello@veloxisglobal.com',
      subject: `New tool lead: ${d.name} (Google Review Link${profile.businessName ? `: ${profile.businessName}` : ''})`,
      html: `<h2>New ${TOOL_NAME} kit request</h2>
        <p><strong>Name:</strong> ${escapeHtml(d.name)}<br/><strong>Email:</strong> ${escapeHtml(d.email)}<br/><strong>Phone:</strong> ${escapeHtml(d.phone || 'not given')}<br/><strong>Website:</strong> ${escapeHtml(website || 'not given')}</p>
        <pre>${escapeHtml(summary)}</pre><p>Saved in CRM: ${saved.ok ? 'yes' : 'NO (' + escapeHtml(saved.error) + ')'}</p>`,
    }).then(() => undefined),
  );

  const emailed = mailed.success && !('mock' in mailed);
  if (!emailed) {
    console.error('Review link kit email failed (CRM saved:', saved.ok, ')');
    return NextResponse.json({ ok: false, error: 'We couldn’t send the email just now. Please check the address or try again in a few minutes.' }, { status: 502, headers: NOINDEX_HEADERS });
  }
  return NextResponse.json({ ok: true }, { headers: NOINDEX_HEADERS });
}
