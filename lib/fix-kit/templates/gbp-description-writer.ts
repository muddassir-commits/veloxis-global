// Fix Kit templates for the Google Business Profile Description Writer (/tools/gbp-description-writer).
// One template per problem id (see lib/tools/gbp-description.ts). Sources are official Google pages only.
// Rules verified 9 Dec 2026 on Google's "Edit your Business Profile" page: up to 750 characters; no URLs or HTML code;
// focus on details about the business instead of promotions, prices or sales. Anything else is labelled as our tip.
// Variables: {url} {host} {platform} {businessType} {businessName} {city} {date} {found} {limit} {front}
import type { FixSource, FixTemplate } from '../types';

const SRC = {
  edit: { label: 'Google Business Profile Help: Edit your Business Profile information (description: up to 750 characters, no URLs, details instead of promotions, prices or sales)', url: 'https://support.google.com/business/answer/3039617' },
  guidelines: { label: 'Google Business Profile Help: Guidelines for representing your business on Google', url: 'https://support.google.com/business/answer/3038177' },
  maps: { label: 'Maps User Generated Content Policy: Prohibited & restricted content', url: 'https://support.google.com/contributionpolicy/answer/7400114' },
  complete: { label: 'Google Business Profile Help: Complete your Business Profile on Google', url: 'https://support.google.com/business/answer/10515606' },
} satisfies Record<string, FixSource>;

const OPEN_DESC = 'On a computer: search Google for your business name while signed in with the Google account that manages {businessName}, then select Edit profile > Business information > Description. On the phone: open Google Maps, tap your profile picture > Your Business Profile > Edit profile > Business information > Description (or About).';

const SAVE = 'Select Save. Google may review the change, so check later that the new text is showing on your profile. If the field is missing or the menu names look different, Google may have moved them: use the search box in Business Profile help.';

export const gbpDescriptionTemplates: FixTemplate[] = [
  {
    id: 'no-description',
    title: { fail: 'No Business Profile description' },
    problem: '{found}. People who open your profile do not read a plain summary of what you do and where.',
    why: 'Google\'s help page lets you add a description of up to 750 characters and suggests covering what you offer, what makes you special and how long you have been in business. An empty description is a missed chance to say it in your own words. We do not claim a description changes your ranking; it is what a customer reads.',
    sources: [SRC.edit, SRC.complete],
    steps: {
      default: [
        'Pick the version you like best from this tool (warm, professional or short) and read it once. Change anything that is not true for your business.',
        OPEN_DESC,
        'Paste the text into the Description box. Keep an eye on the counter: the limit is 750 characters.',
        'Check there is no website address, phone number, price or offer in the text.',
        SAVE,
      ],
    },
    prompt: {
      role: 'a local marketing writer who writes honest Google Business Profile descriptions for small businesses in India',
      task: 'Write my Business Profile description in 3 versions (friendly, professional, short), using only the facts in the context above. Then tell me which version suits my kind of business and why.',
      constraints: [
        'Each version at most {limit} characters (Google\'s limit); show the character count of each.',
        'Put what we are, what we offer and where in the first {front} characters (a readability tip, not a Google rule).',
        'No URLs or HTML code, and focus on details about the business instead of promotions, prices or sales (Google\'s rule). Also no phone numbers or e-mails, no ALL CAPS, no keyword stuffing.',
        'Mention only services and facts I gave you. Do not invent years, awards, ratings or customer names.',
      ],
      output: ['Three versions, each ready to paste, with its character count and one line on who it suits.'],
      verify: 'open your profile in Google Search or Maps and read the About section, then check the text matches what you pasted and fits your business.',
    },
  },
  {
    id: 'too-long',
    title: { fail: 'Description is over Google\'s 750-character limit' },
    problem: '{found}.',
    why: 'Google\'s help page says: do not exceed 750 characters in the description field. Text over the limit cannot be saved as it is, and the start of a long text is what most people read anyway.',
    sources: [SRC.edit],
    steps: {
      default: [
        'Count your characters: spaces and punctuation count too. The tool\'s counter shows the number for every version it writes.',
        'Cut the least important sentences first: long lists of services, repeated words, and anything that is not about what you do and where.',
        'Keep what you are, what you offer and your city in the first sentences.',
        OPEN_DESC,
        'Paste the shorter text and check it is 750 characters or less.',
        SAVE,
      ],
    },
    prompt: {
      role: 'an editor who shortens Google Business Profile descriptions without losing the important facts',
      task: 'Shorten my current description (in the context above) to at most {limit} characters. Keep what the business is, what it offers and where, and remove repetition and filler. Give me two versions: one around {limit} characters and one around 400.',
      constraints: [
        'Count the characters of each version and show the count.',
        'Keep my facts only; do not add anything new, and do not add promotions, prices, offers, URLs or phone numbers.',
        'Keep the language I wrote in.',
      ],
      output: ['Two versions, each ready to paste, with its character count and a list of what you removed.'],
      verify: 'paste the new text into Business information > Description and check Google accepts it with the counter at 750 or less.',
    },
  },
  {
    id: 'link-or-html',
    title: { fail: 'Link or HTML in the description' },
    problem: '{found}.',
    why: 'Google\'s help page says: do not include URLs or HTML code in the description. Your website already has its own field on the profile, so the link belongs there.',
    sources: [SRC.edit, SRC.guidelines],
    steps: {
      default: [
        'Find every web address, website name (like name.com) and tag (like <b>) in your description and delete it.',
        'Say in words what a customer will find with you instead, for example the services you offer.',
        'Put your website in the right field: Edit profile > Business information > Website.',
        OPEN_DESC,
        SAVE,
      ],
    },
    prompt: {
      role: 'an editor who cleans Google Business Profile descriptions so they follow Google\'s description rules',
      task: 'Rewrite my current description (in the context above) without any URL, website name or HTML code. Keep the meaning and the facts, and keep it at most {limit} characters.',
      constraints: [
        'No URLs, domain names, HTML tags, phone numbers or e-mail addresses in the text.',
        'Do not add facts I did not give you.',
        'Show the character count of the result.',
      ],
      output: ['The cleaned description, ready to paste, plus a list of what you removed.'],
      verify: 'read your saved description on Google Search or Maps and check there is no link or code in it.',
    },
  },
  {
    id: 'promo-price',
    title: { fail: 'Promotion, price or sale words in the description' },
    problem: '{found}.',
    why: 'Google\'s help page says to focus primarily on details about your business instead of details about promotions, prices or sales. Offers change; the description should still be true next month. Real offers can go in Offer posts, which have start and end dates.',
    sources: [SRC.edit, SRC.guidelines],
    steps: {
      default: [
        'Remove discounts, offers, coupon codes, "free", "cheapest", prices and rupee amounts from the description.',
        'Write what is true all year: what you do, who you help, where, and what makes you different.',
        'If you have a real offer, post it as an Offer post instead: Business Profile > Posts > Add post > Offer, with a title and start and end dates. Our free GBP Post Writer can draft it.',
        OPEN_DESC,
        SAVE,
      ],
    },
    prompt: {
      role: 'a local marketing editor who removes promotions and prices from Google Business Profile descriptions',
      task: 'Rewrite my current description (in the context above) so it describes the business and not any promotion, price or sale. Keep every true fact about what we do and where. Then write one short Offer-post text for the promotion you removed, so I can post it separately.',
      constraints: [
        'The description: at most {limit} characters, no prices, discounts, offers, coupons or the word "free".',
        'The Offer post text: under 300 characters, with no phone number or link, and a reminder that Google needs a title and start and end dates.',
        'Do not invent any discount, price or date.',
      ],
      output: ['The clean description with its character count.', 'The Offer-post draft, with a list of the dates I must fill in.'],
      verify: 'read the saved description on your profile and check there is no price or offer in it; check the Offer post shows start and end dates.',
    },
  },
  {
    id: 'contact-in-text',
    title: { warn: 'Phone number or e-mail in the description' },
    problem: '{found}.',
    why: 'This is our tip, not a rule on Google\'s description page: your profile already has a phone field, a website field and buttons for contact, so a number typed into the description adds little and goes out of date when you change it.',
    sources: [SRC.edit, SRC.guidelines],
    steps: {
      default: [
        'Delete the phone number or e-mail from the description text.',
        'Check the number in the right place: Edit profile > Business information > Phone number.',
        OPEN_DESC,
        'End the description with a plain line such as "Get in touch through this profile."',
        SAVE,
      ],
    },
    prompt: {
      role: 'a local marketing editor for Google Business Profile descriptions',
      task: 'Rewrite my current description (in the context above) without any phone number or e-mail address, and end it with a plain line that points people to the profile to get in touch. Keep it at most {limit} characters.',
      constraints: ['No phone numbers, e-mails, URLs or HTML.', 'Keep my facts only.', 'Show the character count.'],
      output: ['The new description, ready to paste, with its character count.'],
      verify: 'open your profile and check the phone number shows in the phone field and not inside the description.',
    },
  },
  {
    id: 'shouting-caps',
    title: { warn: 'ALL CAPS text in the description' },
    problem: '{found}.',
    why: 'This is our readability tip: text in capitals is hard to read and looks like shouting. Google\'s Maps content policy also rules out misleading or low-quality content, so a plain, calm description is the safer choice.',
    sources: [SRC.edit, SRC.maps],
    steps: {
      default: [
        'Rewrite capitalised words in normal sentence case. Keep capitals only for names and short abbreviations such as GST.',
        OPEN_DESC,
        'Paste the corrected text and read it once aloud to check it sounds like a person talking.',
        SAVE,
      ],
    },
    prompt: {
      role: 'a copy editor for Google Business Profile descriptions',
      task: 'Rewrite my current description (in the context above) in normal sentence case, keeping every fact and the same meaning, at most {limit} characters.',
      constraints: ['No ALL CAPS words except short abbreviations.', 'No promotions, prices, URLs, phone numbers or HTML.', 'Do not add facts.'],
      output: ['The corrected description with its character count.'],
      verify: 'read the saved description on your profile and check no word is in capitals except names and abbreviations.',
    },
  },
  {
    id: 'risky-claims',
    title: { warn: 'Risky claim words in the description' },
    problem: '{found}.',
    why: 'Words like "guaranteed", "100%", "cure" or "best in the city" are claims you must be able to prove. Google\'s Maps content policy prohibits deceptive and misleading content, and for clinics and other regulated businesses your own professional rules also apply. This is a risk to check, not a statement that Google will reject it.',
    sources: [SRC.maps, SRC.guidelines, SRC.edit],
    steps: {
      default: [
        'Find each claim word in your description.',
        'Ask: can I show proof today? If not, replace it with a plain fact, for example what a visit includes or how the process works.',
        'Clinic or health business: never promise results, never mention patients, and follow your medical council\'s rules on advertising.',
        OPEN_DESC,
        SAVE,
      ],
    },
    prompt: {
      role: 'a compliance-minded editor who checks Google Business Profile descriptions',
      task: 'Check my current description (in the context above) for claims that are exaggerated, unprovable or misleading. Rewrite each as a plain fact, and tell me what you changed and why.',
      constraints: [
        'Keep the description at most {limit} characters.',
        'Do not add facts I did not give you. If a claim cannot be proved, replace it with a plain description of what the customer gets.',
        'If my business is healthcare: no promises of results and remind me to check my medical council\'s rules.',
        'Say clearly when something is a risk to check with a lawyer or my professional body rather than a Google rule.',
      ],
      output: ['A table: original phrase, problem, safe rewrite.', 'The full rewritten description with its character count.'],
      verify: 'read the saved description on your profile and check every claim in it is something you can prove.',
    },
  },
  {
    id: 'keyword-stuffing',
    title: { warn: 'Repeated keywords in the description' },
    problem: '{found}.',
    why: 'This is our readability tip. A description that repeats the same words reads badly to customers. Google\'s category guidance also says not to use categories solely as keywords, so the same spirit applies: describe the business honestly in normal sentences.',
    sources: [SRC.edit, SRC.guidelines],
    steps: {
      default: [
        'Read the description aloud. Wherever a word or phrase repeats, keep it once.',
        'Replace lists of keywords with two or three real sentences: what you are, what you offer and where.',
        'Use the city name once or twice, where it sounds natural.',
        OPEN_DESC,
        SAVE,
      ],
    },
    prompt: {
      role: 'a copy editor who turns keyword-stuffed Google Business Profile descriptions into natural text',
      task: 'Rewrite my current description (in the context above) as natural sentences. Keep each service once, the city at most twice, and every true fact. Keep it at most {limit} characters.',
      constraints: ['No repeated phrases, no lists of keywords, no ALL CAPS.', 'No promotions, prices, URLs or phone numbers.', 'Do not add facts.'],
      output: ['The natural version with its character count and a list of the repeats you removed.'],
      verify: 'read the saved description aloud on your profile; it should sound like a person describing the business.',
    },
  },
  {
    id: 'missing-city-services',
    title: { warn: 'Services or city missing from the description' },
    problem: '{found}.',
    why: 'Google\'s help page suggests the description covers what you offer. People searching on a phone want to know quickly what you do and where; if the text does not say it, they have to guess.',
    sources: [SRC.edit, SRC.complete],
    steps: {
      default: [
        'Write one sentence that says what you are and where: "{businessName} is a ... in {city}."',
        'Add one sentence listing your main services, using the words your customers use.',
        'Put these two sentences at the start: many people read only the first lines.',
        OPEN_DESC,
        SAVE,
      ],
    },
    prompt: {
      role: 'a local marketing writer for Google Business Profile descriptions',
      task: 'Rewrite my current description (in the context above) so the first two sentences say what the business is, where it is and its main services, then keep the rest of my facts. Keep it at most {limit} characters.',
      constraints: ['Mention the city naturally once or twice.', 'Use only the services I listed.', 'No promotions, prices, URLs or phone numbers.'],
      output: ['The rewritten description with its character count.'],
      verify: 'open your profile and check that the first lines of the About section say what you do and where.',
    },
  },
  {
    id: 'too-thin',
    title: { warn: 'Description is very short' },
    problem: '{found}.',
    why: 'Google\'s help page suggests covering what you offer, what makes you special and how long you have been in business. A very short description leaves most of that unsaid.',
    sources: [SRC.edit, SRC.complete],
    steps: {
      default: [
        'List three plain facts: what you offer, who you help and where, and one true thing that makes you different. Add how many years you have been in business only if you know it.',
        'Use this tool with those facts and pick a version.',
        OPEN_DESC,
        'Paste, check the counter (750 maximum) and read it once for anything untrue.',
        SAVE,
      ],
    },
    prompt: {
      role: 'a local marketing writer for Google Business Profile descriptions',
      task: 'Expand my current short description (in the context above) into a fuller description of 400 to 700 characters using only the facts I gave you: what we offer, where, who we help, what makes us different, years in business if given, and languages spoken.',
      constraints: [
        'At most {limit} characters; show the count.',
        'No promotions, prices, URLs, phone numbers or HTML, and no invented facts.',
        'If a fact is missing, ask me first.',
      ],
      output: ['The expanded description, ready to paste, with its character count.'],
      verify: 'read the saved description on your profile and check it says what you offer and where within the first {front} characters.',
    },
  },
];
