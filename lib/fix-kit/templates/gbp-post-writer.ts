// Fix Kit templates for the Google Business Profile Post Writer (/tools/gbp-post-writer).
// One template per problem id (see lib/tools/gbp-post.ts). Sources are official Google pages only (checked 9 Dec 2026).
// Variables: {url} {host} {platform} {businessType} {businessName} {city} {date} {found} {count} {limit} {target}
import type { FixSource, FixTemplate } from '../types';

const SRC = {
  add: { label: 'Google Business Profile Help: Add posts to your Business Profile on Google (Update, Offer, Event, buttons, scheduling)', url: 'https://support.google.com/business/answer/7662907' },
  about: { label: 'Google Business Profile Help: About posts on your Business Profile', url: 'https://support.google.com/business/answer/7342169' },
  policy: { label: 'Google Business Profile Help: Posts content policy (phone numbers, links, prohibited content)', url: 'https://support.google.com/business/answer/7213077' },
  maps: { label: 'Maps User Generated Content Policy: Prohibited & restricted content', url: 'https://support.google.com/contributionpolicy/answer/7400114' },
  photos: { label: 'Google Business Profile Help: Manage your Business Profile photos & videos', url: 'https://support.google.com/business/answer/6103862' },
} satisfies Record<string, FixSource>;

const OPEN_POSTS = 'On a computer, sign in with the Google account that manages {businessName}, search Google for your business name and choose Posts (or open business.google.com). On the phone: open Google Maps, tap your profile picture > Your Business Profile > Posts (or Add update).';

export const gbpPostTemplates: FixTemplate[] = [
  {
    id: 'no-recent-posts',
    title: { fail: 'No recent Google Business Profile posts', warn: 'No post in the last 7 days' },
    problem: '{found}. People who open your profile see an old post, or none at all.',
    why: 'Google says posts older than 6 months are archived unless a date range is set. A regular post tells people the business is open and active. We do not claim a post changes your ranking; the point is what a customer sees when they open your profile.',
    sources: [SRC.add, SRC.about],
    steps: {
      default: [
        'Use this tool to get your calendar: {count} posts with text, button and a photo idea for each. Read each one and change anything that is not true for your business.',
        OPEN_POSTS,
        'Select Add post (or Add update), then choose the post type: Update, Offer or Event.',
        'Paste the text from the tool, add a real photo, and add the button the tool suggests (Book, Order online, Buy, Learn more, Sign up or Call now). The button must lead to a page where the customer can complete the action.',
        'To post later, turn on Schedule this post and pick a date and time. Select Post. Google checks every post, so it may show as Pending first.',
        'Set a routine: pick two or three fixed days a week, tick each post on the printable calendar, and check that the status says Live.',
      ],
    },
    prompt: {
      role: 'a local marketing manager who runs the Google Business Profile of small businesses in India',
      task: 'Make me a simple weekly posting routine for the next 4 weeks: which days to post, what type of post each day (Update, Offer, Event), and the full text of the first 4 posts ready to paste. Then tell me what a post should include to be useful to a customer who finds me on Google Search or Maps.',
      constraints: [
        'Each post under {target} characters; Google allows up to {limit} but short posts read better on a phone.',
        'No phone numbers, e-mail addresses or links in the post text; use the Call now or Learn more button instead.',
        'Do not claim that posting raises my ranking; say only what Google\'s own help pages say.',
        'Use the city name at most once per post, and only where it sounds natural.',
      ],
      output: ['A one-page weekly checklist I can print: day, post type, photo to take, button.'],
      verify: 'open Business Profile > Posts and check each post shows as Live (not Pending or Not approved), then search for your business on Google and look at the Updates section of your profile.',
    },
  },
  {
    id: 'offer-no-end',
    title: { fail: 'Offer post without a valid end date', warn: 'Offer post with unclear dates' },
    problem: '{found}. Google needs a title and start and end dates (and times) for an Offer post.',
    why: 'Without dates the Offer post cannot be created, and an offer with no end looks like it never expires. A clear end date also gives you a natural reminder post a few days before it finishes.',
    sources: [SRC.add, SRC.about],
    steps: {
      default: [
        'Decide the real start and end date of the offer, and any terms (for example "on selected items" or "one per customer"). Never write a date you will not keep.',
        'Go back to this tool, add the dates under Offers, and press Write my posts again. The tool then makes a launch post and a reminder post.',
        OPEN_POSTS,
        'Select Add post > Offer. Enter the title, the start and end dates and times. Google adds a View offer button automatically.',
        'Optional: add a coupon code, a link (for example the page where the offer can be used) and the terms and conditions. Keep phone numbers and e-mail addresses out of the description.',
        'Select Post. When the offer ends, check that it no longer shows, and plan the next one.',
      ],
    },
    prompt: {
      role: 'a local marketing writer who writes honest Offer posts for Google Business Profile',
      task: 'Write the Offer post for each offer in the context above: a title (Google needs one), a short description, the start and end date shown plainly, and a short terms line. Also write one reminder post for 3 days before it ends.',
      constraints: [
        'Use only the dates and terms I gave. If a date or term is missing, ask me before writing; never invent a date, price, discount or condition.',
        'Each post under {target} characters; no phone numbers, e-mail addresses or links in the text.',
        'No offer in exchange for a review or a rating: Google prohibits it.',
      ],
      output: ['For each offer: Title, Description, Start date, End date, Coupon code (if any), Terms, and the exact fields to fill in on the Google Offer post form.'],
      verify: 'open Business Profile > Posts and check the Offer shows the right title and dates and the View offer button, with status Live.',
    },
  },
  {
    id: 'policy-risk',
    title: { fail: 'Phone number, e-mail or link in post text', warn: 'Risky claim words in your posts' },
    problem: '{found}.',
    why: 'Google\'s posts policy page says it may remove posts with unverified contact information such as phone numbers, e-mail addresses and social handles, and suggests the Call now button, which uses your verified profile number. Posts must also follow the Maps content policy, and you are responsible for following the laws that apply to your business. Claims like "guaranteed" or "100% cure" are risky for a post and, for clinics, in your profession\'s rules.',
    sources: [SRC.policy, SRC.maps, SRC.add],
    steps: {
      default: [
        'Read each post in this tool. We already removed phone numbers, e-mails and links from the text we generate from what you typed; check that nothing slipped back in when you edited.',
        'To let customers call, choose the Call now button on the post. It uses the phone number on your verified profile, so you never type the number in the text.',
        'To send customers to a page, use the Learn more, Book, Order online, Buy or Sign up button with a page on your own website where the customer can complete that action.',
        'Replace claim words ("guaranteed", "100%", "best in the city", "cure") with plain facts you can prove, for example what is included or how the process works.',
        'Clinic or health business: never post patient names, photos or results without written consent and follow your medical council\'s rules on advertising.',
        OPEN_POSTS,
        'After you post, check the status. If it says Not approved, open the post, read the reason Google gives, fix the text and post again.',
      ],
    },
    prompt: {
      role: 'a compliance-minded local marketing editor who checks Google Business Profile posts against Google\'s posts content policy',
      task: 'Check each post I will paste below for anything Google may reject or that could mislead a customer: phone numbers, e-mail addresses, links, social handles, exaggerated or unprovable claims, health or financial promises, and offers tied to reviews. Rewrite each problem post so it is safe, and tell me what you changed and why.',
      constraints: [
        'Keep every rewritten post under {target} characters.',
        'Do not put any phone number, e-mail address or link in the text; tell me which button to use instead (Call now, Learn more, Book, Order online, Buy or Sign up).',
        'Do not add facts I did not give you. If a claim cannot be proved, replace it with a plain description of what the customer gets.',
        'If my business is healthcare: no promises of results, no patient details, and remind me to check my medical council rules.',
        'Say clearly when something is a risk for me to check with a lawyer or my professional body rather than something Google states.',
      ],
      output: ['A table: original line, problem, safe rewrite.'],
      verify: 'publish one corrected post, then open Business Profile > Posts and check its status becomes Live and not Not approved.',
    },
  },
  {
    id: 'missing-photos',
    title: { fail: 'No photos ready for your posts', warn: 'Only some photos ready for your posts' },
    problem: '{found}. A post with no photo, or an old stock image, is easy to scroll past and tells a customer nothing about your real place.',
    why: 'Google lets you add a photo or video to each Update, Offer and Event post, and has photo guidelines you should read. Photos you took yourself show customers what they will actually get. This tool gives a photo idea for every post so you can shoot them all in one sitting.',
    sources: [SRC.photos, SRC.add],
    steps: {
      default: [
        'Open the calendar from this tool (or the CSV) and look at the "Photo idea" for each post. Many ideas repeat, so about a dozen photos can cover a whole month.',
        'Pick one time of day with good natural light. Take every photo in one sitting on your phone: your shopfront, team at work (with their permission), your best products or services, and what is new this month.',
        'Keep the phone horizontal or square, wipe the lens, tidy the background, and avoid text posters and old stock images.',
        'Check the file format: Google asks for JPG or PNG files between 10 KB and 5 MB.',
        OPEN_POSTS,
        'When you add each post, select Add photo and choose the matching picture. Also add some of the same photos under Photos > Add photo so your profile gallery stays fresh.',
        'Keep a folder on your phone called "GBP photos" and add 3 new photos every week.',
      ],
    },
    prompt: {
      role: 'a photographer and local marketing coach who teaches small business owners to take good phone photos for Google Business Profile posts',
      task: 'Make me a one-sitting photo shoot plan for my business with a shot list of 12 photos that can cover all {count} posts of my posting calendar: what to photograph, where to stand, what to put in the frame, what to remove, and which posts each photo suits.',
      constraints: [
        'Real photos of my real business only; no stock images and no photos of customers or patients without their written consent.',
        'JPG or PNG, between 10 KB and 5 MB, as Google asks.',
        'Use only my phone and natural light; no paid tools or equipment.',
        'No text posters, no phone numbers or links in the image.',
      ],
      output: ['A numbered shot list with a one-line camera tip for each.', 'A simple naming scheme so I can find each photo later.'],
      verify: 'upload two photos to a draft post, preview how they look on your phone, and check they are not cropped badly.',
    },
  },
];
