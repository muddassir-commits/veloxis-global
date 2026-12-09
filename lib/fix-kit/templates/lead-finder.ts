// Outreach Kit for Tool 2: Lead Finder (/tools/lead-finder).
// The Fix Kit standard applied to a lead list: each item says what we found and why it matters (with
// official sources), click-by-click steps, and a detailed AI prompt filled with the visitor's own search
// and business. Sources checked live on 9 Dec 2026.
// Variables: {category} {place} {total} {phone} {website} {email} {noWebsite} {phoneNoWebsite} {date}
import type { FinderResult } from '../../tools/lead-finder';

interface Source {
  label: string;
  url: string;
  /** Shown only for searches in India. */
  indiaOnly?: boolean;
}

export interface OutreachTemplate {
  id: string;
  title: string;
  what: string;
  sources: Source[];
  steps: string[];
  role: string;
  task: string;
  constraints: string[];
  output: string[];
  /** Show this item only when true. */
  when?: (r: FinderResult) => boolean;
}

const SRC = {
  osm: { label: 'OpenStreetMap: Copyright and licence (ODbL attribution)', url: 'https://www.openstreetmap.org/copyright' },
  odbl: { label: 'Open Data Commons: Open Database Licence (ODbL) 1.0', url: 'https://opendatacommons.org/licenses/odbl/1-0/' },
  trai: { label: 'TRAI (Government of India): Unsolicited Commercial Communication', url: 'https://www.trai.gov.in/consumer-info/telecom/unsolicited-commercial-communication', indiaOnly: true },
  waPolicy: { label: 'WhatsApp Business Policy', url: 'https://business.whatsapp.com/policy' },
  waOptIn: { label: 'Meta for Developers: Get opt-in for WhatsApp', url: 'https://developers.facebook.com/docs/whatsapp/overview/getting-opt-in' },
  dpdp: { label: 'MeitY (Government of India): Data protection framework, DPDP Act 2023', url: 'https://www.meity.gov.in/data-protection-framework', indiaOnly: true },
  gbpStart: { label: 'Google Business Profile Help: Get started with Google Business Profile', url: 'https://support.google.com/business/answer/7039811' },
  gbpClaim: { label: 'Google Business Profile Help: Add or claim your Business Profile', url: 'https://support.google.com/business/answer/2911778' },
} satisfies Record<string, Source>;

export const outreachTemplates: OutreachTemplate[] = [
  {
    id: 'verify-first',
    title: 'Check each business before you contact it',
    what:
      'This list comes from OpenStreetMap, a map that volunteers keep up to date. Of {total} {category} in {place}, {phone} have a phone number and {website} have a website on the map. Some details may be old, and some businesses may be missing.',
    sources: [SRC.osm, SRC.odbl, SRC.dpdp],
    steps: [
      'Open the full list in Google Sheets (File > Import > Upload the CSV from your email).',
      'Add four columns: "Checked on Google Maps", "Correct phone", "Owner name", "Fit (1-3)".',
      'For each row, search the business name + {place} on Google Maps. Confirm it is open and copy the phone and website shown there.',
      'Open their website or Instagram. Note one real thing about them (a service, a new branch, a recent post) to mention in your first message.',
      'Give each a fit score: 3 = clearly needs what you sell, 2 = maybe, 1 = no. Start with the 3s, 10 a day.',
      'Keep the last line of the file (the OpenStreetMap credit) if you share the list with anyone.',
    ],
    role: 'a B2B sales researcher who builds clean prospect lists for small Indian businesses',
    task:
      'Turn my raw list of {category} in {place} into a short, qualified call list. Give me (a) the exact columns my Google Sheet should have, (b) a 3-minute research routine per business using only public pages (Google Maps, their website, Instagram, Justdial), (c) a 1-3 fit score with clear rules based on what I sell, and (d) the 5 signs that a business is a bad fit and should be skipped.',
    constraints: [
      'I will paste rows from my list after your first reply. Use only those rows and public pages; never invent owner names, phone numbers or details.',
      'Keep the routine short enough to check 10 businesses in 30 minutes.',
    ],
    output: [
      'First, the questions you need answered about my offer (if any). Then stop until I reply.',
      'The sheet columns, as a table.',
      'The 3-minute research routine as numbered steps.',
      'The fit-score rules as a table (score, what it means, example).',
      'The 5 skip signs.',
    ],
  },
  {
    id: 'first-message',
    title: 'Write a first message that gets a reply, not a block',
    what:
      'A short, personal first message about one real problem works better than a sales pitch. Cold bulk WhatsApp breaks WhatsApp’s rules and can get your number restricted; WhatsApp asks for the person’s opt-in first.',
    sources: [SRC.waPolicy, SRC.waOptIn, SRC.trai],
    steps: [
      'Pick 10 businesses with a fit score of 3.',
      'Copy the AI prompt below into ChatGPT, Claude or Gemini and answer its questions about your offer.',
      'For each business, add the one real detail you noted (a service, a post, a review) to the first line.',
      'Send by email or a personal call first. Use WhatsApp only after they reply or say it is OK to message there.',
      'Send one follow-up after 3 days, one more after 4 more days, then stop. Note every reply and every "no" in your sheet.',
    ],
    role: 'a cold outreach copywriter for small business owners, expert in short, respectful first messages',
    task:
      'Write my first-contact messages to the owners of {category} in {place}. Give me: (a) 3 cold email versions under 90 words each with a subject line, each built on a different real problem these owners face that my offer solves, (b) a 2-line message for after they reply, usable on WhatsApp, (c) two follow-ups (day 3 and day 7) that add something useful instead of "just checking in", and (d) a "[business name] / [one real detail]" slot in each first line so every message is personal.',
    constraints: [
      'No links or attachments in the first email; ask one easy question instead (for example "Worth a 10-minute call this week?").',
      'Never claim results I have not given you. If I have no case study yet, offer a free check or a small first step instead.',
    ],
    output: [
      'First, the questions you need answered about my offer, price range and proof (if any). Then stop until I reply.',
      'The 3 email versions, each with subject line, in code blocks so I can copy them.',
      'The WhatsApp reply message.',
      'The two follow-ups.',
      'A one-line note on which version to test first and why.',
    ],
  },
  {
    id: 'call-script',
    title: 'Call the {phone} businesses with a phone number',
    what:
      '{phone} of the {total} listings have a phone number. A short, polite call to the right person is often the fastest way to start a conversation with a local business. In India, TRAI rules cover unsolicited commercial calls and SMS, so keep calls personal and one-to-one.',
    sources: [SRC.trai],
    when: (r) => r.counts.phone > 0,
    steps: [
      'Try different times of day for the first few days, note who picks up, then keep the times that work for you.',
      'Ask for the owner or manager by role ("Who looks after marketing / new customers?"), not by a guessed name.',
      'Use the 30-second opener from the prompt below. Ask one question, then listen.',
      'If they are busy, ask for a better time and offer to send a short email instead. Note it in your sheet.',
      'If they say no or ask you not to call, thank them, mark "Do not contact" and never call again.',
    ],
    role: 'a friendly B2B tele-sales coach for Indian small businesses',
    task:
      'Write my phone script for calling {category} in {place}: (a) a 30-second opener in English and in Hinglish, (b) 3 discovery questions about their current way of getting customers, (c) short answers to the 5 objections I am most likely to hear ("send details on WhatsApp", "we already have someone", "no budget", "call later", "how did you get my number" — the honest answer is: from public map listings on OpenStreetMap), and (d) how to close for a 10-minute follow-up call or a free check.',
    constraints: [
      'Polite and low-pressure; never argue. A clear "no" ends the call.',
      'Each line short enough to say in one breath.',
    ],
    output: [
      'First, the questions you need answered about my offer (if any). Then stop until I reply.',
      'The opener in English and Hinglish.',
      'The 3 discovery questions.',
      'The objection answers as a table (they say / you say).',
      'The closing line and what to note in my sheet after the call.',
    ],
  },
  {
    id: 'no-website',
    title: '{noWebsite} of {total} have no website on the map',
    what:
      '{noWebsite} listings show no website ({phoneNoWebsite} of them do have a phone). Some really have no website; others have one the map does not know yet. If you sell websites, Google Business Profile help, ads or bookings, check these first: but confirm on Google before you mention it.',
    sources: [SRC.gbpStart, SRC.gbpClaim],
    when: (r) => r.counts.noWebsite > 0,
    steps: [
      'Sort your sheet by the Website column so the empty ones come first.',
      'Search each name + {place} on Google. If a website or a Google Business Profile shows up, add it to the sheet.',
      'Keep the ones with truly no website and no or weak Google listing: they are the clearest fit for a website or local SEO offer.',
      'In your first message, mention what you checked ("I couldn’t find a website for X when I searched on Google") and offer one free, specific fix.',
    ],
    role: 'a local marketing consultant who helps small Indian businesses get found on Google',
    task:
      'Help me approach {category} in {place} that have no website. Give me (a) a 5-minute check to confirm their real online presence (Google Business Profile, Instagram, Justdial, IndiaMART), (b) a free, specific first fix I can offer that takes me under 30 minutes, (c) a first message built on what I actually checked, and (d) a simple starter offer suited to a business this size.',
    constraints: [
      'Do not tell anyone they "have no website" until I confirm it on Google.',
      'Do not suggest prices unless I give you my price range.',
    ],
    output: [
      'First, the questions you need answered about my offer (if any). Then stop until I reply.',
      'The 5-minute presence check as steps.',
      'The free first fix, with click-by-click steps.',
      'The first message, in a code block.',
      'The starter offer in 3 lines.',
    ],
  },
];
