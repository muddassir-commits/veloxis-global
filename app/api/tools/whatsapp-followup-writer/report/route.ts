import { NextResponse, after } from 'next/server';
import * as z from 'zod';
import { insertRow, escapeHtml } from '../../../../../lib/db';
import { sendEmail } from '../../../../../lib/mail';
import { spamReason } from '../../../../../lib/spamGuard';
import { cleanText } from '../../../../../lib/tools/businessProfile';
import {
  allAsText, buildFixKit, buildMessages, buildQuickReplies, charCount, findIssues, TOOL_NAME, TOOL_SLUG, CONSENTS, WA_ACCOUNTS,
  type Consent, type FuInput, type GreetingSet, type WaAccount,
} from '../../../../../lib/tools/wa-followup';
import { cleanTypeId, NEXT_STEPS, OFFICIAL, SOURCES, TONES, typeById, type NextStep, type Source, type Tone } from '../../../../../lib/tools/wa-followup-data';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../../lib/tools/guard';

// "Email me the full report": the server rebuilds every message itself from the inputs (so nobody can make us email
// arbitrary text), rebuilds the quick replies and Fix Kit from our own templates, and saves the visitor as a CRM lead
// (tool_reports -> trigger -> crm_leads, source "tools"). Nothing is fetched from any link.
export const maxDuration = 30;

const schema = z.object({
  businessName: z.string().max(120).optional(),
  typeId: z.string().max(40).optional(),
  city: z.string().max(80).optional(),
  about: z.string().max(300).optional(),
  website: z.string().max(300).optional(),
  service: z.string().max(120).optional(),
  source: z.enum(SOURCES.map((s) => s.value) as [Source, ...Source[]]).optional(),
  tone: z.enum(TONES.map((t) => t.value) as [Tone, ...Tone[]]).optional(),
  staff: z.string().max(60).optional(),
  nextStep: z.enum(NEXT_STEPS.map((n) => n.value) as [NextStep, ...NextStep[]]).optional(),
  offer: z.string().max(160).optional(),
  waAccount: z.enum(['business-app', 'personal', 'api', 'not-sure']).optional(),
  greeting: z.enum(['yes', 'no', 'not-sure']).optional(),
  consent: z.enum(['contacted', 'agreed', 'cold-list']).optional(),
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
  if (!(await withinToolQuota(request, 'tool-report'))) {
    return NextResponse.json({ ok: false, error: 'You’ve reached today’s limit of emailed reports. Please try again tomorrow.' }, { status: 429, headers: NOINDEX_HEADERS });
  }

  const typeId = cleanTypeId(d.typeId) || 'other';
  const website = /^[\w.-]+\.[a-z]{2,}(\/[\w./-]*)?$/i.test(d.website?.replace(/^https?:\/\//, '') ?? '') ? d.website!.slice(0, 300) : '';
  const input: FuInput = {
    businessName: cleanText(d.businessName, 100),
    typeId,
    city: cleanText(d.city),
    about: cleanText(d.about, 220),
    website,
    service: cleanText(d.service, 100),
    source: d.source ?? 'website',
    tone: d.tone ?? 'friendly',
    staff: cleanText(d.staff, 50),
    nextStep: d.nextStep ?? 'book',
    offer: cleanText(d.offer, 140),
    waAccount: (d.waAccount ?? 'not-sure') as WaAccount,
    greeting: (d.greeting ?? 'not-sure') as GreetingSet,
    consent: (d.consent ?? 'contacted') as Consent,
  };
  const type = typeById(typeId);
  const date = new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });
  const msgs = buildMessages(input);
  const qrs = buildQuickReplies(input);
  const fixes = buildFixKit(findIssues(input), input, msgs, date);
  const firstName = d.name.split(/\s+/)[0];

  const msgHtml = msgs
    .map((m) => `<h3 style="margin:20px 0 2px">${escapeHtml(m.title)}</h3><p style="margin:0 0 6px;color:#475569;font-size:13px">${escapeHtml(m.when)} (${charCount(m.text)} characters)</p>${pre(m.text)}`)
    .join('');
  const qrHtml = qrs.map((q) => `<h3 style="margin:16px 0 2px">${escapeHtml(q.shortcut)}: ${escapeHtml(q.title)}</h3>${pre(q.text)}`).join('');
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

  const summary = `Follow-up writer: ${input.businessName || '-'} | ${type.label} | ${input.city || '-'}\nService: ${input.service || type.service} | Source: ${SOURCES.find((s) => s.value === input.source)?.label} | Tone: ${input.tone}\nAccount: ${WA_ACCOUNTS.find((w) => w.value === input.waAccount)?.label} | Permission: ${CONSENTS.find((c) => c.value === input.consent)?.label}\nIssues: ${fixes.map((f) => f.id).join(', ') || 'none'}`;
  const slug = (input.businessName || 'business').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'business';

  const [mailed, saved] = await Promise.all([
    sendEmail({
      to: d.email,
      replyTo: 'hello@veloxisglobal.com',
      subject: `Your WhatsApp follow-up messages${input.businessName ? ` for ${input.businessName}` : ''}`,
      html: `
        <p>Hi ${escapeHtml(firstName)},</p>
        <p>Here is your <strong>${TOOL_NAME}</strong> report: the day 0, 1, 3 and 7 follow-ups, four extra replies, a quick replies pack and the fixes for your setup. Change every [square bracket] before you send. All messages are also attached as a text file.</p>
        <h2 style="margin:20px 0 0">Follow-up messages</h2>${msgHtml}
        <h2 style="margin:28px 0 0">Quick replies for the WhatsApp Business app</h2>${qrHtml}
        <h3>Use WhatsApp the right way</h3>
        <ul><li>Message only people who contacted you or agreed to hear from you. No bulk cold messages.</li><li>Stop at once when someone says no or stop. Day 7 is the last message.</li><li>On the WhatsApp Business Platform (API), free-form replies work only inside the 24-hour customer service window; after that you need approved templates.</li></ul>
        <p>Sources: <a href="${OFFICIAL.policy}">WhatsApp Business Messaging Policy</a> · <a href="${OFFICIAL.serviceWindow}">Meta: Service messages</a> · <a href="${OFFICIAL.aboutBusiness}">About WhatsApp Business</a></p>
        ${fixHtml}
        <p style="margin-top:24px">Want a WhatsApp assistant that replies, follows up and books calls for you? Book a free call with our team: <a href="https://cal.com/veloxisglobal/free-marketing-audit-call">cal.com/veloxisglobal/free-marketing-audit-call</a>, or reply to this email.</p>
        <p>The Veloxis Global team<br/>WhatsApp: +91 91940 20727 · AI assistant &amp; bookings: +91 81155 12895 · hello@veloxisglobal.com</p>`,
      attachments: [{ filename: `whatsapp-followups-${slug}.txt`, content: Buffer.from(allAsText(msgs, qrs), 'utf8'), contentType: 'text/plain; charset=utf-8' }],
    }),
    insertRow('tool_reports', {
      tool: TOOL_SLUG,
      name: d.name,
      email: d.email.toLowerCase(),
      phone: d.phone || null,
      url: website || null,
      business_type: type.label,
      city: input.city || null,
      score: null,
      summary: summary.slice(0, 1900),
    }),
  ]);

  after(() =>
    sendEmail({
      to: process.env.NOTIFICATION_EMAIL || process.env.SMTP_USER || 'hello@veloxisglobal.com',
      subject: `New tool lead: ${d.name} (WhatsApp Follow-up Writer${input.businessName ? `: ${input.businessName}` : ''})`,
      html: `<h2>New ${TOOL_NAME} report request</h2>
        <p><strong>Name:</strong> ${escapeHtml(d.name)}<br/><strong>Email:</strong> ${escapeHtml(d.email)}<br/><strong>Phone:</strong> ${escapeHtml(d.phone || 'not given')}<br/><strong>Website:</strong> ${escapeHtml(website || 'not given')}</p>
        <pre>${escapeHtml(summary)}</pre><p>Saved in CRM: ${saved.ok ? 'yes' : 'NO (' + escapeHtml(saved.error) + ')'}</p>`,
    }).then(() => undefined),
  );

  const emailed = mailed.success && !('mock' in mailed);
  if (!emailed) {
    console.error('WhatsApp follow-up report email failed (CRM saved:', saved.ok, ')');
    return NextResponse.json({ ok: false, error: 'We couldn’t send the email just now. Please check the address or try again in a few minutes.' }, { status: 502, headers: NOINDEX_HEADERS });
  }
  return NextResponse.json({ ok: true }, { headers: NOINDEX_HEADERS });
}
