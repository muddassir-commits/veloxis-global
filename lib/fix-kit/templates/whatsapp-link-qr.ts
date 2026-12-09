// Fix Kit templates for the WhatsApp Link and QR tool (/tools/whatsapp-link-qr).
// One template per issue id (see lib/tools/wa-link.ts). Sources are official WhatsApp / Meta pages only (checked 9 Dec 2026).
// Variables: {url} {platform} {businessName} {businessType} {city} {link} {message} {date} {found}
import type { FixSource, FixTemplate } from '../types';

const SRC = {
  clickToChat: { label: 'WhatsApp Help Center: How to use click to chat', url: 'https://faq.whatsapp.com/general/chats/how-to-use-click-to-chat/' },
  greeting: { label: 'WhatsApp Business Help: How to use greeting messages', url: 'https://faq.whatsapp.com/501866148528310' },
  away: { label: 'WhatsApp Business Help: How to use away messages', url: 'https://faq.whatsapp.com/2565868990219715' },
  aboutBusiness: { label: 'WhatsApp Help Center: About WhatsApp Business', url: 'https://faq.whatsapp.com/641572844337957' },
  download: { label: 'WhatsApp Help Center: How to download the WhatsApp Business app', url: 'https://faq.whatsapp.com/665643701880397' },
  move: { label: 'WhatsApp Help Center: How to move your WhatsApp Messenger account to the WhatsApp Business app', url: 'https://faq.whatsapp.com/3059780464322392' },
  policy: { label: 'WhatsApp Business Messaging Policy', url: 'https://business.whatsapp.com/policy' },
} satisfies Record<string, FixSource>;

const SAFE_RULES = [
  'Follow the WhatsApp Business Messaging Policy: only message people who have contacted me or have agreed (opted in) to hear from me. Never suggest bulk cold messages, bought lists or scraped numbers.',
  'The pre-filled message is written from my customer’s side and must never ask them to type personal or payment details.',
];

export const whatsappLinkTemplates: FixTemplate[] = [
  {
    id: 'number-invalid',
    title: 'Your WhatsApp number is not in a format the link can use',
    problem: 'A click-to-chat link needs the full number in international format: country code first, digits only, no zeros, brackets or dashes in front. {found}',
    why: 'A wrong digit sends every customer to a dead chat or to a stranger, and you only find out after the QR is printed. WhatsApp’s own help page gives the exact format.',
    sources: [SRC.clickToChat],
    steps: {
      default: [
        'Pick the right country in the country box. For India keep "India (+91)".',
        'Type the mobile number only: 10 digits for India, starting with 6, 7, 8 or 9. No +91, no 0 in front, no spaces.',
        'If your number is a landline, it cannot be used: create the WhatsApp account on a mobile number you own.',
        'Press "Build my link" again. The tool shows the number as it will appear in the link.',
        'Press "Test it" and check that WhatsApp opens a chat with your business number.',
      ],
    },
    prompt: {
      role: 'a WhatsApp click-to-chat specialist who helps small businesses in India',
      task: 'My click-to-chat number was rejected: {found}. Explain in simple words what the correct international format is for my country, show how my number should look in a wa.me link, and list the common mistakes (leading 0, +91 typed twice, spaces, landline, missing digit).',
      constraints: ['Use the format from WhatsApp’s click-to-chat help page: https://wa.me/<full number with country code, digits only>.', ...SAFE_RULES],
      verify: 'open the new link on a phone that is not signed in to the business number; WhatsApp must open a chat with {businessName}.',
    },
  },
  {
    id: 'not-on-whatsapp',
    title: { fail: 'This number is not on WhatsApp yet', warn: 'Check that this number is on WhatsApp Business' },
    problem: {
      fail: 'You said the number is not on WhatsApp. A link to a number without an account shows people an error or an invitation to install WhatsApp.',
      warn: 'You are not sure the number has a WhatsApp account. If it does not, the link and QR will not open a chat.',
    },
    why: 'Every printed QR and every button on your website depends on this one number being live. WhatsApp Business is a free app made for businesses, with a business profile, greeting message and quick replies.',
    sources: [SRC.aboutBusiness, SRC.download, SRC.move],
    steps: {
      default: [
        'On a phone, open the Google Play Store or the App Store and install "WhatsApp Business" (the green app with a "B").',
        'Open it, accept the terms and enter the mobile number you want customers to use. Enter the code WhatsApp sends to verify it.',
        'If this number already has normal WhatsApp, the app can move your chats across. WhatsApp explains this in its "move your account" help page. The same number cannot be in both apps at the same time.',
        'Fill in the business profile: name, category, description, address or city, website and opening hours.',
        'Test: from a different phone, open the link made by this tool. A chat with your business name must open.',
      ],
    },
    prompt: {
      role: 'a WhatsApp Business app specialist for small businesses in India',
      task: 'Help me get {businessName} ({businessType}, {city}) on the WhatsApp Business app so my click-to-chat link works. Walk me through install, verification, moving from normal WhatsApp if needed, and the first business profile. Tell me what I must decide before I start (which number, who will reply, what to do with my old chats).',
      constraints: ['Use only official WhatsApp Business app features. If a menu name may have changed, say what to look for instead.', ...SAFE_RULES],
      output: ['A 6-line profile text I can paste: short description, what we sell, city, timings, website, one line on how fast we reply.'],
      verify: 'open {link} on another phone; the chat opens with the correct business name and profile.',
    },
  },
  {
    id: 'personal-number',
    title: 'You are using a personal number for your business',
    problem: 'The link opens a normal WhatsApp account on a personal number. Customers see a bare number, with no business name, description, catalogue or opening hours.',
    why: 'Business tools such as the greeting message, away message, quick replies and a business profile are in the WhatsApp Business app. Mixing family and customer chats on one number also makes missed enquiries more likely.',
    sources: [SRC.aboutBusiness, SRC.move, SRC.download],
    steps: {
      default: [
        'Best option: get a separate SIM for the business and set up WhatsApp Business on it.',
        'If you want to keep the same number, use WhatsApp’s "move your account to WhatsApp Business" steps. Back up your chats first.',
        'The same number cannot be on both WhatsApp apps at once, so keep your personal chats on a different number.',
        'Fill in the business profile and set the greeting and away messages (see the next fix).',
        'Update this tool with "WhatsApp Business app" and build your link again.',
      ],
    },
    prompt: {
      role: 'a WhatsApp Business adviser for small businesses in India',
      task: 'I use a personal WhatsApp number for {businessName} ({businessType}, {city}). Compare my two options: a separate business SIM, or moving this number to the WhatsApp Business app. Recommend one for a business like mine, and give me a migration checklist (backup, move, profile, who answers, hours).',
      constraints: ['Explain the risk of losing chats and how to avoid it.', ...SAFE_RULES],
      verify: 'open {link} from another phone: the business name, description and hours show on the chat screen.',
    },
  },
  {
    id: 'message-too-long',
    title: 'The pre-filled message is too long',
    problem: 'Your message is long: {found} Customers see it in the box before they press send, and a wall of text makes many of them close the chat.',
    why: 'The pre-filled text is only a starting point. WhatsApp’s help page shows short examples; a short message is easier to read on a phone and easier to send in one tap.',
    sources: [SRC.clickToChat],
    steps: {
      default: [
        'Keep it to one or two short sentences: who they are talking to and what they want.',
        'Remove opening hours, offers, addresses and long product lists. Put those in your WhatsApp Business profile or your greeting message.',
        'Keep one action: book, ask the price, or place an order.',
        'Pick a ready message in this tool and edit only the names.',
        'Press "Build my link" again and test it on your phone.',
      ],
    },
    prompt: {
      role: 'a conversion copywriter who writes short WhatsApp messages for small businesses in India',
      task: 'Shorten this pre-filled WhatsApp message for {businessName} ({businessType}, {city}) to two short sentences written from the customer’s side: "{message}". Give me 3 versions: English, Hinglish and Hindi.',
      constraints: ['Each version under 150 characters.', 'No emojis in the first words, no all-capitals, no pushy words.', ...SAFE_RULES],
      output: ['The 3 versions, each followed by its character count.'],
      verify: 'paste each version into the tool’s message box, press "Build my link", then open the link and check the text appears in the chat box.',
    },
  },
  {
    id: 'message-personal-data',
    title: 'The pre-filled message has personal or sensitive data',
    problem: 'Your message contains something that should not sit in a link: {found} Links and QR codes are shared, saved and printed.',
    why: 'Anything in the link can be read by anyone who gets it. Never put OTPs, passwords, card, UPI or Aadhaar numbers, or personal emails in it. Collect details inside the chat, only when the customer wants to share them.',
    sources: [SRC.clickToChat, SRC.policy],
    steps: {
      default: [
        'Delete the number, email or sensitive word from the message box.',
        'Say what the customer wants, not who they are: "I would like to book an appointment."',
        'If you need details such as name or order number, ask for them in your first reply or in your greeting message.',
        'Never ask customers to send OTPs, passwords or card details on WhatsApp, in any message.',
        'Press "Build my link" again and open it to check the text.',
      ],
    },
    prompt: {
      role: 'a data-privacy aware WhatsApp message writer for small businesses in India',
      task: 'Rewrite my pre-filled WhatsApp message for {businessName} ({businessType}, {city}) so it holds no personal or sensitive data. Current message: "{message}". Problem found: {found}. Then write the first reply my team should send to collect only the details we really need, safely.',
      constraints: ['The reply must never ask for OTPs, passwords, card or UPI PINs.', 'Mention that details are used only to answer the enquiry.', ...SAFE_RULES],
      output: ['The new pre-filled message, then the first reply, both in English and Hinglish.'],
      verify: 'read the final link text once more: no digits sequence, no email, no sensitive word.',
    },
  },
  {
    id: 'no-greeting',
    title: 'Set a greeting and away message',
    problem: 'Without a greeting or away message, a customer who scans your QR gets silence until you see the chat. {found}',
    why: 'A greeting says hello and what to send next; an away message says when you will reply. Both are free in the WhatsApp Business app. WhatsApp’s own pages show the setup.',
    sources: [SRC.greeting, SRC.away],
    steps: {
      default: [
        'Open the WhatsApp Business app and tap the three dots (Android) or Settings (iPhone), then "Business tools".',
        'Tap "Greeting message", switch it on, tap the text to edit it and choose who gets it. Save.',
        'Go back and tap "Away message". Switch it on, write when you will reply and choose a schedule (always, custom time, or outside business hours if you set them in your profile).',
        'Keep both under three lines. Ask one thing: "What do you need today?"',
        'Test from another phone: send "Hi" to your number and check the greeting arrives.',
      ],
    },
    prompt: {
      role: 'a WhatsApp Business customer-reply specialist for small businesses in India',
      task: 'Write a greeting message and an away message for {businessName} ({businessType}, {city}) in English, Hinglish and Hindi. The greeting should welcome the person and ask what they need. The away message should say we will reply during business hours and give one next step. Ask me for opening hours and the usual enquiries before you write.',
      constraints: ['Each message under 300 characters.', 'No prices unless I give them. Do not promise a reply time I did not give.', ...SAFE_RULES],
      output: ['3 languages x 2 messages, each labelled.'],
      verify: 'send "Hi" from another phone, during and outside your hours, and check the right message comes back.',
    },
  },
  {
    id: 'cold-outreach',
    title: 'Never send bulk cold messages on WhatsApp',
    problem: 'You plan to message people who never contacted you. WhatsApp’s policy only allows messages to people who have opted in.',
    why: 'WhatsApp can limit or remove access for services that message many people without permission, and blocks and reports reduce how many people a business can message. A link or QR works the other way round: the customer starts the chat.',
    sources: [SRC.policy, SRC.clickToChat],
    steps: {
      default: [
        'Use your link and QR only where the customer chooses to tap or scan: website, Instagram bio, ads, shop, bill, visiting card.',
        'For people who gave you their number, say how you will use it when you collect it (a form line such as "We will reply on WhatsApp") and keep that proof.',
        'Do not buy lists or copy numbers from directories, groups or Google Maps.',
        'Stop messaging anyone who asks you to stop, or blocks you.',
        'Read the WhatsApp Business Messaging Policy once before any campaign.',
      ],
    },
    prompt: {
      role: 'a WhatsApp Business compliance adviser for small businesses in India',
      task: 'I wanted to message people on WhatsApp who never contacted {businessName} ({businessType}, {city}). Explain, using the WhatsApp Business Messaging Policy, why that is risky, and give me 5 allowed ways to get more people to start a chat with me instead (QR placements, website button, ads that open WhatsApp, Instagram bio, Google profile).',
      constraints: ['Do not suggest workarounds, scraping, bought lists or numbers from other tools.', ...SAFE_RULES],
      output: ['A one-page "how we use WhatsApp" rule sheet for my staff.'],
      verify: 'after a week, check that every chat on your phone started with the customer or has a saved opt-in.',
    },
  },
];
