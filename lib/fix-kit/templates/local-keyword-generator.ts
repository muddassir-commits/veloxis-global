// Fix Kit templates for the Local Keyword Generator (/tools/local-keyword-generator). The tool shows keyword ideas, so
// every item is a "what to do with them" recommendation (status warn). Sources are official Google pages only.
// Facts used (checked 9 Dec 2026): Google's Business Profile guidelines say not to add keywords or extra descriptors to
// the business name; the description page says no URLs or HTML and details instead of promotions, prices or sales;
// Search Central's SEO Starter Guide and helpful-content page say to write for people, with descriptive titles and clear
// content; Keyword Planner and Trends are Google's free tools for interest data. We never state a volume or a ranking
// effect: Google does not say keywords in posts or descriptions change rankings, so we do not either.
// Variables: {url} {host} {platform} {businessType} {businessName} {city} {date} {found} {mainService} {areas}
import type { FixTemplate } from '../types';
import { SRC } from '../../tools/local-keywords-data';

const OPEN_PROFILE = 'On a computer: search Google for your business name while signed in with the Google account that manages {businessName}. On the phone: open Google Maps, tap your profile picture > Your Business Profile.';

const NO_VOLUMES = 'Do not give search volumes, difficulty scores, percentages or ranking promises: you have no live data and Google does not publish how keywords change rankings. If I need numbers, tell me to check Google Keyword Planner, Google Trends or Google Search Console.';

export const localKeywordTemplates: FixTemplate[] = [
  {
    id: 'service-pages',
    title: 'Give each main service and area its own page',
    problem: 'You have {found}. Keywords only help a customer if they land on a page that clearly answers that search.',
    why: 'Google\'s SEO Starter Guide and helpful-content page say to write clear, useful pages for people, not for search engines. One page per main service, saying what you do, where you do it and how to contact you, is easier to read and easier for Google to understand than one page that lists everything.',
    sources: [SRC.starter, SRC.helpful],
    steps: {
      default: [
        'Pick the 3 to 5 services that matter most to your business. Start with the ones from group 1 (service + city) that you really want customers for.',
        'For each service, open your website editor and add a page called by the plain service name, for example “{mainService} in {city}”. Keep the web address short and readable, like /{mainService}-{city}.',
        'Write the page for a person: what the service is, who it is for, how it works, how long it takes, and how to book or ask. Use the keyword words naturally, once in the heading and a few times in normal sentences. Never repeat them in a list.',
        'Add the areas you really serve in a short sentence (“We work in ...”). Only list areas where you truly take customers. If an area matters a lot, give it its own short page with real local details.',
        'Add a clear button or form (Call, WhatsApp, Book) and real photos from your own work.',
        'Publish, then link the page from your menu or home page so people can find it. Submit the page in Google Search Console: URL Inspection > Request indexing.',
        'After a few weeks, open Search Console > Performance > Search results and look at which queries bring people to each page.',
      ],
    },
    prompt: {
      role: 'a local SEO copywriter who writes clear service pages for small businesses in India',
      task: 'Write the full text of one service page for my main service, using the keyword ideas in the context above that fit this service, my city and the areas I typed. Then give me a short outline for 2 more service pages from my other services.',
      constraints: [
        'Write for a customer first: plain sentences, short paragraphs, one clear call to action. Use each keyword naturally, at most once or twice, never as a list of repeated phrases.',
        'Use only my services, my city and the areas I typed. Do not invent localities, years in business, awards, ratings, customer names, results or prices.',
        'Page title under 60 characters and a meta description under 155 characters, both different from each other and both honest.',
        NO_VOLUMES,
      ],
      output: ['The page: title, meta description, H1, sections with headings, a short FAQ of 3 questions, and the button text.', 'The outline of 2 more pages (heading list only).'],
      verify: 'open the live page on your phone and read it as a customer would, then check the title and description in Google Search Console > URL Inspection > Test live URL.',
    },
  },
  {
    id: 'page-titles',
    title: 'Use the keywords in page titles and headings, once',
    problem: 'You have {found}. A page title that says what the page is about, with your service and city, is the clearest signal to a searcher.',
    why: 'Google\'s Search Central says title links should be descriptive and concise, and that keyword stuffing in titles does not help. A title like “{mainService} in {city}” says what and where in a few words.',
    sources: [SRC.titles, SRC.starter],
    steps: {
      default: [
        'List your key pages: home, one per main service, contact. Write the one keyword idea each page should be about next to it.',
        'Write a title for each page: the service, the city and your business name, for example “{mainService} in {city} | {businessName}”. Keep it short enough to read in full on a phone.',
        'Make sure each page has one H1 heading in plain words that matches the title, and that no two pages have the same title.',
        'In your website editor, open the page settings (often called SEO or Search appearance) and paste the title and a short meta description. On Shopify: Page > Search engine listing preview. On WordPress with an SEO plugin: the box under the page.',
        'Save, publish, and check how the title shows by searching for the page address on Google in a few weeks.',
        'Do not put the keywords in your Google Business Profile name. Google\'s guidelines say the name must be your real-world name.',
      ],
    },
    prompt: {
      role: 'an SEO editor who writes honest page titles and headings for local businesses in India',
      task: 'Write a page title (under 60 characters), a meta description (under 155 characters) and an H1 for my home page and for each of my main services, using the keyword ideas in the context above. Use a different main keyword for each page.',
      constraints: [
        'Each title says what the page is and where, in plain words. No keyword lists, no repeated words, no ALL CAPS, no claims like “No. 1” or “best” unless I can prove them.',
        'Use only my services, my city and the areas I typed. Do not invent anything.',
        NO_VOLUMES,
      ],
      output: ['A table: page | title | character count | meta description | H1.', 'A one-line note for each page on which keyword idea it targets and why they do not clash.'],
      verify: 'paste each title into a character counter, then view the live page source or use Search Console > URL Inspection to confirm the title and description are in the page.',
    },
  },
  {
    id: 'gbp-description',
    title: 'Use a few keyword words in your Business Profile description, naturally',
    problem: 'You have {found}. The description is where you can say what you do and where, in plain sentences.',
    why: 'Google\'s help page lets you write up to 750 characters, with no URLs or HTML, and says to focus on details about your business instead of promotions, prices or sales. Google does not say that keywords in the description change your ranking, so we do not promise it; the point is that a customer who opens your profile reads clearly what you offer and where.',
    sources: [SRC.edit, SRC.guidelines],
    steps: {
      default: [
        OPEN_PROFILE,
        'Select Edit profile > Business information > Description.',
        'Read the keyword ideas from groups 1 and 2. Pick the service and the city or area words that are true for you.',
        'Write 3 to 5 plain sentences: who you are, your main services, the areas you serve, and one true thing that makes you different. Use the city once or twice, not in every sentence.',
        'Do not add a web address, a phone number, a price or an offer. Do not use words only because they are keywords.',
        'Keep it at 750 characters or less, put the most important facts first, and select Save.',
        'For a full, checked description in three tones, use our free Google Business Profile Description Writer.',
      ],
    },
    prompt: {
      role: 'a local marketing writer who writes honest Google Business Profile descriptions for small businesses in India',
      task: 'Write 3 versions of my Business Profile description in plain sentences, using the service, city and area keyword ideas in the context above where they are true and natural.',
      constraints: [
        'Each version at most 750 characters (Google\'s limit); show the character count. Put what we are, what we offer and where in the first 250 characters (a readability tip, not a Google rule).',
        'No URLs or HTML, and focus on details about the business instead of promotions, prices or sales (Google\'s rule). No phone numbers, e-mails, ALL CAPS or repeated keywords.',
        'Use my city once or twice and each area at most once. Mention only the services and areas I gave you. Do not invent years, awards, ratings, prices or customer names.',
        NO_VOLUMES,
      ],
      output: ['Three versions, each ready to paste, with its character count.', 'One line per version on which keyword ideas it uses and where.'],
      verify: 'open your profile in Google Search or Maps and read the About section, then check the text matches what you pasted.',
    },
  },
  {
    id: 'gbp-posts',
    title: 'Write Business Profile posts around these keyword ideas',
    problem: 'You have {found}. Posts are a free place to talk about one service or area at a time, in your own words.',
    why: 'Google\'s help page says posts are for sharing updates, offers and events, with a photo and a button. They give a person who opens your profile something recent to read. Google does not say that posts raise your ranking, so we do not promise it. Posts also follow Google\'s rules: no phone numbers or links in the text, and a button for the action.',
    sources: [SRC.posts, SRC.guidelines],
    steps: {
      default: [
        OPEN_PROFILE,
        'Pick 8 ideas: a mix of service details (group 5), areas (group 2) and modifiers that are true for you (group 3). Skip “24 hours”, “open now” and “affordable” unless they are true.',
        'Write each post about one thing: one service or one area, with a real photo from your own work.',
        'Use the keyword words as plain sentences (“We do {mainService} in {city}”), not as lists.',
        'Select Posts > Add post, choose Update, Offer or Event, add the text, the photo and a button such as Book, Call now or Learn more. Do not put a phone number or link in the text.',
        'Select Post. Check later that the status shows Live.',
        'For a ready 30-day plan, use our free Google Business Profile Post Writer.',
      ],
    },
    prompt: {
      role: 'a local social media writer who writes honest Google Business Profile posts for small businesses in India',
      task: 'Write 8 Google Business Profile posts for me, each built around a different keyword idea from the context above (mix service details, areas and true modifiers). Each post says one thing, gives one reason to act and suggests a button.',
      constraints: [
        'Each post 300 to 600 characters (Google\'s box allows up to 1,500; shorter reads better on a phone). No phone numbers, e-mails or web links in the text.',
        'Use each keyword idea naturally once. No keyword lists, no hashtags spam, no ALL CAPS.',
        'Use only my services, my city and the areas I typed. Do not use “24 hours”, “open now” or “affordable” unless they are in my context. Do not invent offers, prices, results, ratings or customer names.',
        NO_VOLUMES,
      ],
      output: ['8 numbered posts ready to paste, each with: the keyword idea used, the text, a photo idea and the button to pick (Book, Call now, Learn more, Sign up, Buy or Order online).'],
      verify: 'after posting, open your profile on your phone and check each post shows as Live with the photo and button.',
    },
  },
  {
    id: 'faq-blog',
    title: 'Answer the question keywords on your site',
    problem: 'You have {found}. Questions like “how much does it cost in {city}” are what people type when they are choosing.',
    why: 'Google\'s helpful-content guidance says to answer what people really want to know, with first-hand detail from your own work. A short FAQ or blog post that answers a real question clearly is more useful to a customer than a page of keywords. FAQ structured data is optional: Google has limited FAQ rich results in search, so do not expect them. The questions are still worth answering for people.',
    sources: [SRC.helpful, SRC.faq],
    steps: {
      default: [
        'Pick 5 question ideas from group 4 that your customers really ask you.',
        'Answer each in 2 to 4 sentences on your service page, under a heading that is the question itself. Be honest about what changes the answer, such as the size of the job or the type of work. Keep exact prices for a conversation with the customer, or give a clear range only if you are sure.',
        'For longer answers, write a short blog post: the question as the title, a clear answer in the first paragraph, then the details and a button to contact you.',
        'Link each post to the matching service page, and the service page back to the post.',
        'If your website tool supports it, add FAQ structured data for the questions on that page. Check it in Google\'s Rich Results Test.',
        'After a few weeks, check Search Console > Performance for the questions people used to reach the page.',
      ],
    },
    prompt: {
      role: 'a local content writer who answers customer questions honestly for small businesses in India',
      task: 'Write short FAQ answers for the 6 best question keywords from the context above, then write the outline of one blog post for the question that matters most for my business.',
      constraints: [
        'Each FAQ answer 2 to 4 sentences, in plain words, answering the question first and giving one useful detail. Do not give prices unless I gave them. Do not make promises or guarantees.',
        'Use only my services, my city and the areas I typed. Do not invent facts, years, results, awards or customer stories. If an answer needs a fact only I know, ask me first.',
        NO_VOLUMES,
        'Do not claim the answer will appear in Google as a rich result.',
      ],
      output: ['6 FAQs as question and answer, ready to paste.', 'The blog outline: title, intro line, 5 headings, what to include under each and the closing button text.', 'The FAQ structured data (JSON-LD) for the 6 FAQs in a code block.'],
      verify: 'paste the JSON-LD into Google\'s Rich Results Test and check there are no errors; then read the page on your phone.',
    },
  },
  {
    id: 'check-volume',
    title: 'Check real search interest before you build around a keyword',
    problem: 'You have {found}. This tool gives ideas from patterns, so it cannot say how many people search for any of them.',
    why: 'We do not have search volume data and will not guess. Google\'s own free tools show real interest: Keyword Planner shows search ideas and forecasts, Trends compares interest over time, and Search Console shows the queries people used to find your site after you are live.',
    sources: [SRC.planner, SRC.trends, SRC.console],
    steps: {
      default: [
        'Click “Copy keywords only” and paste the list into a spreadsheet.',
        'Open Google Keyword Planner (inside a free Google Ads account: Tools > Keyword Planner > Discover new keywords) and paste 10 to 20 of your keywords. You do not need to run ads to see ideas, though some numbers show as ranges unless you have active campaigns.',
        'Set the location to your city, note which ideas have clear interest, and mark the rest as low priority. Keep your own notes: do not treat the numbers as a promise.',
        'Open Google Trends (trends.google.com), enter 2 or 3 competing phrases such as “dentist in {city}” and another, set the region and compare how interest moves over time.',
        'If your website is already in Google Search Console, open Performance > Search results, filter by your city word and read which real queries bring people. These are real data for your own site.',
        'Pick 3 to 5 keywords that are both true for your business and show interest. Build those pages and posts first.',
      ],
    },
    prompt: {
      role: 'a local SEO analyst who helps small business owners in India choose keywords from real data',
      task: 'I will paste data from Google Keyword Planner, Google Trends and Google Search Console below the keyword ideas in the context above. Help me choose the 5 keywords to build pages and posts around first, and explain the choice in plain words.',
      constraints: [
        'Use only the data I paste. If I have not pasted data yet, first list exactly what to copy from each tool and stop.',
        'Do not guess volumes, difficulty scores or percentages. If a number is a range, say so.',
        'A keyword must be true for my business: do not pick one for a service or area I do not offer.',
        'Tell me clearly what the data cannot tell us, for example whether I will rank.',
      ],
      output: ['The questions to answer first (what to paste), then stop until I reply.', 'After my data: a table of keyword | what the data shows | where to use it | do now or later.', 'The 5 chosen keywords, with a one-line reason each.'],
      verify: 'after four weeks, open Search Console > Performance and check if impressions or clicks for those pages are moving.',
    },
  },
];
