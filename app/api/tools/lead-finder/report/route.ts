import { NextResponse, after } from 'next/server';
import * as z from 'zod';
import { insertRow, escapeHtml } from '../../../../../lib/db';
import { sendEmail } from '../../../../../lib/mail';
import { spamReason } from '../../../../../lib/spamGuard';
import { runLeadFinder, toCsv, TOOL_NAME, TOOL_SLUG, ATTRIBUTION } from '../../../../../lib/tools/lead-finder';
import { ToolError } from '../../../../../lib/tools/safeFetch';
import { NOINDEX_HEADERS, verifyCaptcha, withinBurst, withinToolQuota } from '../../../../../lib/tools/guard';

// "Email me the full list (CSV)": re-runs the search on the server (cached, so cheap), emails every row as a
// CSV with the OpenStreetMap credit, and saves the visitor as a CRM lead (tool_reports + a copy to HQ via lib/db.ts).
export const maxDuration = 60;

const schema = z.object({
  category: z.string().max(30),
  city: z.string().min(2).max(100),
  country: z.string().max(2).optional(),
  website: z.string().max(300).optional(),
  businessName: z.string().max(120).optional(),
  about: z.string().max(300).optional(),
  businessType: z.string().max(40).optional(),
  myCity: z.string().max(80).optional(),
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
    return NextResponse.json({ ok: false, error: 'You’ve reached today’s limit of emailed lists. Please try again tomorrow.' }, { status: 429, headers: NOINDEX_HEADERS });
  }

  let out;
  try {
    out = await runLeadFinder({
      category: d.category,
      city: d.city,
      country: d.country,
      website: d.website,
      visitor: { businessName: d.businessName, about: d.about, businessType: d.businessType, city: d.myCity },
    });
  } catch (e) {
    const msg = e instanceof ToolError ? e.message : 'We couldn’t run the search again just now. Please try again.';
    return NextResponse.json({ ok: false, error: msg }, { status: 422, headers: NOINDEX_HEADERS });
  }
  const { result, rows } = out;
  if (!rows.length) {
    return NextResponse.json({ ok: false, error: 'This search found no businesses, so there is nothing to send. Try a nearby city or another business type.' }, { status: 422, headers: NOINDEX_HEADERS });
  }

  const csv = Buffer.from(toCsv(rows), 'utf8');
  const firstName = d.name.split(/\s+/)[0];
  const search = `${result.categoryLabel} in ${result.place}`;
  const slug = `${result.category}-${result.place.split(',')[0]}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const c = result.counts;
  const summary = `Search: ${search} | ${result.total} found, ${c.phone} with phone, ${c.website} with website, ${c.email} with email`
    + (result.profile ? `\nTheir business: ${result.profile.name} | ${result.profile.typeLabel || '-'} | ${result.profile.about || '-'}` : '');

  const [mailed, saved] = await Promise.all([
    sendEmail({
      to: d.email,
      replyTo: 'hello@veloxisglobal.com',
      subject: `Your lead list: ${result.total} ${result.categoryLabel.toLowerCase()} in ${result.place.split(',')[0]}`,
      html: `
        <p>Hi ${escapeHtml(firstName)},</p>
        <p>Here is your full <strong>${TOOL_NAME}</strong> list for <strong>${escapeHtml(search)}</strong> (attached as a CSV file; it opens in Excel or Google Sheets).</p>
        <p><strong>${result.total} businesses</strong> · ${c.phone} with a phone number · ${c.website} with a website · ${c.email} with an email · ${c.noWebsite} with no website listed${result.capped ? ' · the list stops at 500: search a smaller area for the rest' : ''}</p>
        <p>Before you contact anyone: the data comes from OpenStreetMap, which volunteers keep up to date, so confirm each business on Google Maps first. Keep messages personal and one-to-one, give an easy way to say no, and use WhatsApp only with people who have replied or agreed to it.</p>
        <p>The Outreach Kit on the tool page has the research steps, first messages and a call script as ready AI prompts.</p>
        <p>Want our team to help you turn this list into customers, or to bring leads to your own business? Ask for a free audit: <a href="https://www.veloxisglobal.com/free-audit">veloxisglobal.com/free-audit</a> or reply to this email.</p>
        <p>The Veloxis Global team<br/>WhatsApp: +91 91940 20727 · AI assistant &amp; bookings: +91 81155 12895 · hello@veloxisglobal.com</p>
        <p style="color:#64748b;font-size:12px">${escapeHtml(ATTRIBUTION)}</p>`,
      attachments: [{ filename: `lead-list-${slug || 'search'}.csv`, content: csv, contentType: 'text/csv; charset=utf-8' }],
    }),
    insertRow('tool_reports', {
      tool: TOOL_SLUG,
      name: d.name,
      email: d.email.toLowerCase(),
      phone: d.phone || null,
      url: result.profile?.fromWebsite && d.website ? d.website.slice(0, 500) : null,
      business_type: result.profile?.typeLabel || null,
      city: (result.profile?.city || result.place.split(',')[0]).slice(0, 80) || null,
      score: null,
      summary: summary.slice(0, 1900),
    }),
  ]);

  after(() =>
    sendEmail({
      to: process.env.NOTIFICATION_EMAIL || process.env.SMTP_USER || 'hello@veloxisglobal.com',
      subject: `New tool lead: ${d.name} (Lead Finder: ${search})`,
      html: `<h2>New ${TOOL_NAME} list request</h2>
        <p><strong>Name:</strong> ${escapeHtml(d.name)}<br/><strong>Email:</strong> ${escapeHtml(d.email)}<br/><strong>Phone:</strong> ${escapeHtml(d.phone || 'not given')}<br/><strong>Website:</strong> ${escapeHtml(d.website || 'not given')}</p>
        <pre>${escapeHtml(summary)}</pre><p>Saved in CRM: ${saved.ok ? 'yes' : 'NO (' + escapeHtml(saved.error) + ')'}</p>`,
    }).then(() => undefined),
  );

  const emailed = mailed.success && !('mock' in mailed);
  if (!emailed) {
    console.error('Lead finder email failed (CRM saved:', saved.ok, ')');
    return NextResponse.json({ ok: false, error: 'We couldn’t send the email just now. Please check the address or try again in a few minutes.' }, { status: 502, headers: NOINDEX_HEADERS });
  }
  return NextResponse.json({ ok: true }, { headers: NOINDEX_HEADERS });
}
