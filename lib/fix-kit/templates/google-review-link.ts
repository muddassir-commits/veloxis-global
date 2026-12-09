// Fix Kit templates for the Google Review Link and QR tool (/tools/google-review-link).
// One template per issue id (see lib/tools/review-link.ts). Sources are official Google pages only (checked 9 Dec 2026).
// Variables: {url} (website) {platform} {businessName} {businessType} {city} {link} {linkKind} {date} {found}
import type { FixSource, FixTemplate } from '../types';

const SRC = {
  getReviews: { label: 'Google Business Profile Help: Create a Google link or QR code to request reviews', url: 'https://support.google.com/business/answer/16816815' },
  reviewTips: { label: 'Google Business Profile Help: Tips to get more Google reviews', url: 'https://support.google.com/business/answer/7035772' },
  policy: { label: 'Google Maps user contributed content policy: Fake engagement', url: 'https://support.google.com/contributionpolicy/answer/7400114' },
  verify: { label: 'Google Business Profile Help: Verify your business on Google', url: 'https://support.google.com/business/answer/7107242' },
  placeId: { label: 'Google Maps Platform: Place IDs (with the official Place ID Finder)', url: 'https://developers.google.com/maps/documentation/places/web-service/place-id' },
  reply: { label: 'Google Business Profile Help: Read and reply to reviews', url: 'https://support.google.com/business/answer/3474050' },
} satisfies Record<string, FixSource>;

const POLICY_RULES = [
  'Every message you write for me must follow Google’s fake engagement policy: no reward of any kind (no discount, gift, cashback, lucky draw, free service) for a review; never ask for a star rating or tell people what to write; send the same request to every customer, never only to happy ones; never ask staff, family or myself to review; no pressure to write the review on the premises.',
];

export const reviewLinkTemplates: FixTemplate[] = [
  {
    id: 'no-link',
    title: 'You do not have your Google review link yet',
    problem: 'Without the direct link, customers have to search for you, find your listing and look for the review button. Many give up.',
    why: 'Google’s own help says the easiest way to get reviews is to share a link or QR code that opens your review form directly. The link is free and takes a minute to copy once your profile is set up.',
    sources: [SRC.getReviews, SRC.reviewTips, SRC.verify],
    steps: {
      default: [
        'On a computer, sign in to the Google account that manages your Business Profile and go to business.google.com (or search your business name on Google: your management panel shows above the results).',
        'Click "Read reviews", then "Get more reviews" (on some screens it is called "Ask for reviews").',
        'Click "Copy" to copy the review link. To save the QR code, right-click it and choose "Save image as". Google says the QR code can only be made in a computer browser.',
        'Paste the link into Step 2 of this tool and press "Build my review kit".',
        'No "Get more reviews" button? Your profile may not be verified or you may be signed in with the wrong account. Check the steps in Google’s verification help page.',
        'Still stuck? Find your Place ID with Google’s official Place ID Finder and paste it in the "I have a Place ID" tab (fallback link: test it once).',
      ],
    },
    prompt: {
      role: 'a Google Business Profile specialist who helps small businesses in India',
      task: 'Help me get the official Google review link for {businessName} in {city}. Walk me through finding "Read reviews > Get more reviews" (or "Ask for reviews") on a computer and on my phone, and tell me what to check if the option is missing (wrong Google account, profile not verified, profile suspended, duplicate profile).',
      constraints: ['Use only official Google Business Profile features; if a menu name may have changed, say what to look for instead.', ...POLICY_RULES],
      output: ['A 3-line checklist I can stick near my computer to find the link again later.'],
      verify: 'open the copied link on a phone signed in to a different Google account; the "write a review" box for {businessName} must open.',
    },
  },
  {
    id: 'link-invalid',
    title: 'The link you pasted is not a working Google review link',
    problem: 'The tool only accepts official Google links (g.page/r/…, search.google.com/local/writereview…, or a Google Maps link). What you pasted is not one of them, or it is incomplete.',
    why: 'A broken or wrong link on a printed card or in hundreds of WhatsApp messages means every customer who tries hits an error page, and you only find out after the cards are printed.',
    sources: [SRC.getReviews, SRC.placeId],
    steps: {
      default: [
        'Go back to your Business Profile on a computer: business.google.com > Read reviews > Get more reviews.',
        'Use the "Copy" button. Do not select the link by hand: it is easy to miss the last letters.',
        'Paste it into a note first and check it starts with https:// and has no spaces.',
        'Paste it into Step 2 of this tool again.',
        'If you only have a Maps or share link, use Google’s Place ID Finder to get your Place ID and use the "I have a Place ID" tab.',
      ],
    },
    prompt: {
      role: 'a Google Business Profile specialist',
      task: 'The link I tried to use for Google reviews did not work: {found}. Explain in simple words what kind of link it is, why it does not open the review box, and the exact clicks to copy the correct review link for {businessName}.',
      constraints: ['Never ask me for my Google password.', ...POLICY_RULES],
      verify: 'open the new link on a phone signed in to a different Google account and confirm the review box for {businessName} opens.',
    },
  },
  {
    id: 'not-review-link',
    title: 'Your link opens your listing, not the review box',
    problem: 'This is a share link for your Google listing. Customers land on your profile and must find "Write a review" themselves.',
    why: 'Every extra tap loses people, and on a phone the review button can be several swipes away. The link from "Get more reviews" opens the review box directly, which is what Google suggests sharing.',
    sources: [SRC.getReviews, SRC.reviewTips],
    steps: {
      default: [
        'On a computer, open business.google.com and sign in with the account that manages your profile.',
        'Click "Read reviews", then "Get more reviews", then "Copy".',
        'Paste the new link in Step 2 of this tool and build your kit again. The QR code and messages update by themselves.',
        'Replace the old link anywhere you used it: WhatsApp quick replies, email signature, website, printed cards.',
      ],
    },
    prompt: {
      role: 'a Google Business Profile specialist',
      task: 'I have been sharing this link for Google reviews: {link} ({linkKind}). Explain the difference between a listing share link and a direct review link, show me how to get the direct review link for {businessName}, and list every place where I should replace the old link (WhatsApp Business quick replies and greeting, email signature, website footer, bills, printed cards).',
      constraints: POLICY_RULES,
      verify: 'scan the new QR code with a phone; the "write a review" box must open, not just the listing.',
    },
  },
  {
    id: 'placeid-fallback',
    title: 'Your link is built from a Place ID: test it before printing',
    problem: 'Links of the form search.google.com/local/writereview?placeid=… are widely used, but Google no longer documents them in its help pages.',
    why: 'An undocumented link can stop working without notice. Printed cards and table tents last for months, so the safest link to print is the one Google gives you under "Get more reviews".',
    sources: [SRC.placeId, SRC.getReviews],
    steps: {
      default: [
        'Tap the link on your phone now, signed in to a Google account that is not the business account. The review box for {businessName} must open.',
        'Check the name and address at the top of the review box. If it is a different business, the Place ID is wrong: search your exact business name in Google’s Place ID Finder again.',
        'When you can, replace it with the official link: business.google.com > Read reviews > Get more reviews > Copy.',
        'Before printing a batch of cards, scan one printed test copy with two different phones.',
      ],
    },
    prompt: {
      role: 'a Google Business Profile specialist',
      task: 'I built my Google review link from my Place ID: {link}. Help me test it properly on Android and iPhone, explain how to confirm the Place ID belongs to {businessName} in {city} (not a similar business nearby), and show me how to switch to the official "Get more reviews" link.',
      constraints: POLICY_RULES,
      verify: 'open the link on two different phones; both must show the review box for {businessName}.',
    },
  },
  {
    id: 'profile-not-verified',
    title: { fail: 'Your Business Profile is not verified', warn: 'Check that your Business Profile is verified' },
    problem: { fail: 'You said your profile is not verified. Until it is, you may not be able to manage it or use all its tools.', warn: 'You are not sure if your profile is verified. Check before you print anything.' },
    why: 'Verification is how Google confirms you own the business. Owners manage their profile, reply to reviews and get the review link from the profile dashboard; Google’s verification help page explains the methods it offers.',
    sources: [SRC.verify, SRC.reply],
    steps: {
      default: [
        'Sign in to the Google account that created the profile and search your business name on Google, or go to business.google.com.',
        'If you see a "Get verified" button, click it and follow the method Google offers (phone, text, email, video or postcard: Google chooses which ones you get).',
        'For a video check, keep ready: the shop sign, the inside of your shop or office, and a proof like a bill or registration in the business name.',
        'Google sends an email when the business is verified. If the "Get verified" button comes back, the verification did not go through: follow the steps on Google’s help page.',
        'Once verified, come back and copy your review link from Read reviews > Get more reviews.',
      ],
    },
    prompt: {
      role: 'a Google Business Profile verification specialist for small businesses in India',
      task: 'Help me verify the Google Business Profile of {businessName} ({businessType}) in {city}. Ask me what verification options Google shows me, then guide me step by step for that option, including what to show on a video verification and what to do if verification fails or is pending.',
      constraints: ['Never suggest using a fake address, a virtual office or someone else’s documents.', 'If I am a service-area business with no shop, explain how to hide my address correctly.', ...POLICY_RULES],
      verify: 'after verification, the "Get verified" button is gone and "Read reviews > Get more reviews" works.',
    },
  },
  {
    id: 'gating-risk',
    title: { fail: 'Asking only happy customers breaks Google’s rules', warn: 'Decide to ask every customer, not only happy ones' },
    problem: {
      fail: 'Sending the review link only to customers who seem happy is "review gating". Google’s policy says merchants may not selectively solicit positive reviews.',
      warn: 'You have not decided who to ask. The safe rule is simple: the same request, with the same link, to every customer.',
    },
    why: 'Google can remove reviews and restrict profiles that break its fake engagement policy. You can still offer a private way to raise a problem in the same message, as long as everyone also gets the Google link.',
    sources: [SRC.policy, SRC.reviewTips],
    steps: {
      default: [
        'Pick one moment to ask, the same for everyone: after the visit, when the job is done, or at delivery.',
        'Use one of the messages from this tool for everyone. Do not first ask "How was it?" and send the link only to people who say "great".',
        'Keep the private line ("If anything was not right, reply here") in the same message, next to the Google link, never instead of it.',
        'Tell your staff the rule in one line: "Every customer gets the same message." Do not give staff a target number of reviews: Google lists that as a problem.',
        'Reply to every review, good or bad, politely. Google’s help page on replying has the rules.',
      ],
    },
    prompt: {
      role: 'a Google review policy expert and customer experience consultant for small businesses',
      task: 'Design a review-request routine for {businessName} ({businessType}, {city}) that asks every customer the same way, at the right moment for my kind of business, through WhatsApp, SMS or email. Include how my staff should do it each day and how to handle unhappy customers privately without stopping them from reviewing.',
      constraints: ['No review gating: never filter who gets the Google link by how happy they are.', 'Do not set review targets for staff.', ...POLICY_RULES],
      output: ['A one-page staff rule sheet in simple English and Hinglish.'],
      verify: 'look at your sent messages for one week: every customer of that week got the same request with the link.',
    },
  },
  {
    id: 'incentive-risk',
    title: 'Offering anything for a review is against Google’s rules',
    problem: 'Discounts, gifts, cashback, lucky draws or free services in exchange for a review are prohibited by Google’s fake engagement policy.',
    why: 'Google can remove the reviews and restrict your profile. In some countries, paying for reviews can also break consumer law. A plain, honest request with a direct link is allowed and works without any offer.',
    sources: [SRC.policy, SRC.getReviews],
    steps: {
      default: [
        'Remove any "review us and get X" line from your counter cards, bills, WhatsApp messages and posters.',
        'Use the messages from this tool: they ask for an honest review and offer nothing in return.',
        'Keep loyalty offers separate: they must never depend on posting, changing or removing a review.',
        'Tell your staff not to promise anything for a review.',
      ],
    },
    prompt: {
      role: 'a Google review policy expert for small businesses in India',
      task: 'I was planning to offer something for Google reviews at {businessName} ({businessType}, {city}). Explain simply why that breaks Google’s policy, check my current cards and messages for anything that looks like an incentive (I will paste them), and rewrite them as compliant requests.',
      constraints: ['A loyalty or referral offer is fine only if it has nothing to do with reviews; say so clearly where the line is.', ...POLICY_RULES],
      verify: 'read every card and message once more: none mentions a reward, a star rating or "only if you are happy".',
    },
  },
];
