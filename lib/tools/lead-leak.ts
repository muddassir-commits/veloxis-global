// Tool 1: Lead Leak Checker. Reads one public page, the contact page it links to (if any) and the
// public Google Tag Manager container(s) it loads, then checks the 16 things that most often make
// leads leak or look fake: tracking tags, lead events, Conversions API hints, forms, spam protection,
// phone validation, thank-you step, WhatsApp, click-to-call, click tracking, consent, HTTPS, viewport.
// Rule-based (regex on raw HTML), so the same page gives the same result. Server-only.
import { safeFetch, tryFetch, normaliseUrl, ToolError, type Fetched } from './safeFetch';
import { renderFix } from '../fix-kit/render';
import type { FixContext, FixItem, FixStatus, PlatformKey } from '../fix-kit/types';
import { buildBusinessProfile, profileLines, type BusinessProfile, type VisitorProfile } from './businessProfile';

export { BUSINESS_TYPES } from './businessProfile';

export const TOOL_SLUG = 'lead-leak-checker';
export const TOOL_NAME = 'Lead Leak Checker';


export interface LeakCheck {
  id: string;
  label: string;
  status: FixStatus;
  detail: string;
  weight: number;
  fix?: FixItem;
}

export interface LeakResult {
  tool: typeof TOOL_SLUG;
  url: string;
  finalUrl: string;
  host: string;
  platform: PlatformKey;
  platformLabel: string;
  /** What business this is: read from the site, corrected by the visitor. Shared by all tools. */
  profile: BusinessProfile;
  score: number;
  counts: { pass: number; warn: number; fail: number };
  pagesChecked: string[];
  checkedAt: string;
  checks: LeakCheck[];
}

const PLATFORM_LABEL: Record<PlatformKey, string> = {
  shopify: 'Shopify',
  woocommerce: 'WordPress + WooCommerce',
  wordpress: 'WordPress',
  wix: 'Wix',
  squarespace: 'Squarespace',
  webflow: 'Webflow',
  custom: 'Custom-built or unknown platform',
};

function detectPlatform(html: string, page: Fetched): PlatformKey {
  if (/cdn\.shopify\.com|Shopify\.theme|\.myshopify\.com/i.test(html)) return 'shopify';
  if (/wp-content\/|wp-includes\/|<meta[^>]+generator[^>]+WordPress/i.test(html)) return /wp-content\/plugins\/woocommerce|woocommerce-no-js|class=["'][^"']*woocommerce|wc-blocks?[-_]/i.test(html) ? 'woocommerce' : 'wordpress';
  if (page.headers['x-wix-request-id'] || /static\.wixstatic\.com|static\.parastorage\.com/i.test(html)) return 'wix';
  if (/static1\.squarespace\.com|Squarespace\.Constants/i.test(html)) return 'squarespace';
  if (/data-wf-site=|assets\.website-files\.com|webflow\.js/i.test(html)) return 'webflow';
  return 'custom';
}

const uniq = (a: string[]) => [...new Set(a)];
const all = (re: RegExp, s: string, g = 1) => uniq([...s.matchAll(re)].map((m) => m[g]).filter(Boolean));
const list = (a: string[], none = 'none found') => (a.length ? a.slice(0, 4).join(', ') : none);

// Quote forms seen in HTML and inside the GTM container JS (escaped).
const Q = `(?:\\\\x27|\\\\x22|\\\\"|'|")`;

function findGa4(s: string) {
  return all(/\b(G-[A-Z0-9]{8,12})\b/g, s).filter((id) => /\d/.test(id) && /[A-Z]/.test(id.slice(2)));
}
function findPixels(s: string) {
  return uniq([
    ...all(new RegExp(`fbq\\(\\s*${Q}init${Q}\\s*,\\s*${Q}(\\d{12,17})${Q}`, 'g'), s),
    ...all(/facebook\.com\/tr\/?\?id=(\d{12,17})/g, s),
    ...all(/pixel_?id\\{0,3}["']?\s*[:=]\s*\\{0,3}["']?(\d{12,17})/gi, s),
    ...all(/vtp_pixelId\\?"\s*:\s*\\?"(\d{12,17})/g, s),
  ]);
}
function findEvents(s: string) {
  const fb = all(new RegExp(`fbq\\(\\s*${Q}(?:track|trackCustom|trackSingle)${Q}\\s*,\\s*(?:${Q}\\d+${Q}\\s*,\\s*)?${Q}(\\w+)${Q}`, 'g'), s);
  const gtag = all(new RegExp(`gtag\\(\\s*${Q}event${Q}\\s*,\\s*${Q}(\\w+)${Q}`, 'g'), s);
  const gtm = all(/vtp_eventName\\?"\s*:\s*\\?"([\w ]{2,40})\\?"/g, s);
  const awct = /"function"\s*:\s*"__awct"|"__awct"/.test(s) ? ['Google Ads conversion (GTM)'] : [];
  return uniq([...fb, ...gtag, ...gtm, ...awct]);
}
const LEAD_EVENT = /^(lead|generate_lead|contact|submit_lead_form|purchase|completeregistration|schedule|submitapplication|form_submit|conversion|close_convert_lead|qualify_lead|whatsapp_click|phone_click|Google Ads conversion \(GTM\))$/i;

interface FormInfo {
  html: string;
  after: string;
  page: string;
}
function leadForms(html: string, pageLabel: string): FormInfo[] {
  const out: FormInfo[] = [];
  for (const m of html.matchAll(/<form\b[\s\S]*?<\/form>/gi)) {
    const f = m[0];
    const open = f.slice(0, 600);
    if (/role=["']search|action=["'][^"']*(\/search|\/cart|\/localization|\/account\/login|\/account\/recover|wp-login|\?s=)/i.test(open)) continue;
    if (/<input[^>]+type=["']?search/i.test(f) && !/type=["']?(tel|email)|<textarea/i.test(f)) continue;
    if (/name=["'](q|s)["']/i.test(f) && !/type=["']?(tel|email)|<textarea/i.test(f)) continue;
    const fields = (f.match(/<(input|textarea|select)\b/gi) || []).length - (f.match(/type=["']?(hidden|submit|button)/gi) || []).length;
    if (fields < 1) continue;
    out.push({ html: f, after: html.slice((m.index ?? 0) + f.length, (m.index ?? 0) + f.length + 2500), page: pageLabel });
  }
  return out;
}
const EMBED_FORM = /hsforms\.(net|com)|js\.hsforms|typeform\.com\/to|embed\.typeform|jotform\.com|docs\.google\.com\/forms|forms\.zohopublic|tally\.so\/embed|forms\.office\.com|formstack|cognitoforms|paperform/i;

export interface LeakInput extends VisitorProfile {
  url: string;
}

/** Fetches the page; if the visitor typed no http(s):// and https fails, tries plain http once. */
async function fetchPage(input: string, start: URL): Promise<Fetched> {
  try {
    return await safeFetch(start);
  } catch (e) {
    const typedScheme = /^s*https?:///i.test(input);
    if (typedScheme || !(e instanceof ToolError) || /not a public|IP address|ports|username/i.test(e.message)) throw e;
    const http = new URL(start.toString());
    http.protocol = 'http:';
    return safeFetch(http);
  }
}

export async function runLeadLeakCheck(input: LeakInput): Promise<LeakResult> {
  const start = normaliseUrl(input.url);
  const page = await fetchPage(input.url, start);
  if (page.status >= 400) throw new ToolError(`That page returned an error (HTTP ${page.status}). Check the address, or try your homepage.`);
  const ctype = String(page.headers['content-type'] || '');
  if (!/html/i.test(ctype) && !/<html/i.test(page.body.slice(0, 3000))) throw new ToolError('That address doesn’t return a web page.');
  const html = page.body;
  const finalUrl = new URL(page.url);
  const host = finalUrl.hostname.replace(/^www\./, '');

  // Contact page: the first same-site link that looks like one, unless we are already on it.
  let contactUrl: URL | null = null;
  if (!/contact|enquir|inquir|get-in-touch|appointment|book/i.test(finalUrl.pathname)) {
    for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>/gi)) {
      const href = m[1];
      if (!/contact|enquir|inquir|get-in-touch|book-?(an?-)?appointment|request-?a?-?quote/i.test(href)) continue;
      try {
        const u = new URL(href, finalUrl);
        if (u.hostname.replace(/^www\./, '') === host && /^https?:$/.test(u.protocol) && u.pathname !== finalUrl.pathname) {
          contactUrl = u;
          break;
        }
      } catch {
        /* ignore bad links */
      }
    }
  }

  const gtmIdsPage = all(/\b(GTM-[A-Z0-9]{4,9})\b/g, html).slice(0, 2);
  const [contact, ...containers] = await Promise.all([
    contactUrl ? tryFetch(contactUrl, { timeoutMs: 8000 }) : Promise.resolve(null),
    ...gtmIdsPage.map((id) => tryFetch(`https://www.googletagmanager.com/gtm.js?id=${id}`, { timeoutMs: 8000, accept: '*/*' })),
  ]);
  const contactHtml = contact?.body ?? '';
  const gtmJs = containers.map((c) => c?.body ?? '').join('\n');
  const tagText = `${html}\n${contactHtml}\n${gtmJs}`;
  const pageText = `${html}\n${contactHtml}`;
  const platform = detectPlatform(html, page);

  const pagesChecked = [page.url, ...(contact ? [contact.url] : []), ...gtmIdsPage.filter((_, i) => containers[i]).map((id) => `Tag Manager container ${id}`)];
  const contactPath = contact ? new URL(contact.url).pathname : '';

  // ---------- facts ----------
  const ga4 = findGa4(tagText);
  const gtm = uniq([...gtmIdsPage, ...all(/\b(GTM-[A-Z0-9]{4,9})\b/g, contactHtml)]);
  const ads = all(/\b(AW-\d{9,11})\b/g, tagText);
  const pixels = findPixels(tagText);
  const pixelScript = /connect\.facebook\.net\/[\w_]+\/fbevents\.js/i.test(tagText);
  const shopifyFbApp = platform === 'shopify' && /webPixelsConfigList[\s\S]{0,20000}?(facebook|meta)/i.test(html);
  const shopifyGoogleApp = platform === 'shopify' && /webPixelsConfigList[\s\S]{0,20000}?google/i.test(html);
  const hasPixel = pixels.length > 0 || pixelScript || shopifyFbApp;
  const events = findEvents(tagText);
  const leadEvents = events.filter((e) => LEAD_EVENT.test(e) || /lead|purchase|contact|submit/i.test(e));
  const forms = [...leadForms(html, 'this page'), ...leadForms(contactHtml, contactPath || 'contact page')];
  const embed = EMBED_FORM.test(pageText);
  const hasForm = forms.length > 0 || embed;
  const formHtml = forms.map((f) => f.html).join('\n');
  const formArea = forms.map((f) => `${f.html}${f.after}`).join('\n');
  const waLinks = all(/((?:https?:)?\/\/(?:wa\.me\/\d*|api\.whatsapp\.com\/send[^"'\s]*|web\.whatsapp\.com\/send[^"'\s]*)|whatsapp:\/\/send[^"'\s]*)/gi, pageText);
  const telLinks = all(/href=["']tel:([^"']+)["']/gi, pageText);
  const analytics = ga4.length > 0 || gtm.length > 0 || hasPixel || ads.length > 0 || shopifyGoogleApp;
  const profile = buildBusinessProfile(html, host, input, { isStorePlatform: platform === 'shopify' || platform === 'woocommerce' });
  const isStore = profile.type === 'ecommerce' || platform === 'shopify' || platform === 'woocommerce';
  const where = contactPath ? ` (checked this page and ${contactPath})` : '';

  const checks: Omit<LeakCheck, 'fix'>[] = [];
  const add = (id: string, label: string, weight: number, status: FixStatus, detail: string) => checks.push({ id, label, weight, status, detail });

  // 1. HTTPS
  add('https', 'HTTPS (secure connection)', 6, finalUrl.protocol === 'https:' ? 'pass' : 'fail',
    finalUrl.protocol === 'https:' ? `The page loads over HTTPS (${finalUrl.origin}).` : `The page loads over plain http:// (${finalUrl.origin}).`);

  // 2. Viewport
  const vp = html.match(/<meta[^>]+name=["']viewport["'][^>]*>/i)?.[0] ?? '';
  add('viewport', 'Mobile viewport tag', 5, /width\s*=\s*device-width/i.test(vp) ? 'pass' : vp ? 'warn' : 'fail',
    vp ? (/width\s*=\s*device-width/i.test(vp) ? 'Viewport tag found with width=device-width.' : `Viewport tag found but without width=device-width: ${vp.slice(0, 120)}`) : 'No <meta name="viewport"> tag found.');

  // 3. GA4
  const ga4Ok = ga4.length > 0 || shopifyGoogleApp;
  add('ga4', 'Google Analytics 4', 10, ga4Ok ? 'pass' : 'fail',
    ga4.length ? `GA4 measurement ID found: ${list(ga4)}${containers.some(Boolean) && !findGa4(html).length ? ' (inside Tag Manager)' : ''}.` : shopifyGoogleApp ? 'Shopify’s Google app pixel found (GA4 is set up through the app).' : 'No GA4 measurement ID (G-…) found on the page or in Tag Manager.');

  // 4. GTM
  add('gtm', 'Google Tag Manager', 5, gtm.length ? 'pass' : platform === 'shopify' ? 'info' : 'warn',
    gtm.length ? `Tag Manager container found: ${list(gtm)}${containers.some(Boolean) ? ' (we also read the published container)' : ''}.` : platform === 'shopify' ? 'No GTM container. Optional on Shopify, where the Google and Meta apps handle tracking.' : 'No Tag Manager container (GTM-…) found.');

  // 5. Meta Pixel
  add('meta-pixel', 'Meta (Facebook/Instagram) Pixel', 10, hasPixel ? 'pass' : 'fail',
    pixels.length ? `Meta Pixel ID found: ${list(pixels)}.` : shopifyFbApp ? 'Shopify’s Facebook & Instagram app pixel found.' : pixelScript ? 'The Meta Pixel script loads, but we could not read the Pixel ID.' : 'No Meta Pixel found on the page or in Tag Manager.');

  // 6. Meta CAPI hints
  const capiHints: string[] = [];
  if (shopifyFbApp) capiHints.push('Shopify Facebook & Instagram app (sends server events when data sharing is set to Maximum)');
  // Google's tag library always contains these key names, so require a URL value right after them.
  if (/(server_container_url|transport_url)\\?["']?\s*(?:[:,=]|,\s*\\?"parameterValue\\?",)\s*\\?["']https?:/i.test(tagText)) capiHints.push('server-side Tag Manager (a server container URL is set)');
  if (/stape\.(io|net|dev)|\/stape-/i.test(tagText)) capiHints.push('Stape server-side tagging');
  if (/capig|conversions-api-gateway/i.test(tagText)) capiHints.push('Meta Conversions API Gateway');
  if (/pixelyoursite|pys-|facebook-for-woocommerce|official-facebook-pixel|conversios/i.test(html)) capiHints.push('WordPress plugin that supports the Conversions API');
  if (/fbq\([^)]{0,300}eventID/i.test(tagText)) capiHints.push('Pixel events carry an eventID (used to deduplicate with server events)');
  add('meta-capi', 'Meta Conversions API (server-side) hints', 6, !hasPixel ? 'fail' : capiHints.length ? 'pass' : 'warn',
    !hasPixel ? 'No Meta Pixel, so no Conversions API setup either.' : capiHints.length ? `Signs found: ${capiHints.slice(0, 3).join('; ')}. Confirm in Events Manager that events show "Browser • Server".` : `Pixel found (${list(pixels, 'ID not readable')}) but no sign of a server-side Conversions API setup. This can’t be fully seen from outside: check Events Manager.`);

  // 7. Lead / Contact / Purchase events
  const storeAuto = isStore && (shopifyFbApp || shopifyGoogleApp);
  add('lead-events', 'Lead, Contact or Purchase events', 10,
    !analytics ? 'fail' : leadEvents.length || storeAuto ? 'pass' : 'warn',
    !analytics ? 'No analytics or ad tags, so no conversion events.' : leadEvents.length ? `Conversion events found: ${list(leadEvents)}.` : storeAuto ? 'Shopify’s Google / Meta apps send standard store events (AddToCart, Purchase) automatically.' : `Tags are installed but no Lead, Contact, Purchase or generate_lead event was found${events.length ? ` (other events seen: ${list(events)})` : ''}. Events added only in GA4’s admin or fired by a form plugin may not be visible here.`);

  // 8. Google Ads
  add('google-ads', 'Google Ads conversion tag', 4, ads.length || /__awct/.test(gtmJs) ? 'pass' : 'warn',
    ads.length ? `Google Ads tag found: ${list(ads)}.` : /__awct/.test(gtmJs) ? 'Google Ads conversion tag found inside Tag Manager.' : 'No Google Ads tag (AW-…) found. Ignore this if you don’t run Google Ads.');

  // 9. Forms
  add('forms', 'Enquiry form', 8,
    hasForm ? 'pass' : isStore ? 'warn' : waLinks.length || telLinks.length ? 'warn' : 'fail',
    hasForm ? `${forms.length ? `${forms.length} form${forms.length > 1 ? 's' : ''} found` : 'An embedded form (HubSpot, Typeform, Google Forms or similar) found'}${where}.` : `No enquiry form found${where}.${isStore ? ' Stores sell through the cart, but a short contact form helps buyers with questions.' : ''}`);

  // 10-12 depend on a readable form.
  const readable = forms.length > 0;
  if (!readable) {
    const why = embed ? 'The form is embedded from another service, so its fields can’t be read here.' : 'No form to check.';
    add('form-spam', 'Form spam protection (captcha / honeypot)', 8, 'info', why);
    add('phone-field', 'Phone field with validation', 6, 'info', why);
    add('thank-you', 'Thank-you page or success message', 5, 'info', why);
  } else {
    const captcha = /g-recaptcha|recaptcha\/(api|enterprise)\.js|grecaptcha|h-captcha|hcaptcha\.com|cf-turnstile|challenges\.cloudflare\.com\/turnstile|frc-captcha|friendlycaptcha/i.test(pageText);
    const honeypot = /honeypot|_gotcha|ak_hp|ak_js|name=["'](_honey|_hp|hp|website_url|url_hp|company_website)["']|gform_validation_container|wpforms-field-hp|ff_honeypot|wpcf7-honeypot|akismet/i.test(`${formHtml}${pageText.includes('akismet') ? ' akismet' : ''}`);
    const shopifyContact = platform === 'shopify' && /name=["']form_type["'][^>]*value=["']contact/i.test(formHtml);
    add('form-spam', 'Form spam protection (captcha / honeypot)', 8, captcha || honeypot || shopifyContact ? 'pass' : 'fail',
      captcha ? 'A captcha (reCAPTCHA, hCaptcha or Turnstile) was found.' : honeypot ? 'A honeypot / anti-spam field was found.' : shopifyContact ? 'Shopify contact form: Shopify’s reCAPTCHA spam protection is on by default (confirm in Online Store > Preferences).' : `No captcha or honeypot found on the form${where}.`);

    const phoneTags = formHtml.match(/<input\b[^>]*>/gi)?.filter((t) => /type=["']?tel\b|name=["'][^"']*(phone|mobile|whatsapp|contact_?no|tel)\b|id=["'][^"']*(phone|mobile)|placeholder=["'][^"']*(phone|mobile|whatsapp)/i.test(t)) ?? [];
    const validated = phoneTags.some((t) => /pattern=|minlength=|maxlength=["']?1[0-5]\b|data-mask|intl-tel|wpforms-smart-phone|wpcf7-validates-as-tel|data-rule|inputmode=["']?numeric/i.test(t)) || /intlTelInput|iti__/i.test(pageText);
    add('phone-field', 'Phone field with validation', 6, !phoneTags.length ? 'fail' : validated ? 'pass' : 'warn',
      !phoneTags.length ? `No phone / mobile field found in the form${where}.` : validated ? `Phone field found with a format or length rule: ${phoneTags[0].slice(0, 140)}` : `Phone field found but with no pattern or length rule: ${phoneTags[0].slice(0, 140)}`);

    const thankLink = /(href|action|data-redirect|redirect_to|redirect_url)[^>]{0,40}["'][^"']*(thank|thanks|thank-you|success|shukriya)[^"']*["']/i.test(`${formArea}${pageText}`);
    const successState = /wpcf7-response-output|wpforms-confirmation|ff-message-success|elementor-message|gform_confirmation|hs-form|form-success|success-message|data-success|w-form-done|thank you for (contacting|your)/i.test(formArea)
      || (platform === 'shopify' && /form_type["'][^>]*contact/i.test(formHtml));
    add('thank-you', 'Thank-you page or success message', 5, thankLink ? 'pass' : successState ? 'pass' : 'warn',
      thankLink ? 'A thank-you / success page link was found.' : successState ? 'The form shows a success message after submit (no separate thank-you page).' : `No thank-you page link or success message found${where}. A message added by JavaScript after submit may not be visible here.`);
  }

  // 13. WhatsApp
  add('whatsapp', 'WhatsApp click-to-chat link', 6, waLinks.length ? 'pass' : 'fail',
    waLinks.length ? `WhatsApp link found: ${waLinks[0].slice(0, 80)}.` : 'No wa.me or api.whatsapp.com link found.');

  // 14. Click-to-call
  add('click-to-call', 'Click-to-call (tel:) link', 3, telLinks.length ? 'pass' : 'warn',
    telLinks.length ? `Phone link found: ${telLinks[0].slice(0, 40)}.` : 'No tel: link found.');

  // 15. Click tracking
  const inlineClick = /on(click|submit)=["'][^"']*(gtag|fbq|dataLayer|_paq|ga\()/i.test(pageText)
    || /addEventListener\(\s*['"]click['"][\s\S]{0,400}?(gtag|fbq|dataLayer\.push)/i.test(pageText)
    || /data-(gtm|ga|track|analytics)[\w-]*=/i.test(pageText);
  const gtmClick = /"function"\s*:\s*"__(lcl|cl)"|gtm\.linkClick|gtm\.click/.test(gtmJs);
  const clickEvents = events.filter((e) => /click|whatsapp|call|phone|contact/i.test(e));
  add('click-tracking', 'WhatsApp / call / button click tracking', 5,
    !analytics ? 'fail' : inlineClick || gtmClick || clickEvents.length ? 'pass' : 'warn',
    !analytics ? 'No analytics tag, so no clicks are tracked.' : gtmClick ? 'Tag Manager has click triggers set up.' : clickEvents.length ? `Click-type events found: ${list(clickEvents)}.` : inlineClick ? 'Click tracking code found on buttons or links.' : 'No click tracking found on WhatsApp, phone or CTA buttons, and no click trigger in Tag Manager.');

  // 16. Consent
  const consent = /cookieyes|cookiebot|onetrust|optanon|complianz|cookie-law-info|cookie-notice|termly|iubenda|osano|usercentrics|cookiefirst|didomi|klaro|cookieconsent|cookie-consent|cc-window|consentmanager|moove_gdpr|borlabs|real-cookie-banner|privacy-banner|shopify-pc__banner/i.test(pageText)
    || new RegExp(`gtag\\(\\s*${Q}consent${Q}`, 'i').test(tagText);
  add('consent', 'Cookie / consent banner', 3, consent ? 'pass' : 'warn',
    consent ? 'A consent banner or Google consent mode code was found.' : `No cookie consent banner or Google consent mode code found.${platform === 'shopify' ? ' Shopify’s own cookie banner loads by script and may not show here: check Settings > Customer privacy.' : ''}`);

  // ---------- score ----------
  const scored = checks.filter((c) => c.status !== 'info');
  const total = scored.reduce((s, c) => s + c.weight, 0);
  const got = scored.reduce((s, c) => s + (c.status === 'pass' ? c.weight : c.status === 'warn' ? c.weight / 2 : 0), 0);
  const score = total ? Math.round((got / total) * 100) : 0;

  // ---------- Fix Kit ----------
  const checkedAt = new Date().toISOString();
  const ctx: FixContext = {
    toolName: TOOL_NAME,
    vars: {
      url: page.url,
      host,
      platform: PLATFORM_LABEL[platform],
      businessType: profile.typeLabel || 'not clear from the website (ask me)',
      businessName: profile.name,
      about: profile.about || 'not clear from the website',
      city: profile.city ? `${profile.city}, India` : 'India (city not given, ask me)',
      date: new Date(checkedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }),
      ga4Ids: list(ga4),
      gtmIds: list(gtm),
      pixelIds: list(pixels, hasPixel ? 'Pixel loads, ID not readable' : 'none found'),
      adsIds: list(ads),
      leadEvents: list(leadEvents.length ? leadEvents : events),
      contactPage: contactPath ? ` (we checked this page and ${contactPath})` : '',
      formCount: String(forms.length),
    },
    profile: profileLines(profile),
    facts: checks.map((c) => `${c.label}: ${c.status === 'info' ? 'not checked' : c.status.toUpperCase()} - ${c.detail}`),
  };

  const withFixes: LeakCheck[] = checks.map((c) => {
    const fix = renderFix(TOOL_SLUG, c.id, c.status, c.detail, ctx, platform);
    return fix ? { ...c, fix } : c;
  });

  return {
    tool: TOOL_SLUG,
    url: start.toString(),
    finalUrl: page.url,
    host,
    platform,
    platformLabel: PLATFORM_LABEL[platform],
    profile,
    score,
    counts: {
      pass: checks.filter((c) => c.status === 'pass').length,
      warn: checks.filter((c) => c.status === 'warn').length,
      fail: checks.filter((c) => c.status === 'fail').length,
    },
    pagesChecked,
    checkedAt,
    checks: withFixes,
  };
}
