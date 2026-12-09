// Fix Kit templates for the WhatsApp Follow-up Message Writer (/tools/whatsapp-followup-writer).
// One template per issue id (see lib/tools/wa-followup.ts). Sources are official WhatsApp / Meta pages only (checked 9 Dec 2026).
// Variables: {url} {platform} {businessName} {businessType} {city} {service} {tone} {staff} {nextStep} {date} {found}
import type { FixSource, FixTemplate } from '../types';

const SRC = {
  policy: { label: 'WhatsApp Business Messaging Policy', url: 'https://business.whatsapp.com/policy' },
  serviceWindow: { label: 'Meta for Developers: Service messages (24-hour customer service window)', url: 'https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages' },
  pricing: { label: 'Meta for Developers: Pricing on the WhatsApp Business Platform', url: 'https://developers.facebook.com/docs/whatsapp/pricing' },
  greeting: { label: 'WhatsApp Business Help: How to use greeting messages', url: 'https://faq.whatsapp.com/501866148528310' },
  away: { label: 'WhatsApp Business Help: How to use away messages', url: 'https://faq.whatsapp.com/2565868990219715' },
  aboutBusiness: { label: 'WhatsApp Help Center: About WhatsApp Business (quick replies, labels, greeting and away messages)', url: 'https://faq.whatsapp.com/641572844337957' },
  move: { label: 'WhatsApp Help Center: How to move your WhatsApp Messenger account to the WhatsApp Business app', url: 'https://faq.whatsapp.com/3059780464322392' },
} satisfies Record<string, FixSource>;

const SAFE_RULES = [
  'Follow the WhatsApp Business Messaging Policy: only message people who contacted me or agreed to hear from me. Never suggest bulk cold messages, bought lists or scraped numbers.',
  'Stop messaging a person at once when they say no, stop or not interested, or block me. The day 7 message is the last one.',
  'Never ask for OTPs, passwords, card numbers, UPI PINs or Aadhaar numbers on WhatsApp.',
  'Do not invent prices, offers, results or reply-rate numbers. Use [square brackets] for anything I must fill in.',
];

export const whatsappFollowupTemplates: FixTemplate[] = [
  {
    id: 'no-permission',
    title: 'Do not follow up people who never contacted you',
    problem: 'You plan to message people who did not contact you and did not agree to hear from you. {found}',
    why: 'WhatsApp’s policy only allows messages to people who gave you their number and agreed to hear from you. Messaging a list that never asked for it can get your account limited or removed, and blocks and reports make it worse.',
    sources: [SRC.policy],
    steps: {
      default: [
        'Use these follow-ups only for people who sent an enquiry, messaged you, called you or visited you, or who ticked a clear “contact me on WhatsApp” box.',
        'Add one line to every form: “We will reply on WhatsApp.” Keep the form entry or chat as your proof.',
        'Delete bought or copied lists. Do not copy numbers from directories, groups or Google Maps.',
        'To get more people to start a chat, put a WhatsApp link or QR where they choose to tap or scan (use our free WhatsApp Link and QR tool).',
        'Read the WhatsApp Business Messaging Policy once, then write down the rule for your staff.',
      ],
    },
    prompt: {
      role: 'a WhatsApp Business compliance adviser for small businesses in India',
      task: 'I wanted to message people on WhatsApp who never contacted {businessName} ({businessType}, {city}). Using the WhatsApp Business Messaging Policy, explain why that is risky, then give me 5 allowed ways to get people in my area to start a chat or agree to WhatsApp messages (form checkbox, click-to-chat link and QR, ads that open WhatsApp, Instagram bio, Google profile). Finish with a one-page “how we use WhatsApp” rule sheet for my staff.',
      constraints: ['Do not suggest workarounds, scraping, bought lists or numbers from other tools.', ...SAFE_RULES],
      output: ['The 5 allowed ways, each with one sentence of wording I can use on a form or sign.', 'The one-page rule sheet.'],
      verify: 'after a week, check that every chat you follow up started with the customer or has a saved opt-in.',
    },
  },
  {
    id: 'personal-number',
    title: 'Use the WhatsApp Business app, not a personal number',
    problem: 'You follow up from a normal WhatsApp account on a personal number. {found}',
    why: 'Quick replies, labels, a greeting message and an away message are tools in the WhatsApp Business app. On a personal number you type every follow-up by hand and customers see a bare number instead of your business name.',
    sources: [SRC.aboutBusiness, SRC.move],
    steps: {
      default: [
        'Best: use a separate SIM for the business and install “WhatsApp Business” (the green app with a “B”) on it.',
        'To keep the same number, follow WhatsApp’s “move your account to WhatsApp Business” steps. Back up your chats first. One number cannot be in both apps at once.',
        'Fill in the business profile: name, category, description, address or city, website and hours.',
        'Come back here and save the follow-ups as quick replies (see the quick replies fix).',
      ],
    },
    prompt: {
      role: 'a WhatsApp Business adviser for small businesses in India',
      task: 'I follow up {service} enquiries for {businessName} ({businessType}, {city}) from a personal WhatsApp number. Compare a separate business SIM with moving this number to the WhatsApp Business app, recommend one for my kind of business, and give me a migration checklist (backup, move, profile, who answers, hours) plus a 6-line profile text I can paste.',
      constraints: ['Explain the risk of losing chats and how to avoid it.', ...SAFE_RULES],
      verify: 'message the business number from another phone; the business name and description show on the chat screen.',
    },
  },
  {
    id: 'no-greeting',
    title: 'Set a greeting and an away message',
    problem: 'Without a greeting or away message, a new enquiry waits in silence until you see the chat. {found}',
    why: 'Your day 0 follow-up should reach people within minutes, but you cannot always type that fast. A greeting says hello and what to send next; an away message says when you will reply. Both are free in the WhatsApp Business app.',
    sources: [SRC.greeting, SRC.away],
    steps: {
      default: [
        'Open the WhatsApp Business app. Tap the three dots (Android) or Settings (iPhone), then “Business tools”.',
        'Tap “Greeting message”, switch it on, edit the text and choose who gets it. Save.',
        'Go back and tap “Away message”. Switch it on, write when you will reply and choose a schedule (always, custom time, or outside business hours).',
        'Keep both under three lines. End the greeting with one question, such as “What do you need today?”',
        'Test: send “Hi” from another phone, once during and once outside your hours.',
      ],
    },
    prompt: {
      role: 'a WhatsApp Business customer-reply specialist for small businesses in India',
      task: 'Write a greeting message and an away message for {businessName} ({businessType}, {city}) in {tone} style, to work together with the follow-up sequence in my context. The greeting should welcome the person and ask what they need about {service}. The away message should say when we will reply and give one next step. Ask me for my opening hours before you write.',
      constraints: ['Each message under 300 characters.', 'Do not promise a reply time I did not give.', ...SAFE_RULES],
      output: ['Both messages, each with its character count.', 'A second version of each in English and in Hinglish.'],
      verify: 'send “Hi” from another phone, during and outside your hours, and check the right message comes back.',
    },
  },
  {
    id: 'window-24h',
    title: 'Know the 24-hour window before you automate follow-ups',
    problem: 'Your follow-ups go out through the WhatsApp Business Platform. {found}',
    why: 'On the Business Platform you can send free-form messages only inside a 24-hour customer service window that starts when the customer messages you. After that, you need an approved message template. Day 1, 3 and 7 follow-ups usually fall outside the window.',
    sources: [SRC.serviceWindow, SRC.pricing, SRC.policy],
    steps: {
      default: [
        'Ask your tool or agency one question: “Which of my follow-ups go out as approved templates, and which go inside the 24-hour window?”',
        'Treat the day 0 message as the only free-form one, if the customer messaged you in the last 24 hours. Plan day 1, day 3 and day 7 as template messages.',
        'In Meta’s documentation, read the service messages page for the exact window rule and the pricing page for how template messages are charged.',
        'Make sure each template has a clear opt-out line (for example “Reply STOP to stop messages”) and that stopped people are removed from the sequence.',
        'Submit the templates for approval before you start. Do not copy a day 7 message that looks like an advert.',
      ],
    },
    prompt: {
      role: 'a WhatsApp Business Platform specialist who explains templates to small business owners in India',
      task: 'I want to run the follow-up sequence in my context for {businessName} ({businessType}, {city}) through the WhatsApp Business Platform. Explain the 24-hour customer service window in plain words, say which of my messages can be sent free-form and which need an approved template, then rewrite the day 1, day 3 and day 7 messages as template drafts with numbered variable placeholders in the style Meta template messages use (for the customer name and the service) and an opt-out line. Tell me what to ask my provider.',
      constraints: ['Base the window rule on Meta’s “Service messages” documentation and say that rules and prices can change.', 'Do not quote prices: tell me where to look them up.', ...SAFE_RULES],
      output: ['A table: message, free-form or template, why.', 'The 3 template drafts.', 'Five questions to ask my provider.'],
      verify: 'send each template to your own test number and check the placeholders fill in correctly.',
    },
  },
  {
    id: 'quick-replies',
    title: 'Save your follow-ups as quick replies',
    problem: 'Typing or pasting each follow-up by hand makes the day 0 reply slow. {found}',
    why: 'Quick replies are a WhatsApp Business app feature: you type a shortcut such as /hello and the saved message appears. The first reply is the one that should go out within minutes, so it should take seconds.',
    sources: [SRC.aboutBusiness],
    steps: {
      default: [
        'Open the WhatsApp Business app. Tap the three dots (Android) or Settings (iPhone), then “Business tools”, then “Quick replies”.',
        'Tap “Add” (the + button). Paste one message from this tool in the message box.',
        'Type a shortcut that starts with / (for example /hello, /price, /followup) and save.',
        'Replace every [square bracket] such as [your address] or [paste your Google review link] with your real details before you save.',
        'Repeat for the follow-ups and the quick replies pack. Then, in any chat, type / and tap the reply you want.',
        'Always change [Name] to the person’s name before you send.',
      ],
    },
    prompt: {
      role: 'a WhatsApp Business quick-reply writer for small businesses in India',
      task: 'Rewrite the follow-up messages in my context so they sound like me ({staff}, {businessName}) and not like a template, keeping the same meaning and the same length. Then add 3 replies for the most common objections for {service} in {businessType} businesses (too expensive, need to think, comparing others), each with a shortcut name that starts with /. Ask me 3 questions about how I talk to customers before you write.',
      constraints: ['Keep each message under 300 characters.', 'Keep every [square bracket] placeholder exactly as it is.', 'Write in {tone} style.', ...SAFE_RULES],
      output: ['The rewritten messages, each with a shortcut and a character count.', 'The 3 objection replies.'],
      verify: 'type each shortcut in a chat with your own second number and check the saved text appears.',
    },
  },
  {
    id: 'labels',
    title: 'Use labels to see who needs a follow-up',
    problem: 'A sequence only works if you know who is on which day. {found}',
    why: 'Labels are a WhatsApp Business app feature. A few labels on each chat show you at a glance who is new, who is waiting for a follow-up and who is booked, so nobody is forgotten and nobody is messaged twice.',
    sources: [SRC.aboutBusiness],
    steps: {
      default: [
        'Open the WhatsApp Business app and open a chat. Tap the three dots, then “Label chat” (on iPhone: tap the chat name, then Labels).',
        'Create these labels: New lead, Follow-up 1, Follow-up 2, Booked, Done, Do not message.',
        'Label every new enquiry “New lead” when you send the day 0 message. Move it to “Follow-up 1” on day 1, and so on.',
        'When someone says no or stop, label the chat “Do not message” and never send another follow-up.',
        'Each morning, open Labels and tap “Follow-up 1” and “Follow-up 2” to see who is due.',
      ],
    },
    prompt: {
      role: 'a small business operations coach who sets up simple WhatsApp Business routines',
      task: 'Design a 10-minute daily follow-up routine for {businessName} ({businessType}, {city}) using only WhatsApp Business app labels and quick replies. Use the sequence in my context (day 0, 1, 3, 7). Give me the label names and colours, what moves a chat from one label to the next, what I do when a person replies, books or says no, and a weekly 5-minute check. Ask me how many new enquiries I get on a normal day first.',
      constraints: ['Use only features that exist in the WhatsApp Business app.', 'Do not invent conversion numbers or targets.', ...SAFE_RULES],
      output: ['A label table: label, meaning, when to apply, next action.', 'A morning checklist of 5 lines.'],
      verify: 'after one week, count the chats in each label and check that none has waited more than a day without an action.',
    },
  },
  {
    id: 'no-staff-name',
    title: 'Sign the messages with a real name',
    problem: 'The messages are not signed with a person’s name. {found}',
    why: 'A follow-up from “our team” reads like a broadcast. A message signed by a named person from a named business reads like a person who is helping. It also helps the customer remember who they spoke to.',
    sources: [SRC.aboutBusiness],
    steps: {
      default: [
        'Pick the person who will reply on WhatsApp and type their first name in the “Your name or staff name” box above.',
        'Press “Write my messages” again. The name appears in the first message and the sign-off.',
        'If several people reply, keep one saved quick reply per person, or sign with the business name only.',
        'Check the name in your WhatsApp Business profile matches the business name customers know.',
      ],
    },
    prompt: {
      role: 'a customer-communication writer for small businesses in India',
      task: 'Rewrite the day 0 and day 1 messages in my context for {businessName} ({businessType}, {city}), signed by a named person ({staff}), so they sound warm and personal, in {tone} style. Give 2 versions of each: one shorter, one with a short question that invites a reply about {service}.',
      constraints: ['Each message under 300 characters.', 'Keep [Name] as a placeholder.', ...SAFE_RULES],
      output: ['4 messages, each with its character count.'],
      verify: 'read each message aloud: it should sound like something you would say to a customer standing in front of you.',
    },
  },
];
