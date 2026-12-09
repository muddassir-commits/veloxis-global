// Fix Kit templates for Tool 4: Fake Lead Checker (/tools/fake-lead-checker).
// One template per problem id (see lib/tools/fake-lead.ts). Sources are official pages only (checked 9 Dec 2026).
// Variables: {url} {host} {platform}/{source} (where the leads come from) {businessType} {businessName} {city}
// {country} {serviceArea} {date} {found} {count} {total} {good} {check} {fake} {fakeShare}
// `default` steps cover every lead source; fakeLeadSourceSteps (below) replaces them with steps for the
// visitor's own source (Meta instant form, Google Ads lead form, website form).
import type { FixSource, FixTemplate } from '../types';
import type { LeadSource, ProblemId } from '../../tools/fake-lead';

const SRC = {
  metaFormTypes: { label: 'Meta Business Help: About Instant Form types (More volume / Higher intent)', url: 'https://www.facebook.com/business/help/252352181957512' },
  metaCustomQ: { label: 'Meta Business Help: Add custom questions to your Instant Form', url: 'https://www.facebook.com/business/help/774623835981457' },
  metaConditional: { label: 'Meta Business Help: Conditional answers in your Instant Form', url: 'https://www.facebook.com/business/help/154286325106161' },
  metaRespond: { label: 'Meta Business Help: Best practices to respond to leads', url: 'https://www.facebook.com/business/help/2246428158756947' },
  metaCrm: { label: 'Meta for Developers: Conversions API for CRM (conversion leads)', url: 'https://developers.facebook.com/documentation/ads-commerce/conversions-api/conversion-leads-integration' },
  gLeadForm: { label: 'Google Ads Help: About lead form assets', url: 'https://support.google.com/google-ads/answer/9423234' },
  gLeadCreate: { label: 'Google Ads Help: Create lead form assets (More volume / More qualified)', url: 'https://support.google.com/google-ads/answer/16726130' },
  gPhoneVerify: { label: 'Google Ads Help: About phone number verification (lead forms)', url: 'https://support.google.com/google-ads/answer/16804244' },
  gQuality: { label: 'Google Ads Help: Best practices for generating high-quality leads', url: 'https://support.google.com/google-ads/answer/13489421' },
  turnstile: { label: 'Cloudflare Docs: Turnstile (free captcha)', url: 'https://developers.cloudflare.com/turnstile/' },
  recaptcha: { label: 'Google for Developers: reCAPTCHA v3', url: 'https://developers.google.com/recaptcha/docs/v3' },
  mdnTel: { label: 'MDN Web Docs: <input type="tel">', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/tel' },
  mdnPattern: { label: 'MDN Web Docs: pattern attribute', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/pattern' },
  mdnEmail: { label: 'MDN Web Docs: <input type="email">', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/email' },
  e164: { label: 'ITU-T E.164: the international phone numbering plan', url: 'https://www.itu.int/rec/T-REC-E.164' },
  rfc2606: { label: 'IETF RFC 2606: Reserved example domain names', url: 'https://www.rfc-editor.org/rfc/rfc2606' },
  gmailDots: { label: 'Gmail Help: Dots don’t matter in Gmail addresses', url: 'https://support.google.com/mail/answer/7436150' },
} satisfies Record<string, FixSource>;

const CHECK_PROMPT_OUTPUT = 'A short message template (in my voice, for WhatsApp or SMS) to confirm a doubtful lead is real without sounding rude.';

export const fakeLeadTemplates: FixTemplate[] = [
  {
    id: 'phone-invalid',
    title: 'Leads with an invalid phone number',
    problem: '{count} leads have a phone number that cannot be real for {country}, so your team cannot call or WhatsApp them.',
    why: 'Every invalid number is a lead you paid for that nobody can reach. If these leads also count as conversions, your ads learn to find more people like them. A form that checks the number before it is sent stops this at the source.',
    sources: [SRC.metaFormTypes, SRC.gPhoneVerify, SRC.mdnTel, SRC.mdnPattern, SRC.e164],
    steps: {
      default: [
        'Download the "Check these" CSV from this tool and remove the leads marked "Phone …" from your calling list, so your team does not waste time on them.',
        'Meta lead ads: open Ads Manager > your lead campaign > ad > Instant Form. Forms cannot be edited after publishing, so duplicate the form, choose Form type "Higher intent" and keep the Phone number question (Meta pre-fills it from the profile).',
        'Google Ads lead form: open the lead form asset, set it to "More qualified" and tick "Require phone number verification" (Search campaigns only).',
        'Website form: make the phone field type="tel" and add a pattern that only accepts a valid number for {country} (for India: 10 digits starting 6-9). The AI prompt below writes the exact code for your form tool.',
        'Run your next export through this checker again and compare the count of invalid numbers.',
      ],
    },
    prompt: {
      role: 'a senior performance marketer who sets up lead forms on Meta, Google Ads and websites',
      task: 'My last lead list ({total} leads from {source}) had {count} leads with an invalid phone number. Show me how to stop invalid numbers at the form for my exact lead source, and how to handle the invalid leads I already have.',
      constraints: ['Use only settings that exist today in Meta Ads Manager and Google Ads; if a setting (like SMS verification) may not be available in my account or country, say so and give the next best option.', 'If my leads come from a website form, give the validation code for the form tool I use (ask me which one) and a server-side check, not only a browser check.'],
      output: ['A one-line rule for a valid number in {country}, written as a regular expression.'],
      verify: 'submit the form yourself with 12345 and with a correct number: the first must be blocked, the second accepted. Then re-run the next lead export through the Fake Lead Checker.',
    },
  },
  {
    id: 'phone-pattern',
    title: 'Fake-looking phone numbers (9999999999, 1234567890)',
    problem: '{count} leads used a made-up looking number: all the same digit, a straight sequence or a repeated block.',
    why: 'People type numbers like these when a form forces a phone number but they do not want a call, and bots fill them in by default. They pass a simple "10 digits" check, so the form needs a stricter rule or a verification step.',
    sources: [SRC.metaFormTypes, SRC.gPhoneVerify, SRC.mdnPattern],
    steps: {
      default: [
        'Treat these leads as not reachable: try one WhatsApp or SMS only if the number could still be real (a repeated block can be genuine), then drop them.',
        'Meta lead ads: duplicate your Instant Form and choose "Higher intent", which adds a review screen where people confirm their details before sending.',
        'Google Ads lead form: turn on "Require phone number verification" so only numbers that receive a one-time code are sent to you.',
        'Website form: add a check that rejects numbers with all the same digit or a straight run (the AI prompt below writes it), and add a captcha so bots cannot fill the form.',
        'Look at which ad or form most of these came from (the ad_name or form_name column in your export) and fix that form first.',
      ],
    },
    prompt: {
      role: 'a lead generation specialist who fixes lead quality for small businesses',
      task: 'My last lead list from {source} had {count} leads with fake-looking phone numbers ({found}). Explain why people and bots enter these, and give me the exact settings and form rules that stop them for my lead source.',
      constraints: ['Do not suggest blocking every repeated digit: some real numbers have repeats. Only block all-same-digit and straight sequences, and send the rest to a quick verification.'],
      output: [CHECK_PROMPT_OUTPUT],
      verify: 'submit 9999999999 and 1234567890 through your form; both must be blocked. Re-check your next export with the Fake Lead Checker.',
    },
  },
  {
    id: 'junk-name',
    title: 'Junk or placeholder names',
    problem: '{count} leads have a name like "test", "asdf", a single letter, numbers or random keys.',
    why: 'A junk name is a strong sign the person did not mean to become a lead (or a bot filled the form). Some are real people in a hurry, so a polite check message before calling saves your team time.',
    sources: [SRC.metaFormTypes, SRC.metaCustomQ, SRC.gLeadCreate, SRC.turnstile],
    steps: {
      default: [
        'Filter the "Check these" CSV by reasons starting with "Name:" and send one short confirmation message; drop anyone who does not reply.',
        'Remove your own test leads before judging ad results: when you test a form, use a name like "TEST - delete" so it is easy to filter.',
        'Meta lead ads: use "Higher intent" and add one custom question that only a real buyer can answer (for example, when they plan to buy). Keep the form short.',
        'Google Ads lead form: switch to "More qualified" and add a qualifying question.',
        'Website form: add Cloudflare Turnstile or reCAPTCHA and a hidden honeypot field; make "Name" require at least 2 letters.',
      ],
    },
    prompt: {
      role: 'a lead qualification expert for {businessType} businesses',
      task: 'My last {source} lead list had {count} leads with junk or placeholder names ({found}). Help me (1) write one qualifying question for my form that a real buyer of my business would answer easily but a random clicker would not, and (2) set up my form so junk names are less likely.',
      constraints: ['The qualifying question must fit my business and my customers in {city}. Give 3 options and say which to use first.', 'Do not make the form so long that real buyers give up: one extra question at most.'],
      output: [CHECK_PROMPT_OUTPUT],
      verify: 'compare the share of junk names in your next week of leads with this list ({count} of {total}).',
    },
  },
  {
    id: 'email-invalid',
    title: 'Invalid or placeholder email addresses',
    problem: '{count} leads have an email that is not a real address (broken format or a placeholder like test@example.com).',
    why: 'You cannot follow up by email, and sending to bad addresses hurts your email sender reputation. Domains like example.com are reserved for examples and never have a real inbox.',
    sources: [SRC.mdnEmail, SRC.rfc2606, SRC.metaFormTypes],
    steps: {
      default: [
        'Do not add these addresses to any email list. Contact these leads by phone or WhatsApp only, if the phone passed.',
        'Meta lead ads: keep the Email question pre-filled from the profile (do not change it to a custom short-answer question).',
        'Google Ads lead form: keep the built-in Email field rather than a custom text question.',
        'Website form: use type="email" for the field and validate it on the server too; block example and test domains.',
      ],
    },
    prompt: {
      role: 'a marketing operations specialist who sets up forms and email lists',
      task: 'My last {source} lead list had {count} leads with invalid or placeholder emails ({found}). Tell me how to validate emails at the form for my lead source, and how to keep them out of my email list and CRM.',
      constraints: ['Prefer free, built-in options first (form settings, HTML type="email", my form tool’s validation).'],
      verify: 'submit "test@example.com" and "abc@" through your form: both must be blocked.',
    },
  },
  {
    id: 'email-disposable',
    title: 'Throwaway (temporary) email addresses',
    problem: '{count} leads used a temporary inbox service such as Mailinator or 10MinuteMail.',
    why: 'These inboxes expire or are public, so the person never sees your reply. It usually means they wanted a download or offer without being contacted.',
    sources: [SRC.metaRespond, SRC.mdnEmail, SRC.turnstile],
    steps: {
      default: [
        'Do not email these leads. If they gave a valid phone, one polite WhatsApp or call is fine; otherwise drop them.',
        'Website form: add a check that rejects known temporary email domains (the AI prompt below gives code for your form tool).',
        'If you give away a free download, send it by email only after they confirm the address, so a throwaway inbox gets nothing.',
        'Meta and Google lead forms pre-fill the email from the account, so throwaway emails there usually mean the person edited the field: use "Higher intent" / "More qualified".',
      ],
    },
    prompt: {
      role: 'a marketing operations specialist',
      task: 'My last {source} lead list had {count} leads with throwaway email addresses ({found}). Show me how to block temporary email domains on my form and how to change my offer flow so people who want my offer give a real address.',
      constraints: ['Use a maintained public list of disposable domains if you suggest one, and say where it comes from.'],
      verify: 'submit a mailinator.com address through your form: it must be rejected with a clear message.',
    },
  },
  {
    id: 'missing-contact',
    title: 'Leads with missing contact details',
    problem: '{count} leads are missing a phone number, or have no phone and no email at all.',
    why: 'A lead you cannot contact is not a lead. Usually the field was optional on the form or the integration did not copy it to your sheet or CRM.',
    sources: [SRC.metaCustomQ, SRC.gLeadCreate, SRC.mdnTel],
    steps: {
      default: [
        'Open one of these leads in the original source (Meta Leads Center, Google Ads lead form report or your form tool) and check whether the phone is there. If it is, the problem is your sheet or CRM connection, not the lead.',
        'Make the phone field required on the form.',
        'Meta lead ads: include the Phone number question in the Instant Form (it is pre-filled from the profile).',
        'Google Ads lead form: select Phone number under Contact information.',
        'Fix the connection (Zapier, Make, CRM app or webhook) so the phone field is mapped, then test with one lead.',
      ],
    },
    prompt: {
      role: 'a CRM and lead integration specialist',
      task: '{count} leads in my last {source} list ({total} leads) have no phone number or no contact details at all. Help me find out whether the form or the connection to my sheet/CRM is losing the data, and fix it.',
      constraints: ['Ask me which tool moves leads from the source into my sheet or CRM before giving steps.'],
      verify: 'submit one test lead with a phone number and confirm it shows in your sheet or CRM with the phone filled in.',
    },
  },
  {
    id: 'bot-burst',
    title: 'Many leads within a few seconds',
    problem: 'Groups of 3 or more leads arrived less than 5 seconds apart ({count} leads in such groups).',
    why: 'Real people rarely submit the same form seconds apart. Bursts like this point to a bot or a script hitting the form, or a sync tool sending the same leads again. Both waste your team’s time and can teach your ads the wrong people.',
    sources: [SRC.turnstile, SRC.recaptcha, SRC.gPhoneVerify, SRC.metaFormTypes],
    steps: {
      default: [
        'Open the rows named in the reasons: if they repeat the same person, it is a sync problem (fix the integration); if they are different junk details, it is a bot.',
        'Website form: add Cloudflare Turnstile (free) or reCAPTCHA v3, plus a hidden honeypot field, and reject forms submitted within 2-3 seconds of the page loading.',
        'Google Ads lead form: turn on phone number verification.',
        'Meta lead ads: use "Higher intent" and check the ad placements that sent these leads (the platform column in the export).',
        'Make sure your Lead conversion fires only after a real submission passes these checks.',
      ],
    },
    prompt: {
      role: 'a web security and lead generation engineer',
      task: 'My last {source} lead list had {count} leads that arrived in bursts, 3 or more within 5 seconds ({found}). Tell me how to find out if this is a bot or a sync problem, and give me the exact fix for my setup.',
      constraints: ['Prefer free tools (Cloudflare Turnstile, a honeypot, time-to-submit check) before paid ones.', 'Explain how to keep the conversion event from firing for blocked submissions.'],
      verify: 'submit your form twice in 2 seconds from the same browser: the second must be blocked, and no extra Lead event should show in Events Manager or Tag Assistant.',
    },
  },
  {
    id: 'duplicate',
    title: 'Duplicate leads (same phone or email)',
    problem: '{count} leads repeat a phone number or email already in the list.',
    why: 'Duplicates make your lead count and cost per lead look better than they are, and the same person may get several calls. Some are real people who submitted twice; some come from a sync tool sending the same lead again.',
    sources: [SRC.metaRespond, SRC.gmailDots, SRC.gLeadForm],
    steps: {
      default: [
        'Use the "Cleaned list" download: it keeps the first copy of each lead and removes the repeats.',
        'Count real leads by unique phone number, not by form submissions, when you judge an ad.',
        'If the same lead appears again within minutes, check your sheet or CRM connection for double triggers.',
        'In your CRM, turn on duplicate detection by phone number so a repeat updates the old lead instead of creating a new one.',
      ],
    },
    prompt: {
      role: 'a CRM and marketing operations specialist',
      task: 'My last {source} lead list had {count} duplicate leads out of {total}. Help me (1) work out whether they are people submitting twice or my integration sending leads twice, and (2) set up de-duplication by phone number in my sheet or CRM.',
      constraints: ['Ask me which sheet or CRM I use before giving steps.', 'Give a Google Sheets formula option as a free fallback.'],
      verify: 'submit the same test lead twice and confirm your sheet or CRM keeps one record.',
    },
  },
  {
    id: 'email-typo',
    title: 'Email addresses with a typo in the domain',
    problem: '{count} leads typed a misspelt email domain, like gmial.com instead of gmail.com.',
    why: 'These are usually real people who made a typing mistake, so they are worth saving. Your emails to them will bounce until the address is corrected.',
    sources: [SRC.mdnEmail, SRC.metaRespond],
    steps: {
      default: [
        'Correct the domain in your sheet or CRM (the reason column shows the likely right domain), or confirm it when you call.',
        'Website form: add a "Did you mean gmail.com?" suggestion under the email field (the AI prompt below writes it).',
        'Meta and Google lead forms pre-fill the email, so typos there mean the person edited it; confirm by phone.',
      ],
    },
    prompt: {
      role: 'a front-end developer who builds friendly lead forms',
      task: 'My last {source} lead list had {count} emails with a misspelt domain ({found}). Give me a small "Did you mean …?" email suggestion for my form, and a quick way to fix the typos already in my list.',
      constraints: ['Keep it lightweight: no paid service needed.'],
      verify: 'type name@gmial.com in your form and confirm it suggests gmail.com.',
    },
  },
  {
    id: 'outside-area',
    title: 'Leads from outside the area you serve',
    problem: '{count} leads are from a city or country you do not serve ({serviceArea}).',
    why: 'Leads you cannot serve cost the same as good ones. They usually mean the ad’s location setting is too wide (for example, "people interested in" a place rather than people who live there) or the form does not ask for the location.',
    sources: [SRC.metaCustomQ, SRC.metaConditional, SRC.gQuality],
    steps: {
      default: [
        'Check the location setting of the ads that sent these leads: target the cities you serve, and only people who live there or were recently there.',
        'Add a city or area question to the form, with only the areas you serve as answer choices.',
        'Politely tell out-of-area leads you do not serve their area yet (it protects your reviews and reputation).',
      ],
    },
    prompt: {
      role: 'a paid ads specialist for local {businessType} businesses',
      task: 'My last {source} lead list had {count} leads from outside my service area ({serviceArea}). Examples: {found}. Show me how to tighten my ad location targeting and my form so I only get leads I can serve.',
      constraints: ['Give the exact location setting names in Meta Ads Manager and Google Ads, and say which option to choose.'],
      verify: 'after a week, re-check the new export with the Fake Lead Checker and compare the out-of-area count.',
    },
  },
];

/** Source-specific steps (replace the default steps when the visitor's leads come from that source). */
export const fakeLeadSourceSteps: Partial<Record<ProblemId, Partial<Record<LeadSource, string[]>>>> = {
  'phone-invalid': {
    meta: [
      'Remove the leads marked "Phone …" from your calling list (download "Check these" from this tool).',
      'In Ads Manager, open the ad > Instant Form. Published forms cannot be edited, so click "Duplicate" on the form.',
      'In the copy, set Form type to "Higher intent": people see a review screen and confirm their details before sending.',
      'Keep the Phone number question (pre-filled from their profile). Do not replace it with a custom short-answer question.',
      'If Ads Manager shows a phone or SMS verification option under the form settings in your account, turn it on.',
      'Attach the new form to the ad and publish. Re-check next week’s export here.',
    ],
    google: [
      'Remove the leads marked "Phone …" from your calling list.',
      'In Google Ads, go to Campaigns > Assets > lead form asset > Edit.',
      'Set the form type to "More qualified".',
      'Under Questions > Contact information, keep Phone number and tick the option to require phone number verification (Search campaigns only; verification is by SMS code).',
      'Save. Verified leads show a "Phone number verified" field in your lead download.',
    ],
    website: [
      'Remove the leads marked "Phone …" from your calling list.',
      'Open your form builder and set the phone field type to "Phone" / type="tel" and make it required.',
      'Add a validation rule: for {country} use the pattern in the AI prompt below (India: 10 digits starting 6-9, with an optional +91 or 0 in front).',
      'Add the same check on the server or in your form plugin’s settings, because browser checks can be skipped by bots.',
      'Submit a test with 12345 and with your own number: only your number should go through.',
    ],
  },
  'phone-pattern': {
    meta: [
      'Treat these as not reachable; one WhatsApp or SMS at most if the number could still be real.',
      'Duplicate the Instant Form and choose Form type "Higher intent" (adds a review screen).',
      'Add one custom question about intent (for example, when they want to start) using multiple choice, so casual clickers drop off.',
      'Check the platform and ad_name columns of these leads and fix the ad or placement that sends most of them.',
    ],
    google: [
      'Treat these as not reachable.',
      'Edit the lead form asset: set it to "More qualified" and require phone number verification.',
      'Add a qualifying question with the answers that mean a real buyer.',
    ],
  },
  'junk-name': {
    meta: [
      'Filter the "Check these" CSV by reasons starting with "Name:" and send one short confirmation message.',
      'Duplicate your Instant Form, choose "Higher intent", and add one multiple-choice custom question only a real buyer can answer.',
      'Do not ask for too much: keep the form to the questions you really need to call them back.',
      'Delete your own test leads (use "TEST - delete" as the name when testing) so they do not distort results.',
    ],
    website: [
      'Filter the "Check these" CSV by reasons starting with "Name:" and send one short confirmation message.',
      'Add Cloudflare Turnstile (free) or reCAPTCHA to the form.',
      'Add a hidden honeypot field: a field real people never see; any submission that fills it is a bot.',
      'Make the Name field require at least 2 letters and no digits.',
    ],
  },
  'bot-burst': {
    website: [
      'Open the rows named in the reasons: different junk details = bot; same person repeated = sync problem.',
      'Add Cloudflare Turnstile (free) or reCAPTCHA v3 to the form and verify the token on the server.',
      'Add a hidden honeypot field and reject any submission that fills it.',
      'Reject submissions sent within 2-3 seconds of the page loading.',
      'Fire your Lead / generate_lead event only after the server accepts the submission.',
    ],
  },
};
