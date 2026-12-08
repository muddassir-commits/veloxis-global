// Abuse guards shared by every free tool API (/api/tools/*). Server-only.
// 1. Burst limit in memory: max 6 requests a minute per visitor per server instance.
// 2. Daily quota in Supabase (public.consume_tool_quota): 30 scans and 3 emailed reports per visitor per day
//    (reset at midnight IST). Only a salted SHA-256 hash of the IP is sent. Fails open if Supabase is down.
// 3. Cloudflare Turnstile captcha, checked only when TURNSTILE_SECRET_KEY is set in Vercel
//    (with NEXT_PUBLIC_TURNSTILE_SITE_KEY for the widget). Without the keys the tools still work,
//    protected by 1 and 2 plus the honeypot on the report form.
import { createHash } from 'node:crypto';

export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  return (forwarded?.split(',')[0] || request.headers.get('x-real-ip') || 'unknown').trim();
}

const burst = new Map<string, number[]>();
export function withinBurst(request: Request, perMinute = 6): boolean {
  const ip = clientIp(request);
  const now = Date.now();
  const recent = (burst.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= perMinute) return false;
  recent.push(now);
  burst.set(ip, recent);
  if (burst.size > 5000) burst.clear();
  return true;
}

export async function withinToolQuota(request: Request, kind: 'tool-scan' | 'tool-report'): Promise<boolean> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return true;
  const salt = process.env.RATE_LIMIT_SALT || process.env.SMTP_PASS || '';
  const ipHash = createHash('sha256').update(`${salt}:${clientIp(request)}`).digest('hex');
  try {
    const res = await fetch(`${url}/rest/v1/rpc/consume_tool_quota`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_ip_hash: ipHash, p_kind: kind }),
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    });
    if (!res.ok) {
      console.error('Tool quota check failed:', res.status);
      return true;
    }
    return (await res.json()) === true;
  } catch (error) {
    console.error('Tool quota check threw:', error);
    return true;
  }
}

/** true when the captcha passed, or when Turnstile is not configured yet. */
export async function verifyCaptcha(token: unknown, request: Request): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  try {
    const body = new URLSearchParams({ secret, response: token, remoteip: clientIp(request) });
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (error) {
    console.error('Turnstile check threw:', error);
    return true; // Cloudflare unreachable: do not block real visitors; quotas still apply.
  }
}

export const NOINDEX_HEADERS = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
