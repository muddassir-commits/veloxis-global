import { NextResponse, after } from 'next/server';
import * as z from 'zod';
import QRCode from 'qrcode';
import { insertRow, escapeHtml } from '../../../../../lib/db';
import { sendEmail } from '../../../../../lib/mail';
import { spamReason } from '../../../../../lib/spamGuard';
import { cleanBusinessType, cleanText, labelFor } from '../../../../../lib/tools/businessProfile';
import {
  buildFixKit, buildLink, buildSnippets, findIssues, normaliseNumber, TOOL_NAME, TOOL_SLUG, USAGES, WA_TYPES,
  type Greeting, type Usage, type WaProfile, type WaType,
} from '../../../../../lib/tools/wa-link';
import { OFFICIAL } from '../../../../../lib/tools/wa-link-data';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../../lib/tools/guard';

// "Email me my WhatsApp kit": the server rebuilds the link itself from the number and message (so nobody can make
// us email an arbitrary link), makes the QR code (PNG + SVG attachments) and rebuilds the snippets and Fix Kit
// from our own templates. Saves the visitor as a CRM lead (tool_reports -> trigger -> crm_leads, source "tools").
// Nothing is fetched from any link.
export const maxDuration = 30;

const schema = z.object({
  country: z.string().max(8),
  number: z.string().trim().min(5).max(30),
  message: z.string().max(1000).optional(),
  businessName: z.string().max(120).optional(),
  businessType: z.string().max(40).optional(),
  about: z.string().max(300).optional(),
  city: z.string().max(80).optional(),
  website: z.string().max(300).optional(),
  waType: z.enum(['business', 'personal', 'not-on-wa', 'not-sure']).optional(),
  greeting: z.enum(['yes', 'no', 'not-sure']).optional(),
  usage: z.enum(['inbound', 'outbound']).optional(),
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
  const num = normaliseNumber(d.country, d.number);
  if (!num.ok) {
    return NextResponse.json({ ok: false, error: num.error }, { status: 422, headers: NOINDEX_HEADERS });
  }
  if (!(await withinToolQuota(request, 'tool-report'))) {
    return NextResponse.json({ ok: false, error: 'You’ve reached today’s limit of emailed kits. Please try again tomorrow.' }, { status: 429, headers: NOINDEX_HEADERS });
  }

  const message = (d.message ?? '').replace(/\s+/g, ' ').trim().slice(0, 1000);
  const link = buildLink(num.number, message);
  const website = /^[\w.-]+\.[a-z]{2,}(\/[\w./-]*)?$/i.test(d.website?.replace(/^https?:\/\//, '') ?? '') ? d.website!.slice(0, 300) : '';
  const profile: WaProfile = {
    businessName: cleanText(d.businessName, 100),
    businessType: cleanBusinessType(d.businessType),
    about: cleanText(d.about, 220),
    city: cleanText(d.city),
    website,
    waType: (d.waType ?? 'not-sure') as WaType,
    greeting: (d.greeting ?? 'not-sure') as Greeting,
    usage: (d.usage ?? 'inbound') as Usage,
  };
  const date = new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });
  const fixes = buildFixKit(findIssues(num, message, profile), num, link, message, profile, date);
  const snippets = buildSnippets(link, profile.businessName);

  const qrOpts = { errorCorrectionLevel: 'M' as const, margin: 4, color: { dark: '#000000', light: '#ffffff' } };
  const [png, svg] = await Promise.all([QRCode.toBuffer(link, { ...qrOpts, type: 'png', width: 1200 }), QRCode.toString(link, { ...qrOpts, type: 'svg' })]);
  const slug = (profile.businessName || 'business').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'business';
  const firstName = d.name.split(/\s+/)[0];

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

  const summary = `WhatsApp link: ${link}\nBusiness: ${profile.businessName || '-'} | ${labelFor(cleanBusinessType(profile.businessType)) || '-'} | ${profile.city || '-'}\nAccount: ${WA_TYPES.find((w) => w.value === profile.waType)?.label} | Greeting: ${profile.greeting} | Use: ${USAGES.find((u) => u.value === profile.usage)?.label}\nIssues: ${fixes.map((f) => f.id).join(', ') || 'none'}`;

  const [mailed, saved] = await Promise.all([
    sendEmail({
      to: d.email,
      replyTo: 'hello@veloxisglobal.com',
      subject: `Your WhatsApp link and QR${profile.businessName ? ` for ${profile.businessName}` : ''}`,
      html: `
        <p>Hi ${escapeHtml(firstName)},</p>
        <p>Here is your <strong>${TOOL_NAME}</strong> kit. The QR code is attached as a PNG (for printing) and an SVG (sharp at any size).</p>
        <p><strong>Your click-to-chat link:</strong> <a href="${escapeHtml(link)}">${escapeHtml(link)}</a><br/>Open it once on a different phone to check that a chat with your business opens.</p>
        <h3>HTML button for your website</h3>${pre(snippets.html)}
        <h3>Instagram bio line</h3>${pre(snippets.instagram)}
        <h3>Email signature line</h3>${pre(snippets.email)}
        <h3>Use WhatsApp the right way</h3>
        <ul><li>Use the link and QR where customers choose to tap or scan.</li><li>Never send bulk cold messages: WhatsApp only allows messages to people who contacted you or agreed to hear from you.</li><li>Set a greeting and an away message in the WhatsApp Business app.</li></ul>
        <p>Source: <a href="${OFFICIAL.clickToChat}">How to use click to chat</a> · <a href="${OFFICIAL.policy}">WhatsApp Business Messaging Policy</a></p>
        ${fixHtml}
        <p style="margin-top:24px">Want a WhatsApp assistant that replies, follows up and books calls for you? Book a free call with our team: <a href="https://cal.com/veloxisglobal/free-marketing-audit-call">cal.com/veloxisglobal/free-marketing-audit-call</a>, or reply to this email.</p>
        <p>The Veloxis Global team<br/>WhatsApp: +91 91940 20727 · AI assistant &amp; bookings: +91 81155 12895 · hello@veloxisglobal.com</p>`,
      attachments: [
        { filename: `whatsapp-qr-${slug}.png`, content: png, contentType: 'image/png' },
        { filename: `whatsapp-qr-${slug}.svg`, content: Buffer.from(svg, 'utf8'), contentType: 'image/svg+xml' },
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
      subject: `New tool lead: ${d.name} (WhatsApp Link and QR${profile.businessName ? `: ${profile.businessName}` : ''})`,
      html: `<h2>New ${TOOL_NAME} kit request</h2>
        <p><strong>Name:</strong> ${escapeHtml(d.name)}<br/><strong>Email:</strong> ${escapeHtml(d.email)}<br/><strong>Phone:</strong> ${escapeHtml(d.phone || 'not given')}<br/><strong>Website:</strong> ${escapeHtml(website || 'not given')}</p>
        <pre>${escapeHtml(summary)}</pre><p>Saved in CRM: ${saved.ok ? 'yes' : 'NO (' + escapeHtml(saved.error) + ')'}</p>`,
    }).then(() => undefined),
  );

  const emailed = mailed.success && !('mock' in mailed);
  if (!emailed) {
    console.error('WhatsApp link kit email failed (CRM saved:', saved.ok, ')');
    return NextResponse.json({ ok: false, error: 'We couldn’t send the email just now. Please check the address or try again in a few minutes.' }, { status: 502, headers: NOINDEX_HEADERS });
  }
  return NextResponse.json({ ok: true }, { headers: NOINDEX_HEADERS });
}
