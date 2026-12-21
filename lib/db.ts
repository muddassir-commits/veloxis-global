// Lead storage in Supabase (Postgres) via its REST API.
// The tables are insert-only for the publishable key (see RLS policies in Supabase),
// so this key can add leads but never read them back.

import { after } from 'next/server';
import { headers } from 'next/headers';
import { freeTools } from '@/data/tools';
import { hqLeadsEnabled, sendLeadToHq } from './hq';

type InsertResult = { ok: true } | { ok: false; duplicate: boolean; error: string };

export async function insertRow(table: string, row: Record<string, unknown>): Promise<InsertResult> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    console.warn(`Supabase not configured. Skipping insert into "${table}".`);
    return { ok: false, duplicate: false, error: 'Supabase not configured' };
  }

  try {
    const res = await fetch(`${url}/rest/v1/${table}`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(row),
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });

    if (res.ok) {
      if (table === 'tool_reports') await copyToolLeadToHq(row);
      return { ok: true };
    }

    const body = await res.json().catch(() => ({}));
    const duplicate = body?.code === '23505';
    if (!duplicate) console.error(`Supabase insert into "${table}" failed:`, res.status, body);
    return { ok: false, duplicate, error: body?.message || `HTTP ${res.status}` };
  } catch (error: any) {
    console.error(`Supabase insert into "${table}" threw:`, error);
    return { ok: false, duplicate: false, error: error?.message || 'Network error' };
  }
}

/** Free-tool report requests are leads too: copy them to HQ after the response, so the visitor never waits. */
async function copyToolLeadToHq(row: Record<string, unknown>) {
  if (!hqLeadsEnabled()) return;
  const text = (key: string) => (typeof row[key] === 'string' && row[key] ? (row[key] as string) : null);
  const phone = text('phone');
  const slug = text('tool');
  const toolName = freeTools.find((t) => t.slug === slug)?.name ?? null;
  const utm = await utmFromReferer();
  const details = [
    `Free tool report: ${text('tool') ?? 'unknown'}`,
    typeof row.score === 'number' ? `Score: ${row.score}/100` : null,
    text('url') && `Website: ${text('url')}`,
    text('business_type') && `Business: ${text('business_type')}`,
    text('city') && `City: ${text('city')}`,
    text('summary'),
  ];
  after(() =>
    sendLeadToHq({
      full_name: text('name') ?? 'Website visitor',
      email: text('email'),
      phone: phone && `+91${phone}`,
      message: details.filter(Boolean).join('\n').slice(0, 1900),
      page: `/tools/${slug ?? ''}`,
      website: text('url'),
      city: text('city'),
      tool: slug,
      tool_name: toolName,
      ...utm,
    }).then(() => undefined),
  );
}

/** UTM tags of the tool page the visitor came from (Referer header); empty when there is none. */
async function utmFromReferer() {
  try {
    const ref = (await headers()).get('referer');
    if (!ref) return {};
    const p = new URL(ref).searchParams;
    return { utm_source: p.get('utm_source'), utm_medium: p.get('utm_medium'), utm_campaign: p.get('utm_campaign') };
  } catch {
    return {};
  }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
