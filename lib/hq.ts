/**
 * Sends a copy of a website lead to the company's own CRM (HQ). Server-side only.
 * Off until both env vars are set in Vercel:
 *   HQ_LEADS_URL  the lead source address shown in HQ (Settings → Lead sources)
 *   HQ_LEADS_KEY  the key shown once next to it
 * Never throws and never logs the lead: the website's own save and email still decide success.
 */
export type HqLead = {
  full_name: string;
  phone?: string | null;
  email?: string | null;
  message?: string | null;
  page?: string | null;
  website?: string | null;
  city?: string | null;
  /** Free tools: the address ("website-audit") and the name people see ("Website Audit"). */
  tool?: string | null;
  tool_name?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
};

export function hqLeadsEnabled() {
  return Boolean(process.env.HQ_LEADS_URL && process.env.HQ_LEADS_KEY);
}

export async function sendLeadToHq(lead: HqLead): Promise<boolean> {
  const url = process.env.HQ_LEADS_URL;
  const key = process.env.HQ_LEADS_KEY;
  if (!url || !key) return false;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify(lead),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.warn(`HQ lead copy not accepted (status ${res.status}).`);
    return res.ok;
  } catch {
    console.warn('HQ lead copy failed to send.');
    return false;
  }
}

/** Path and UTM tags of the page the form was sent from, read from the Referer header. */
export function pageInfo(request: Request) {
  try {
    const ref = new URL(request.headers.get('referer') || '');
    const p = ref.searchParams;
    return {
      page: ref.pathname,
      utm_source: p.get('utm_source'),
      utm_medium: p.get('utm_medium'),
      utm_campaign: p.get('utm_campaign'),
    };
  } catch {
    return {};
  }
}
