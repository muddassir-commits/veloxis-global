// Tool: WhatsApp Follow-up Message Writer (/tools/whatsapp-followup-writer).
// Builds a follow-up sequence (day 0, 1, 3, 7), four variants and a quick-replies pack from plain templates.
// Pure functions, no network, no AI API: used in the browser and in the report API.
//
// Rules (checked 9 Dec 2026):
//  - WhatsApp Business Messaging Policy: message only people who gave their number and agreed to hear from you.
//    https://business.whatsapp.com/policy
//  - WhatsApp Business Platform (API): free-form replies are allowed inside a 24-hour customer service window that
//    starts when the customer messages you; after it closes you need an approved template message.
//    https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages
//  - WhatsApp Business app: greeting message, away message and quick replies are app features.
//    https://faq.whatsapp.com/641572844337957
// We write the wording ourselves. No statistics about reply rates are used anywhere.
import type { FixContext, FixItem } from '../fix-kit/types';
import { renderFix } from '../fix-kit/render';
import { NEXT_STEPS, SOURCES, typeById, type NextStep, type Source, type Tone } from './wa-followup-data';

export const TOOL_SLUG = 'whatsapp-followup-writer';
export const TOOL_NAME = 'WhatsApp Follow-up Message Writer';

export type WaAccount = 'business-app' | 'personal' | 'api' | 'not-sure';
export type GreetingSet = 'yes' | 'no' | 'not-sure';
export type Consent = 'contacted' | 'agreed' | 'cold-list';

export const WA_ACCOUNTS: { value: WaAccount; label: string }[] = [
  { value: 'business-app', label: 'WhatsApp Business app' },
  { value: 'personal', label: 'Normal WhatsApp on a personal number' },
  { value: 'api', label: 'WhatsApp Business Platform (API / a tool or agency sends for me)' },
  { value: 'not-sure', label: 'Not sure' },
];
export const CONSENTS: { value: Consent; label: string }[] = [
  { value: 'contacted', label: 'They contacted me first (form, ad, message, call, visit)' },
  { value: 'agreed', label: 'They gave me their number and agreed to hear from me on WhatsApp' },
  { value: 'cold-list', label: 'They never contacted me (a bought or copied list)' },
];

export interface FuInput {
  businessName: string;
  typeId: string;
  city: string;
  about: string;
  website: string;
  service: string;
  source: Source;
  tone: Tone;
  staff: string;
  nextStep: NextStep;
  offer: string;
  waAccount: WaAccount;
  greeting: GreetingSet;
  consent: Consent;
}

export interface Msg {
  id: string;
  group: 'sequence' | 'variant';
  title: string;
  when: string;
  text: string;
}
export interface QuickReply {
  shortcut: string;
  title: string;
  text: string;
}

// ---------------------------------------------------------------- wording

type MsgId = 'day0' | 'day1' | 'day3' | 'day7' | 'price-asked' | 'price-no-reply' | 'booked-reminder' | 'after-visit';

const T: Record<Tone, Record<MsgId, string>> = {
  friendly: {
    day0: 'Hi [Name], this is {intro}. Thank you for {src}! I saw you are interested in {service}. {step}{offerLine}',
    day1: 'Hi [Name], {intro} here. Just checking that my message about {service} reached you. Do you have any questions I can answer? {step}',
    day3: 'Hi [Name], I know things get busy. I am still happy to help with {service} whenever you are ready. {step}',
    day7: 'Hi [Name], I will not keep messaging you. If you still want help with {service}, just reply here any time and we will pick it up. If not, no problem at all. Thank you! {sign}',
    'price-asked': 'Hi [Name], thank you for asking about the price for {service}. The exact amount depends on what you need, so may I ask two quick questions first? Then I can share a clear price. {sign}',
    'price-no-reply': 'Hi [Name], I shared the price for {service} earlier. Does it look okay, or is there anything I can explain or adjust to fit what you need? {step}',
    'booked-reminder': 'Hi [Name], a friendly reminder: your {slot} with {biz} is tomorrow. Please reply YES to confirm, or tell me if you need to change the time. See you soon! {sign}',
    'after-visit': 'Hi [Name], thank you for coming to {biz}. I hope it went well! If you have one minute, a Google review helps other people find us: [paste your Google review link]. Thank you! {sign}',
  },
  professional: {
    day0: 'Hello [Name], this is {intro}. Thank you for {src}. We have noted your interest in {service}. {step}{offerLine}',
    day1: 'Hello [Name], this is {intro}. I am following up on your enquiry about {service}. Please let me know if you need any information. {step}',
    day3: 'Hello [Name], I am following up once more on {service}. I am available to answer any questions at your convenience. {step}',
    day7: 'Hello [Name], this is my last follow-up so that I do not trouble you. If you would like to continue with {service}, please reply to this message at any time. Thank you for your time. {sign}',
    'price-asked': 'Hello [Name], thank you for your question about the price for {service}. The final amount depends on your requirements, so I would like to confirm two details before I share it. {sign}',
    'price-no-reply': 'Hello [Name], I shared the price for {service} earlier. Please let me know if you have any questions or would like me to suggest an option that fits your needs. {step}',
    'booked-reminder': 'Hello [Name], this is a reminder of your {slot} with {biz} tomorrow. Please reply YES to confirm, or let me know if you need to reschedule. {sign}',
    'after-visit': 'Hello [Name], thank you for visiting {biz}. We would value your feedback. If you can spare a minute, please leave a Google review here: [paste your Google review link]. {sign}',
  },
  hinglish: {
    day0: 'Hi [Name], main {intro}. Thanks {src} ke liye! Aapne {service} mein interest dikhaya. {step}{offerLine}',
    day1: 'Hi [Name], {intro}. Bas check kar raha tha ki {service} wala message mil gaya na? Koi sawaal ho to poochiye. {step}',
    day3: 'Hi [Name], pata hai aap busy honge. {service} mein help ke liye main yahin hoon, jab aap ready ho. {step}',
    day7: 'Hi [Name], main ab aur message nahi karunga. Agar aapko {service} chahiye to bas yahin reply kar dijiye, hum aage badhayenge. Nahi chahiye to koi baat nahi. Thank you! {sign}',
    'price-asked': 'Hi [Name], {service} ka price poochne ke liye thanks. Exact amount aapki zaroorat par depend karta hai, to pehle 2 chhote sawaal pooch loon? Phir clear price bhejta hoon. {sign}',
    'price-no-reply': 'Hi [Name], maine {service} ka price bheja tha. Theek lag raha hai ya kuch samjhana ya adjust karna hai? {step}',
    'booked-reminder': 'Hi [Name], reminder: aapka {slot} {biz} mein kal hai. Confirm karne ke liye YES likhiye, ya time badalna ho to bata dijiye. Milte hain! {sign}',
    'after-visit': 'Hi [Name], {biz} aane ke liye thanks! Agar 1 minute ho to ek Google review de dijiye, isse aur logon ko hum mil jayenge: [paste your Google review link]. Thank you! {sign}',
  },
};

const TITLES: Record<MsgId, { title: string; when: string; group: Msg['group'] }> = {
  day0: { title: 'Day 0: first reply', when: 'Send within a few minutes of the enquiry.', group: 'sequence' },
  day1: { title: 'Day 1: gentle check-in', when: 'Next day, if there is no reply.', group: 'sequence' },
  day3: { title: 'Day 3: still here to help', when: 'Day 3, if there is still no reply.', group: 'sequence' },
  day7: { title: 'Day 7: close the loop', when: 'Day 7. This is the last message. Do not message again unless they reply.', group: 'sequence' },
  'price-asked': { title: 'They asked for the price', when: 'Reply when someone asks “price?”. Ask two questions before you quote.', group: 'variant' },
  'price-no-reply': { title: 'No reply after you sent the price', when: 'About one day after you sent the price.', group: 'variant' },
  'booked-reminder': { title: 'Booked: reminder the day before', when: 'The day before the visit or slot.', group: 'variant' },
  'after-visit': { title: 'After the visit: ask for a review', when: 'Same day or next day, only if it went well.', group: 'variant' },
};

const ORDER: MsgId[] = ['day0', 'day1', 'day3', 'day7', 'price-asked', 'price-no-reply', 'booked-reminder', 'after-visit'];

function ctxFor(p: FuInput): Record<string, string> {
  const t = typeById(p.typeId);
  const biz = p.businessName.trim() || 'our business';
  const staff = p.staff.trim();
  const step = NEXT_STEPS.find((n) => n.value === p.nextStep) ?? NEXT_STEPS[0];
  const src = SOURCES.find((s) => s.value === p.source) ?? SOURCES[0];
  const tpl = p.tone === 'hinglish' ? step.hl : p.tone === 'professional' ? step.pro : step.en;
  const aslot = `${/^[aeiou]/i.test(t.slot) ? 'an' : 'a'} ${t.slot}`;
  const offer = p.offer.trim().replace(/[.!\s]+$/, '');
  return {
    biz,
    staff: staff || 'our team',
    intro: staff ? `${staff} from ${biz}` : biz,
    sign: staff ? `${staff}, ${biz}` : biz,
    service: p.service.trim() || t.service,
    slot: t.slot,
    aslot,
    who: t.who,
    city: p.city.trim(),
    src: p.tone === 'hinglish' ? src.hl : src.en,
    step: tpl.replace(/\{aslot\}/g, aslot).replace(/\{slot\}/g, t.slot),
    offerLine: offer ? (p.tone === 'hinglish' ? ` Offer: ${offer}.` : ` ${offer.charAt(0).toUpperCase()}${offer.slice(1)}.`) : '',
  };
}

const sub = (text: string, v: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '').replace(/ {2,}/g, ' ').replace(/ +([.,!?])/g, '$1').replace(/\s+$/g, '').trim();

export function buildMessages(p: FuInput): Msg[] {
  const v = ctxFor(p);
  return ORDER.map((id) => ({ id, ...TITLES[id], text: sub(T[p.tone][id], v) }));
}

type QrId = 'hello' | 'price' | 'hours' | 'address' | 'followup' | 'booked' | 'review' | 'stop';
const QR_TITLES: Record<QrId, { shortcut: string; title: string }> = {
  hello: { shortcut: '/hello', title: 'First reply to a new chat' },
  price: { shortcut: '/price', title: 'When they ask the price' },
  hours: { shortcut: '/hours', title: 'Opening hours' },
  address: { shortcut: '/address', title: 'Address and directions' },
  followup: { shortcut: '/followup', title: 'Follow-up if no reply' },
  booked: { shortcut: '/booked', title: 'Booking confirmed' },
  review: { shortcut: '/review', title: 'Ask for a review' },
  stop: { shortcut: '/stop', title: 'They ask you to stop' },
};
const QR: Record<Tone, Record<QrId, string>> = {
  friendly: {
    hello: 'Hi! Thank you for messaging {biz}. How can I help you with {service}?',
    price: 'Thanks for asking! The price depends on what you need for {service}. May I ask two quick questions so I can give you a clear price?',
    hours: 'We are open [your opening days and hours]. You can message us here any time and we will reply when we are open.',
    address: 'You can find us at [your address]. Google Maps link: [your Maps link]. Let me know if you need help finding us!',
    followup: 'Hi, just checking in about {service}. Can I help with anything else? {step}',
    booked: 'Your {slot} is confirmed for [day, date, time] at {biz}. Please reply here if you need to change it. See you soon!',
    review: 'Thank you for visiting {biz}! If you have a minute, please leave us a Google review: [paste your Google review link]',
    stop: 'Understood, we will not message you again. Thank you for your time. If you need us later, you are welcome to write to us here.',
  },
  professional: {
    hello: 'Hello, thank you for contacting {biz}. How may I help you with {service}?',
    price: 'Thank you for your question. The price depends on your requirements for {service}. May I confirm two details so I can share an accurate quote?',
    hours: 'Our hours are [your opening days and hours]. Messages sent outside these hours will be answered when we reopen.',
    address: 'Our address is [your address]. Location: [your Maps link].',
    followup: 'Hello, I am following up on your enquiry about {service}. Please let me know if you need anything further. {step}',
    booked: 'Your {slot} with {biz} is confirmed for [day, date, time]. Please reply here if you need to reschedule.',
    review: 'Thank you for choosing {biz}. We would value your feedback: [paste your Google review link]',
    stop: 'Understood. We will not send you further messages. Thank you for your time.',
  },
  hinglish: {
    hello: 'Hi! {biz} ko message karne ke liye thanks. {service} mein main kaise help karun?',
    price: 'Poochne ke liye thanks! {service} ka price aapki zaroorat par depend karta hai. 2 chhote sawaal pooch loon, phir clear price bhejta hoon?',
    hours: 'Hum [your opening days and hours] khule hain. Aap yahan kabhi bhi message kar sakte hain, hum khulte hi reply karenge.',
    address: 'Hamara address: [your address]. Google Maps: [your Maps link]. Raasta na mile to bata dijiye!',
    followup: 'Hi, {service} ke baare mein check kar raha tha. Kuch aur help chahiye? {step}',
    booked: 'Aapka {slot} {biz} mein [day, date, time] ko confirm hai. Badalna ho to yahin bata dijiye. Milte hain!',
    review: '{biz} aane ke liye thanks! 1 minute ho to Google review dijiye: [paste your Google review link]',
    stop: 'Theek hai, hum aapko ab message nahi karenge. Thank you. Zaroorat ho to yahin likh dijiye.',
  },
};

export function buildQuickReplies(p: FuInput): QuickReply[] {
  const v = ctxFor(p);
  return (Object.keys(QR_TITLES) as QrId[]).map((id) => ({ ...QR_TITLES[id], text: sub(QR[p.tone][id], v) }));
}

export function charCount(text: string): number {
  return Array.from(text).length;
}

/** All messages as one text file the visitor can save. */
export function allAsText(msgs: Msg[], qrs: QuickReply[]): string {
  const m = msgs.map((x) => `${x.title}\n(${x.when})\n${x.text}`).join('\n\n----\n\n');
  const q = qrs.map((x) => `${x.shortcut}  ${x.title}\n${x.text}`).join('\n\n----\n\n');
  return `FOLLOW-UP MESSAGES\n\n${m}\n\n\n==== WHATSAPP BUSINESS QUICK REPLIES ====\n\n${q}\n`;
}

// ---------------------------------------------------------------- Fix Kit

export type IssueId = 'no-permission' | 'personal-number' | 'no-greeting' | 'window-24h' | 'quick-replies' | 'labels' | 'no-staff-name';
export interface Issue {
  id: IssueId;
  status: 'warn' | 'fail';
  found: string;
}

export function findIssues(p: FuInput): Issue[] {
  const out: Issue[] = [];
  if (p.consent === 'cold-list') out.push({ id: 'no-permission', status: 'fail', found: 'You said these people never contacted you and did not agree to hear from you.' });
  if (p.waAccount === 'personal') out.push({ id: 'personal-number', status: 'warn', found: 'You use a normal WhatsApp account on a personal number.' });
  if (p.waAccount === 'api') out.push({ id: 'window-24h', status: 'warn', found: 'You send through the WhatsApp Business Platform (API), where a 24-hour customer service window applies.' });
  if (p.greeting === 'no') out.push({ id: 'no-greeting', status: 'warn', found: 'You have not set a greeting or away message.' });
  if (p.greeting === 'not-sure') out.push({ id: 'no-greeting', status: 'warn', found: 'You are not sure a greeting or away message is set.' });
  if (!p.staff.trim()) out.push({ id: 'no-staff-name', status: 'warn', found: 'No staff name was given to sign the messages.' });
  out.push({ id: 'quick-replies', status: 'warn', found: 'Your follow-ups are not saved as quick replies yet, so each one is typed or pasted by hand.' });
  out.push({ id: 'labels', status: 'warn', found: 'Nothing tells you which chats are new, waiting for a follow-up or booked.' });
  return out;
}

export function profileLinesFor(p: FuInput): string[] {
  const t = typeById(p.typeId);
  return [
    `Business name: ${p.businessName || 'not given (ask me)'}`,
    `What it offers: ${p.about || 'not given (ask me)'}`,
    `Business type: ${t.label}`,
    `City / market: ${p.city ? `${p.city}, India` : 'India (city not given, ask me)'}`,
    `WhatsApp account type: ${WA_ACCOUNTS.find((w) => w.value === p.waAccount)?.label ?? 'not sure'}`,
    `How these leads reached me: ${SOURCES.find((s) => s.value === p.source)?.label ?? 'not given'}; permission: ${CONSENTS.find((c) => c.value === p.consent)?.label ?? 'not given'}`,
    `Staff name to sign with: ${p.staff || 'not given (ask me)'}`,
  ];
}

export function buildFixKit(issues: Issue[], p: FuInput, msgs: Msg[], date: string): FixItem[] {
  const t = typeById(p.typeId);
  const vars: Record<string, string> = {
    url: p.website || 'no website given',
    platform: 'WhatsApp',
    businessName: p.businessName || 'my business',
    businessType: t.label,
    city: p.city || 'my city',
    service: p.service.trim() || t.service,
    tone: p.tone === 'hinglish' ? 'short Hinglish (Hindi written in English letters)' : p.tone,
    staff: p.staff || 'my team',
    nextStep: NEXT_STEPS.find((n) => n.value === p.nextStep)?.label ?? 'book a visit',
    date,
  };
  const facts = [
    `Tone: ${vars.tone}. Service the lead asked about: ${vars.service}. Next step I offer: ${vars.nextStep}.${p.offer.trim() ? ` Offer: ${p.offer.trim()}.` : ''}`,
    ...msgs.map((m) => `${m.title}: "${m.text}"`),
  ];
  const ctx: FixContext = { toolName: TOOL_NAME, vars, profile: profileLinesFor(p), facts };
  const items: FixItem[] = [];
  const ordered = [...issues].sort((x, y) => (x.status === y.status ? 0 : x.status === 'fail' ? -1 : 1));
  for (const i of ordered) {
    ctx.vars = { ...vars, found: i.found };
    const item = renderFix(TOOL_SLUG, i.id, i.status, i.found, ctx);
    if (!item) continue;
    item.prompt = item.prompt
      .replace(' It reads the public HTML of the page (and of the Google Tag Manager container, if any).', ' It wrote the follow-up messages below from the details I typed in (no WhatsApp account access).')
      .replace('- Built on: ', '- Platform: ');
    items.push(item);
  }
  return items;
}
