// Fix Kit templates for the Review Reply Writer (/tools/review-reply-writer).
// One template per problem id (see lib/tools/review-reply.ts). Sources are official Google pages only (checked 9 Dec 2026).
// Variables: {url} {host} {platform} {businessType} {businessName} {city} {contact} {date} {found} {count} {reviews} {total}
import type { FixSource, FixTemplate } from '../types';

const SRC = {
  reply: { label: 'Google Business Profile Help: Manage customer reviews (read and reply)', url: 'https://support.google.com/business/answer/3474050' },
  tips: { label: 'Google Business Profile Help: Tips to get more reviews (how to reply)', url: 'https://support.google.com/business/answer/3474122' },
  report: { label: 'Google Business Profile Help: Report inappropriate reviews on your Business Profile', url: 'https://support.google.com/business/answer/4596773' },
  tool: { label: 'Google Business Profile Help: Reviews Management Tool', url: 'https://support.google.com/business/workflow/9945796' },
  policy: { label: 'Maps User Generated Content Policy: Prohibited & restricted content', url: 'https://support.google.com/contributionpolicy/answer/7400114' },
} satisfies Record<string, FixSource>;

const OPEN_REVIEWS = 'On a computer, sign in with the Google account that manages {businessName}, search Google for your business name (or open business.google.com) and select Read reviews. On the phone: open Google Maps, tap your profile picture > Your Business Profile > Reviews.';
const REPORT_STEPS = [
  OPEN_REVIEWS,
  'Find the review ({reviews} in this tool), select the three dots next to it and choose Report review.',
  'Pick the reason that matches Google’s policy (for example spam, conflict of interest, profanity, harassment or personal information). Do not report a review only because you disagree with it: Google says only reviews that break its policies can be removed.',
  'To follow up, open the Reviews Management Tool (link above), choose your profile and check the status of your report. Google says evaluation usually takes several days.',
  'If Google decides the review stays, you can send one appeal per review from the same tool. Meanwhile post a short, calm reply so readers see your side (use a reply from this tool).',
];

export const reviewReplyTemplates: FixTemplate[] = [
  {
    id: 'negative-unanswered',
    title: { fail: 'Negative reviews with no reply', warn: 'Mixed reviews with no reply' },
    problem: '{found}. People reading your profile see the complaint and no answer from you.',
    why: 'Google asks owners to reply in a timely manner, to be professional and polite, and to apologise when appropriate. A calm reply that takes the problem offline shows future customers how you treat people when something goes wrong.',
    sources: [SRC.reply, SRC.tips, SRC.policy],
    steps: {
      default: [
        'Pick one of the three drafts from this tool for each review. Edit it so it is true: never promise something you have not checked.',
        OPEN_REVIEWS,
        'Next to the review, select Reply, paste your reply, read it once more and select Reply (or Post). Your business must be verified to reply.',
        'Google checks replies before they show. Look again later the same day; if it has not appeared, wait, do not post it twice.',
        'Then actually call or message the customer when they reach out, and fix the problem. Never offer anything in return for changing or removing the review: Google prohibits it.',
        'Set a routine: check new reviews at least twice a week and reply to every one, good and bad.',
      ],
    },
    prompt: {
      role: 'a customer experience manager who replies to negative Google reviews for small businesses',
      task: 'Write two replies for each review quoted above (one warm, one professional). Then tell me what to check inside my business before posting (the order, booking, staff on duty) and what to say if the customer contacts me.',
      constraints: [
        'Apologise for how the customer feels without admitting fault or legal liability.',
        'Never offer a discount, refund, gift or anything else in exchange for removing or changing a review, and no promotions in the reply (Google prohibits incentives).',
        'Never argue, blame or call the customer a liar. Do not repeat personal details from the review.',
        'Take the conversation offline with this contact: {contact}.',
      ],
      output: ['A short WhatsApp script for when the customer contacts me after the reply.'],
      verify: 'open your Business Profile reviews a few hours later and check that your reply shows under the review with no typos; then check the customer contacted you or you reached them.',
    },
  },
  {
    id: 'generic-replies',
    title: 'Generic or copy-paste replies',
    problem: '{found}. Readers can tell when every review gets the same “Thanks for the review”.',
    why: 'Google’s own tips ask owners to avoid sending the same “thank you” to everyone, and to keep replies short, direct and conversational. A specific reply proves a real person read the review.',
    sources: [SRC.tips, SRC.reply],
    steps: {
      default: [
        'Use this tool to make a fresh reply for each of those reviews: every draft mentions what that person actually said, and phrases rotate so no two replies match.',
        OPEN_REVIEWS,
        'Next to each review that has a generic reply, select Edit reply (or the three dots > Edit), replace the text with the new reply and save.',
        'Add a personal sign-off (your first name or initials), which Google suggests.',
        'Keep a short list of 3-4 opening lines and rotate them, so replies stay personal even when you are busy.',
      ],
    },
    prompt: {
      role: 'a local business reputation manager who writes specific, human replies to Google reviews',
      task: 'Rewrite our current replies to the reviews quoted above so each one mentions a specific detail from that review. Give two options per review and make sure no two replies start the same way.',
      constraints: ['Keep each reply under about 450 characters.', 'No promotions, offers or links in replies.'],
      output: ['A list of 6 different opening lines I can rotate in future replies.'],
      verify: 'reopen the reviews on your Business Profile and read the replies one after another: no two should start or end the same way.',
    },
  },
  {
    id: 'clinic-privacy',
    title: { fail: 'Owner reply reveals health details', warn: 'Reviews with health details: reply carefully' },
    problem: '{found}. A reply that confirms someone is a patient, or talks about their treatment, makes their health details more public.',
    why: 'Google’s tips say never to share a reviewer’s private information, and its content policy does not allow posting personal information without consent. For a clinic, even “we hope your treatment went well” confirms the person is a patient. Replies from this tool for {businessType} reviews never mention treatment, visits or conditions.',
    sources: [SRC.tips, SRC.policy, SRC.reply],
    steps: {
      default: [
        OPEN_REVIEWS,
        'For each reply that mentions a treatment, procedure, condition, test, appointment date or confirms the person was seen, select Edit reply and replace it with a privacy-safe draft from this tool (they thank the reviewer and invite them to contact you, nothing more).',
        'If the reviewer shared their own health details, do not repeat them. If they posted someone else’s details, you can report the review for personal information (three dots > Report review).',
        'Write a one-page rule for anyone who replies for the clinic: no names of conditions, no “your visit”, no “your treatment”, no records, always move the conversation to the phone or WhatsApp.',
        'If you work under a health-privacy law or a medical council code, check your replies against it; this tool gives general information, not legal advice.',
      ],
    },
    prompt: {
      role: 'a healthcare reputation manager who knows patient privacy rules for online reviews',
      task: 'Write privacy-safe replies to the reviews quoted above for my clinic. Also review our current replies (if quoted) and point out every phrase that confirms a patient relationship or a health detail.',
      constraints: [
        'Never confirm or deny that the reviewer is or was a patient. No treatment, condition, procedure, test, medicine or visit date in any reply, even if the reviewer mentioned it.',
        'Thank them, express regret for any concern without admitting fault, and invite them to contact the clinic at {contact}.',
        'Remind me that this is general guidance and I should follow the health-privacy law and medical council rules that apply to me.',
      ],
      output: ['A one-page reply policy for my front-desk team, in simple bullet points.'],
      verify: 'read each posted reply and ask: could a stranger learn from it that this person visited us or what for? If yes, edit it again.',
    },
  },
  {
    id: 'legal-threat',
    title: 'Review with a legal threat or accusation',
    problem: '{found}. What you write in reply is public and can be quoted later.',
    why: 'Google’s policy allows people to describe negative experiences respectfully, but not unsubstantiated allegations of unethical behaviour or criminal wrongdoing. Arguing in public can make things worse; a short neutral reply and a private conversation is safer. Talk to your lawyer before you reply if a case or notice is involved.',
    sources: [SRC.policy, SRC.report, SRC.tips],
    steps: {
      default: [
        'Do not reply in anger and do not admit or deny anything in public. Collect the facts first: order or booking records, messages, bills.',
        'If a legal notice, police complaint or consumer case is involved, share the review and your draft with your lawyer before posting.',
        'Post a short neutral reply from this tool (thanks, regret for their concern, a way to contact you). It admits nothing and argues nothing.',
        'If the review makes claims of a crime that are not true, or is not from a real customer, report it: three dots next to the review > Report review > pick the matching reason. Track it in the Reviews Management Tool.',
        'Keep a record (screenshots with dates) of the review, your reply and any messages.',
      ],
    },
    prompt: {
      role: 'a calm reputation manager who handles serious complaints on Google reviews for small businesses',
      task: 'Write a short, neutral public reply to the review quoted above and a private message I can send if the person contacts me. List the facts I should gather before replying.',
      constraints: [
        'Admit nothing and deny nothing in public; do not quote prices, dates or personal details.',
        'Tell me clearly to check with my lawyer before posting if a legal notice, police complaint or court case is mentioned. You are not giving legal advice.',
        'Do not threaten the reviewer or mention legal action of our own.',
      ],
      verify: 'after posting, open the review on Google Maps on your phone and read your reply as a stranger would: it should sound calm, short and helpful.',
    },
  },
  {
    id: 'personal-data',
    title: 'Personal data inside a review',
    problem: '{found}. Repeating it in a reply would spread it further.',
    why: 'Google’s policy says not to post personal information without consent, and its tips say never to share a reviewer’s private information. A review that exposes a person’s phone number or email (yours, a staff member’s or a customer’s) can be reported.',
    sources: [SRC.policy, SRC.report, SRC.tips],
    steps: {
      default: [
        'Do not repeat the number, email, order number or any other personal detail in your reply. The drafts from this tool never do.',
        'If the review shows a private person’s phone or email (not your public business contact), report it: three dots next to the review > Report review > choose the personal information option.',
        'Follow the report in the Reviews Management Tool.',
        'If it is your own business number, that is fine to leave; reply normally.',
      ],
    },
    prompt: {
      role: 'a reputation manager who protects customer and staff privacy in Google reviews',
      task: 'Write a reply to each review quoted above that does not repeat any personal data, and tell me whether each one qualifies to be reported under Google’s personal information policy.',
      constraints: ['Never repeat phone numbers, emails, addresses, order or booking IDs from the reviews.'],
      verify: 'search your posted reply text for any digits or @ signs: there should be none except your own business contact.',
    },
  },
  {
    id: 'fake-review',
    title: 'Review that may be fake or spam',
    problem: '{found}. You cannot delete it yourself, but you can report it to Google.',
    why: 'Google’s policy removes fake engagement, spam, conflict-of-interest and off-topic content, but only reviews that break its policies; disagreeing with a review is not enough. A polite reply saying you cannot find a record of the visit, plus a report, is the safe route.',
    sources: [SRC.report, SRC.tool, SRC.policy],
    steps: {
      default: [
        'Check your records (bills, bookings, CRM, WhatsApp) for the name and date. If you find them, treat it as a real review and reply normally.',
        ...REPORT_STEPS,
        'Never post fake positive reviews to push it down, and never ask staff or family to review you: Google treats both as fake engagement.',
      ],
    },
    prompt: {
      role: 'a Google Business Profile specialist who handles suspected fake reviews',
      task: 'For each review quoted above, tell me which Google policy reason (if any) fits it, write a calm public reply that says we cannot find a matching record and invites the person to contact us at {contact}, and write a short, factual note I can use if I appeal.',
      constraints: ['Do not accuse the reviewer of lying or name a competitor.', 'If the review looks like a real but unhappy customer, say so and treat it as a normal negative review.'],
      verify: 'open the Reviews Management Tool a few days later and check the status of each report; keep a screenshot.',
    },
  },
  {
    id: 'abusive-review',
    title: 'Abusive or offensive review',
    problem: '{found}. Replying in the same tone hurts your business more than the review does.',
    why: 'Google’s policy does not allow harassment or profanity used to offend or to emphasise criticism, so such reviews can be reported. Your reply stays polite: Google asks owners to be professional and never engage in personal attacks.',
    sources: [SRC.policy, SRC.report, SRC.tips],
    steps: {
      default: [
        'Reply only with a short, polite draft from this tool, or wait until the report is decided. Never insult the reviewer back.',
        ...REPORT_STEPS.slice(1, 4),
        'If a staff member was named or threatened, keep screenshots and support them; serious threats may need a police complaint.',
      ],
    },
    prompt: {
      role: 'a calm reputation manager who handles abusive Google reviews',
      task: 'Write a short, polite reply to the review quoted above and tell me which reason to choose when I report it to Google.',
      constraints: ['Do not repeat any abusive words.', 'Do not attack or mock the reviewer.'],
      verify: 'check the report status in the Reviews Management Tool after a few days.',
    },
  },
  {
    id: 'no-contact',
    title: 'No contact to take problems offline',
    problem: '{found}.',
    why: 'The best reply to an unhappy review moves the conversation to a private channel. Google’s policy lets businesses post contact information related to their business, so a reply can include your WhatsApp number or email.',
    sources: [SRC.tips, SRC.policy],
    steps: {
      default: [
        'Fill in your business phone (and tick WhatsApp if it takes WhatsApp messages) or a business email in Step 1 of this tool. The replies update at once.',
        'Use a business number or email that someone checks every day, not a personal number.',
        'Make sure the same contact is on your Business Profile, so customers find it there too.',
      ],
    },
    prompt: {
      role: 'a customer service lead for a small business',
      task: 'Help me choose the best contact channel to put in replies to unhappy Google reviewers, and write a short message template for when they reach out.',
      verify: 'post one reply, then message that number or email yourself to confirm someone answers it within a day.',
    },
  },
];
