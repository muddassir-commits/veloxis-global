import { NextResponse, after } from 'next/server';
import * as z from 'zod';
import { insertRow, escapeHtml } from '../../../../../lib/db';
import { sendEmail } from '../../../../../lib/mail';
import { spamReason } from '../../../../../lib/spamGuard';
import { cleanBusinessType, cleanText, labelFor } from '../../../../../lib/tools/businessProfile';
import {
  buildFixKit, buildResult, DESC_LIMIT, MAX_AREAS, MAX_SERVICES, MAX_SPOKEN, TOOL_NAME, TOOL_SLUG,
  type DescInputs, type DescProfile,
} from '../../../../../lib/tools/gbp-description';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../../lib/tools/guard';

// "Email me my description kit": the browser sends the lists and settings the visitor typed. The descriptions,
// services, category ideas, checks and the Fix Kit are rebuilt here from our own templates, and every
// visitor-supplied text is escaped. The CRM row (tool_reports -> trigger -> crm_leads, source "tools") keeps only
// counts and the business type.
export const maxDuration = 30;

const schema = z.object({
  lang: z.enum(['en', 'hinglish', 'hi']),
  services: z.array(z.string().max(80)).max(MAX_SERVICES),
  areas: z.array(z.string().max(60)).max(MAX_AREAS),
  spoken: z.array(z.string().max(40)).max(MAX_SPOKEN),
  years: z.string().max(4).optional(),
  different: z.string().max(200).optional(),
  current: z.string().max(3000).optional(),
  noneYet: z.boolean().optional(),
  businessName: z.string().max(120).optional(),
  businessType: z.string().max(40).optional(),
  about: z.string().max(300).optional(),
  city: z.string().max(80).optional(),
  website: z.string().max(300).optional(),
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
  const profile: DescProfile = {
    businessName: cleanText(d.businessName, 100),
    businessType: cleanBusinessType(d.businessType),
    about: cleanText(d.about, 220),
    city: cleanText(d.city),
    website,
  };
  const inputs: DescInputs = {
    services: d.services,
    areas: d.areas,
    spoken: d.spoken,
    years: d.years ?? '',
    different: d.different ?? '',
    lang: d.lang,
    current: d.current ?? '',
    noneYet: !!d.noneYet,
  };
  const result = buildResult(profile, inputs);
  const date = new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });
  const fixes = buildFixKit(result, profile, inputs, date);
  const firstName = d.name.split(/\s+/)[0];
  const text = `Descriptions: ${result.variants.map((v) => `${v.id} ${v.chars}`).join(' | ')} | services ${result.services.length} | language ${d.lang} | pasted description ${inputs.current.trim() ? 'yes' : 'no'}\n`
    + fixes.map((f) => `${f.title}: ${f.status}`).join('\n')
    + `\nBusiness: ${profile.businessName || '-'} | ${labelFor(cleanBusinessType(profile.businessType)) || '-'} | ${profile.city || '-'}`;

  const variantHtml = result.variants
    .map((v) => `
      <h3 style="margin:22px 0 4px">${escapeHtml(v.label)} (${v.chars} / ${DESC_LIMIT} characters)</h3>
      <p style="margin:0 0 6px;background:#f1f5f9;padding:10px;border-radius:8px">${nl2br(v.text)}</p>`)
    .join('');
  const serviceHtml = result.services.length
    ? `<h2 style="margin-top:28px">Services list</h2><ul>${result.services.map((s) => `<li><strong>${escapeHtml(s.name)}</strong>: ${escapeHtml(s.description)}</li>`).join('')}</ul>`
    : '';
  const catHtml = `<h2 style="margin-top:28px">Category ideas</h2>
      <p>Search for these in the category box and pick the exact name Google lists. These are ideas to search, not a promise that a category with this exact name exists.</p>
      <p><strong>Primary idea:</strong> ${escapeHtml(result.categories.primary)}<br/><strong>Additional ideas:</strong> ${escapeHtml(result.categories.more.join(', ') || 'none')}</p>`;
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
      subject: 'Your Google Business Profile description kit',
      html: `
        <p>Hi ${escapeHtml(firstName)},</p>
        <p>Here is your <strong>${TOOL_NAME}</strong> kit: three description drafts, a services list and category ideas. Read each one, make sure it is true for your business, then paste it into Google (Edit profile > Business information > Description). Google&rsquo;s limit is ${DESC_LIMIT} characters.</p>
        ${result.warnings.length ? `<ul>${result.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}</ul>` : ''}
        ${variantHtml}
        ${serviceHtml}
        ${catHtml}
        ${fixes.length ? `<h2 style="margin-top:32px">Fix Kit</h2>${fixHtml}` : ''}
        <p style="margin-top:24px">Want your whole Google profile handled every month? Book a free call with our team: <a href="https://cal.com/veloxisglobal/free-marketing-audit-call">cal.com/veloxisglobal/free-marketing-audit-call</a>, or reply to this email.</p>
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
      score: null,
      summary: text.slice(0, 1900),
    }),
  ]);

  after(() =>
    sendEmail({
      to: process.env.NOTIFICATION_EMAIL || process.env.SMTP_USER || 'hello@veloxisglobal.com',
      subject: `New tool lead: ${d.name} (GBP Description Writer)`,
      html: `<h2>New ${TOOL_NAME} request</h2>
        <p><strong>Name:</strong> ${escapeHtml(d.name)}<br/><strong>Email:</strong> ${escapeHtml(d.email)}<br/><strong>Phone:</strong> ${escapeHtml(d.phone || 'not given')}<br/><strong>Website:</strong> ${escapeHtml(website || 'not given')}</p>
        <pre>${escapeHtml(text)}</pre><p>Saved in CRM: ${saved.ok ? 'yes' : 'NO (' + escapeHtml(saved.error) + ')'}</p>`,
    }).then(() => undefined),
  );

  const emailed = mailed.success && !('mock' in mailed);
  if (!emailed) {
    console.error('GBP description writer email failed (CRM saved:', saved.ok, ')');
    return NextResponse.json({ ok: false, error: 'We couldn’t send the email just now. Please check the address or try again in a few minutes.' }, { status: 502, headers: NOINDEX_HEADERS });
  }
  return NextResponse.json({ ok: true }, { headers: NOINDEX_HEADERS });
}
