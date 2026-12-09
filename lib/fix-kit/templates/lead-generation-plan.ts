// Fix Kit templates for Tool 3: Lead Generation Plan Builder (/tools/lead-generation-plan).
// Here each "fix" is one channel step of the plan: (a) what and why with official sources, (b) click-by-click
// setup steps, (c) a detailed AI prompt filled with the visitor's business, city, budget and goal.
// Sources checked live on 9 Dec 2026. No statistics, benchmarks or cost figures anywhere.
// Variables: {name} {typeLabel} {city} {place} {about} {goalLabel} {goalAction} {budgetLine} {channelBudget}
// {url} {date} {cta}
import type { FixSource, FixTemplate } from '../types';

export const PLAN_SOURCES = {
  gbpClaim: { label: 'Google Business Profile Help: Add or claim your Business Profile', url: 'https://support.google.com/business/answer/2911778' },
  gbpRanking: { label: 'Google Business Profile Help: Tips to improve your local ranking on Google', url: 'https://support.google.com/business/answer/7091' },
  gbpGuidelines: { label: 'Google Business Profile Help: Guidelines for representing your business on Google', url: 'https://support.google.com/business/answer/3038177' },
  gbpServiceArea: { label: 'Google Business Profile Help: Manage your service areas', url: 'https://support.google.com/business/answer/9157481' },
  gbpReviews: { label: 'Google Business Profile Help: Tips to get more reviews', url: 'https://support.google.com/business/answer/3474122' },
  mapsPolicy: { label: 'Google Maps User Contributed Content Policy: Prohibited and restricted content', url: 'https://support.google.com/contributionpolicy/answer/7400114' },
  waApp: { label: 'WhatsApp Business app', url: 'https://business.whatsapp.com/products/business-app' },
  waFeatures: { label: 'WhatsApp Business app features (greeting, away messages, quick replies, labels)', url: 'https://business.whatsapp.com/products/business-app-features' },
  waPolicy: { label: 'WhatsApp Business Policy', url: 'https://business.whatsapp.com/policy' },
  waClickToChat: { label: 'WhatsApp Help Center: How to use click to chat', url: 'https://faq.whatsapp.com/5913398998672934' },
  ctwa: { label: 'WhatsApp Business: Ads that click to WhatsApp', url: 'https://business.whatsapp.com/products/ads-that-click-to-whatsapp' },
  ctwaDev: { label: 'Meta for Developers: Click to WhatsApp ads (supported objectives)', url: 'https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/messaging-ads/click-to-whatsapp' },
  linkWa: { label: 'Meta Business Help Center: Connect a WhatsApp number to your Facebook Page', url: 'https://www.facebook.com/business/help/1583303048513172' },
  leadAds: { label: 'Meta Business Help Center: About lead ads', url: 'https://www.facebook.com/business/help/1481110642181372' },
  instantForms: { label: 'Meta Business Help Center: About Instant Form types', url: 'https://www.facebook.com/business/help/252352181957512/' },
  leadsDownload: { label: 'Meta Business Help Center: Manage and download your leads', url: 'https://www.facebook.com/business/help/929596264178167' },
  metaObjective: { label: 'Meta Business Help Center: Choose an advertising objective', url: 'https://www.facebook.com/business/help/1438417719786914' },
  metaMinBudget: { label: 'Meta Business Help Center: Best practices for minimum budgets', url: 'https://www.facebook.com/business/help/203183363050448' },
  metaLearning: { label: 'Meta Business Help Center: About the learning phase', url: 'https://www.facebook.com/business/help/112167992830700' },
  metaSpecial: { label: 'Meta Business Help Center: Special ad categories', url: 'https://www.facebook.com/business/help/298000447747885' },
  gadsSearch: { label: 'Google Ads Help: Create a Search campaign', url: 'https://support.google.com/google-ads/answer/9510373' },
  gadsRsa: { label: 'Google Ads Help: About responsive search ads', url: 'https://support.google.com/google-ads/answer/7684791' },
  gadsLocation: { label: 'Google Ads Help: About targeting geographic locations', url: 'https://support.google.com/google-ads/answer/2453995' },
  gadsCall: { label: 'Google Ads Help: About call assets', url: 'https://support.google.com/google-ads/answer/2453991' },
  gadsNegative: { label: 'Google Ads Help: About negative keywords', url: 'https://support.google.com/google-ads/answer/2453972' },
  gadsQuality: { label: 'Google Ads Help: About Quality Score for Search campaigns (landing page experience)', url: 'https://support.google.com/google-ads/answer/2404197' },
  pageExperience: { label: 'Google Search Central: Understanding page experience', url: 'https://developers.google.com/search/docs/appearance/page-experience' },
  bing: { label: 'Bing Places for Business', url: 'https://www.bingplaces.com/' },
  apple: { label: 'Apple Business Connect', url: 'https://businessconnect.apple.com/' },
} satisfies Record<string, FixSource>;
const S = PLAN_SOURCES;

export const leadPlanTemplates: FixTemplate[] = [
  {
    id: 'gbp',
    title: 'Google Business Profile: be found on Google Search and Maps in {place}',
    problem: 'A free listing that shows {name} when people near {place} search for a {typeLabel} on Google Search and Maps, with a call button, directions and reviews.',
    why: 'Google says local results are based mainly on relevance, distance and prominence, and that a complete, accurate profile helps. It costs nothing, and people who find you here are already looking for what you sell.',
    sources: [S.gbpClaim, S.gbpRanking, S.gbpGuidelines, S.gbpServiceArea],
    steps: {
      default: [
        'Go to google.com/business and sign in with the Google account you want to own the profile (use a business Gmail, not a staff member’s).',
        'Search for "{name}". If it already exists, click "Claim this business"; if not, click "Add your business to Google".',
        'Pick the closest primary category for a {typeLabel} (type a word and choose from Google’s list). You can add more categories later under Edit profile > Business category.',
        'If customers visit you, add your exact address. If you go to customers (or work from home), choose "No" for a location and add up to 20 service areas around {place} instead.',
        'Add the phone number you actually answer, your website{urlNote}, and opening hours.',
        'Verify the profile with the method Google offers (video, phone, SMS, email or postcard). Nothing shows publicly until it is verified.',
        'After verification: write a plain description of what {name} offers (no phone numbers or links inside it), add your services or products, and upload real photos of the place, team and work.',
        'Turn on messaging or add your WhatsApp link where Google allows it, and post one update a week (an offer, a new service, a photo).',
      ],
    },
    prompt: {
      role: 'a local SEO specialist who sets up and improves Google Business Profiles for small businesses',
      task:
        'Write everything I need to fill in my Google Business Profile for {name} in {place}: (1) the best primary category and 2-4 extra categories to consider, from Google’s real category list, with one line on why; (2) a business description up to 750 characters, plain and specific, with no phone numbers, links or prices; (3) a list of services or products with a one-line description each; (4) 10 photo ideas I can shoot on my phone this week; (5) 4 weekly post ideas tied to my main goal ({goalLabel}); (6) the 5 questions customers ask most, with short answers I can add to my website.',
      constraints: [
        'Follow Google’s guidelines for representing a business: real business name only (no keywords stuffed into the name), real address or service areas, and no fake or incentivised reviews.',
        'If you are not sure a category exists in Google’s list, say so and tell me what to type to find the nearest one.',
      ],
      output: ['A ready-to-paste block for each profile field, in the order Google asks for them.'],
      verify: 'Search "{typeLabel} near me" and "{name} {city}" on Google Maps on your phone (signed out, or in an incognito tab) and check the profile shows with the right category, hours and phone.',
    },
  },
  {
    id: 'reviews',
    title: 'Reviews and referrals: turn happy customers into the next ones',
    problem: 'A simple routine to ask every happy customer of {name} for a Google review and a referral, by WhatsApp, the same day you finish the work or sale.',
    why: 'Google lists review count and rating among the things that help local ranking, and new customers read reviews before they call. Referrals come from people who already trust you, so they need no ad budget.',
    sources: [S.gbpReviews, S.mapsPolicy, S.waPolicy],
    steps: {
      default: [
        'Open your Google Business Profile (search "{name}" on Google while signed in) and click "Ask for reviews". Copy the short review link.',
        'In the WhatsApp Business app, go to Settings > Business tools > Quick replies and save a reply called /review with a short thank-you message and the link.',
        'Ask every customer who was happy, in person or on WhatsApp, the same day. Ask everyone, not only the ones you expect to give 5 stars.',
        'Reply to every review within a few days, good or bad, politely and without sharing private details.',
        'Never pay, give discounts or gifts for reviews, and never write reviews yourself or ask staff to: Google’s policy does not allow it and can remove them.',
        'For referrals: when a customer thanks you, ask "Do you know anyone else who needs this?" and save a second quick reply (/refer) with a message they can forward.',
        'Keep a simple sheet: date, customer, asked for review (yes/no), review received, referral given.',
      ],
    },
    prompt: {
      role: 'a customer experience consultant for small service businesses and shops',
      task:
        'Create a review and referral system for {name}: (1) 3 short WhatsApp messages asking for a Google review (just after the sale, 3 days later as a gentle reminder, and one for a regular customer), each under 50 words with a [review link] placeholder; (2) 2 referral messages a happy customer can forward to a friend; (3) 5 reply templates for Google reviews (5-star, 4-star with a small complaint, neutral, angry 1-star, a review that looks fake); (4) the exact moment in my customer journey to ask, based on my business type.',
      constraints: [
        'Follow Google’s review policy: no incentives, no discounts or gifts in exchange for reviews, no asking only happy customers in a way that filters out others, no fake reviews.',
        'Messages go only to customers who already contacted me or bought from me (WhatsApp Business Policy).',
        'Offer each message in English and in simple Hindi/Hinglish.',
      ],
      verify: 'After two weeks, open your Business Profile > Reviews and count new reviews against the number of customers you asked (from your sheet).',
    },
  },
  {
    id: 'directories',
    title: 'Local directories: the same details everywhere',
    problem: 'Free listings for {name} on the other places people search: Bing Places, Apple Business Connect (Apple Maps) and the main directories in your country, with the same name, phone and website as on Google.',
    why: 'Google’s own guidelines ask for the real, consistent business name and details. Matching details everywhere stop customers from calling an old number, and each listing is one more place a customer in {place} can find you for free.',
    sources: [S.gbpGuidelines, S.bing, S.apple],
    steps: {
      default: [
        'Write your details once in a note: business name exactly as on your signboard, phone, WhatsApp number, website, address or service areas, hours, and a 2-line description.',
        'Bing Places: go to bingplaces.com, sign in, and choose to import from Google Business Profile (fastest) or add the business by hand. Verify it.',
        'Apple Business Connect: go to businessconnect.apple.com, sign in with an Apple ID, search for your business, claim or add it, and verify.',
        'In India, also list on Justdial, IndiaMART (if you sell to businesses) and the directories for your trade (for example Practo for doctors, Zomato/Swiggy for restaurants, 99acres/MagicBricks for property). Use only the ones your customers actually use.',
        'Paste the same details every time. If you change your phone or address later, update every listing the same week.',
        'Do not pay for "top listing" packages until the free listing has brought you at least some enquiries you can count.',
      ],
    },
    prompt: {
      role: 'a local listings specialist who knows the main business directories in India, the UAE, the UK and the US',
      task:
        'List the 8 most useful free business listings for a {typeLabel} in {place} (general and industry-specific), in priority order, with the sign-up page name for each and what it is best for. Then write my standard listing text in three lengths (50, 150 and 300 characters) and a checklist to keep my name, phone and address the same everywhere.',
      constraints: [
        'Only list real, well-known directories that exist today. If you are not sure one is still active or free, say so.',
        'Do not suggest paid packages, link schemes or fake listings.',
      ],
      verify: 'Search your business name and your phone number on Google. Every listing that shows should have the same name, phone and website.',
    },
  },
  {
    id: 'whatsapp',
    title: 'WhatsApp follow-up: reply fast to every enquiry',
    problem: 'Set up the free WhatsApp Business app for {name} so every enquiry gets an instant greeting, saved answers to common questions, labels to track each lead, and a follow-up routine.',
    why: 'Every channel in this plan sends people to talk to you. If nobody answers, the money and effort are wasted. WhatsApp’s own business app has greeting messages, away messages, quick replies and labels for this, at no cost.',
    sources: [S.waApp, S.waFeatures, S.waClickToChat, S.waPolicy],
    steps: {
      default: [
        'Install "WhatsApp Business" (the green app with a B) from the Play Store or App Store, and register the number you will put on your ads and profile.',
        'Settings > Business tools > Business profile: add the business name {name}, category, description, address or service area, hours, email and website.',
        'Business tools > Greeting message: turn it on, write a short welcome that asks one question (for example what they need and their area), and send it to everyone.',
        'Business tools > Away message: turn it on outside your working hours and say when you will reply.',
        'Business tools > Quick replies: save answers to your 5 most common questions (/price, /location, /timing, /review, /refer). Do not put prices you are unsure of.',
        'Labels: create "New lead", "Interested", "Follow up", "Won" and "Lost", and tag every chat.',
        'Make a click-to-chat link: https://wa.me/91XXXXXXXXXX?text=Hi%20{nameEncoded} (your number with country code, no + or spaces) and put it on your website, Instagram bio and Google profile.',
        'Follow up each open lead once the next day and once a few days later, then stop. Message only people who wrote to you first.',
      ],
    },
    prompt: {
      role: 'a WhatsApp sales and customer service coach for small businesses',
      task:
        'Write my complete WhatsApp Business setup for {name}: (1) a business profile description; (2) a greeting message that asks 1-2 qualifying questions for a {typeLabel}; (3) an away message; (4) 8 quick replies for the questions my customers ask most, with the /shortcut for each; (5) a follow-up sequence for a lead who went silent (next day, day 3, then a polite close), each under 40 words; (6) a 1-page reply checklist for whoever handles the phone.',
      constraints: [
        'WhatsApp Business Policy: only message people who contacted me or opted in; no bulk or cold messages.',
        'Short messages that fit on one phone screen, warm and plain. Give English and Hinglish versions.',
        'Where a price or detail is needed, leave a [placeholder] instead of guessing.',
      ],
      verify: 'Ask a friend to message your WhatsApp number at night and during the day: they should get the away message and the greeting, and your quick replies should appear when you type /.',
    },
  },
  {
    id: 'landing',
    title: 'One landing page that matches your ads',
    problem: 'A single page on {siteOrNew} for the one thing you want people to do ({goalAction}), with your offer, proof you can show, and a WhatsApp/call button and short form above the fold.',
    why: 'Google Ads counts landing page experience in Quality Score: how relevant and useful the page is to the people who click. People who click an ad about one service and land on a busy homepage often leave. A focused page also tells you clearly which channel brought the enquiry.',
    sources: [S.gadsQuality, S.pageExperience, S.waClickToChat],
    steps: {
      default: [
        'Choose the one service or product you will advertise first. One page, one offer.',
        'Top of the page: a headline that says what you offer and where ("{headlineExample}"), one line on who it is for, and a WhatsApp button + call button.',
        'Below: 3-5 short points on what the customer gets, real photos, real reviews (screenshots of Google reviews are fine), and your service area.',
        'Add a short form (name, phone, one question). Fewer fields means less friction.',
        'Add a thank-you page or message after the form, so ads and analytics can count each enquiry.',
        'Open it on your phone on mobile data: it should load quickly and the WhatsApp button should be visible without scrolling.',
        'Run it through the free Lead Leak Checker on our site to check tracking, form spam protection and WhatsApp links before you spend on ads.',
      ],
    },
    prompt: {
      role: 'a conversion copywriter and landing page designer for small businesses running Google and Meta ads',
      task:
        'Write a complete mobile-first landing page for {name} focused on getting people to {goalAction}: (1) 3 headline options and a sub-headline; (2) the section order with what goes in each; (3) all copy for each section; (4) the exact form fields; (5) the text for the WhatsApp and call buttons and the pre-filled WhatsApp message; (6) the thank-you message; (7) what to put in the page title and meta description. Then tell me how to build it on my platform (ask me which one first).',
      constraints: [
        'Only use claims I can prove. Where proof is needed (reviews, years in business, number of customers), leave a [placeholder] and tell me what real proof to add. Never invent numbers, awards or reviews.',
        'Plain words a customer in {place} uses, no jargon. One goal per page.',
      ],
      verify: 'Submit your own form and tap your own WhatsApp button on a phone: the form should show a thank-you step and the chat should open with the message pre-filled. Then run the page through a free speed test such as PageSpeed Insights.',
    },
  },
  {
    id: 'meta-ctwa',
    title: 'Meta click-to-WhatsApp ads: start chats from Facebook and Instagram',
    problem: 'Ads on Facebook and Instagram that open a WhatsApp chat with {name} in one tap, shown to people in and around {place}. Starting budget: {channelBudget}.',
    why: 'Meta’s click-to-WhatsApp ads send people straight into a chat, which suits businesses whose customers prefer to ask questions before they buy. The chat comes to the WhatsApp number you set up in the earlier step.',
    sources: [S.ctwa, S.ctwaDev, S.linkWa, S.metaObjective, S.metaMinBudget, S.metaLearning],
    steps: {
      default: [
        'Make sure you have a Facebook Page for {name}, and link your WhatsApp Business number to it (Page settings > Linked accounts > WhatsApp).',
        'Open Meta Ads Manager (adsmanager.facebook.com) and click "+ Create".',
        'Choose the Engagement objective (Leads and Sales also support WhatsApp as the destination; pick what Ads Manager offers you), then name the campaign "{city} - WhatsApp - {date}".',
        'At the ad set level, set the conversion location to "Messaging apps" and select WhatsApp, with your number.',
        'Budget: set a daily budget that adds up to about {channelBudget} a month. Location: {place} plus the radius your customers really come from. Leave age and interests broad at first.',
        'At the ad level: upload 2-3 real photos or short phone videos, paste the ad copy drafts from this plan, and write the pre-filled message the customer will send (for example "Hi, I saw your ad. I need ...").',
        'Publish. Do not change the ad for the first few days while Meta’s delivery settles (the learning phase).',
        'Reply to every chat within minutes during working hours, label it "New lead" in WhatsApp, and note in your sheet which ad it came from.',
      ],
    },
    prompt: {
      role: 'a senior Meta Ads specialist who runs click-to-WhatsApp campaigns for small businesses in India',
      task:
        'Plan my first click-to-WhatsApp campaign for {name}: (1) the campaign, ad set and ad settings click by click in Meta Ads Manager; (2) location and radius around {place} and whether to use broad targeting or interests; (3) 3 ad concepts (image or short video), each with primary text, headline and the pre-filled WhatsApp message; (4) the first 3 questions to ask in the chat to qualify a lead; (5) what to check after 3, 7 and 14 days and what decision to make at each point.',
      constraints: [
        'Monthly budget for this channel: {channelBudget}. Do not tell me what results to expect from this budget; tell me how to measure my own.',
        'Follow Meta’s advertising standards. If my business is in a special ad category (housing, employment, credit, social issues) in my country, tell me what changes.',
        'No fake urgency, discounts or claims I have not confirmed.',
      ],
      verify: 'In Ads Manager, add the "Messaging conversations started" column and compare it with the chats you actually received and labelled in WhatsApp that week.',
    },
  },
  {
    id: 'meta-lead',
    title: 'Meta lead ads: collect enquiries with an instant form',
    problem: 'Facebook and Instagram ads with a short form that opens inside the app, pre-filled with the person’s details, for people in and around {place}. Starting budget: {channelBudget}.',
    why: 'Lead ads let people send their details without leaving Facebook or Instagram. Meta offers a "higher intent" form type that adds a review step, which can help you get fewer junk entries. You must call or message each lead quickly, because they did not visit your site.',
    sources: [S.leadAds, S.instantForms, S.leadsDownload, S.metaObjective, S.metaMinBudget, S.metaSpecial],
    steps: {
      default: [
        'Open Meta Ads Manager (adsmanager.facebook.com), click "+ Create" and choose the Leads objective.',
        'At the ad set level, choose "Instant forms" as the conversion location. Set a daily budget that adds up to about {channelBudget} a month and target {place} with a realistic radius.',
        'At the ad level, upload real photos or a short video and paste the ad copy from this plan.',
        'Click "Create form". Choose the "Higher intent" form type (it adds a review step before submitting).',
        'Ask only what you need: full name, phone number, and 1-2 short multiple-choice questions that qualify the lead (for example which service and when).',
        'Add your privacy policy link (required), and a thank-you screen with a "Chat on WhatsApp" or "Call" button.',
        'Publish. Download leads every day from Meta Business Suite > All tools > Instant forms (or connect them to a Google Sheet or CRM).',
        'Call or WhatsApp every lead the same day. Mark junk entries in your sheet so you can see the real cost per genuine lead.',
      ],
    },
    prompt: {
      role: 'a senior Meta Ads specialist who builds lead generation campaigns for small businesses',
      task:
        'Build my first Meta lead ads campaign for {name}: (1) campaign, ad set and ad settings click by click; (2) the Instant Form: form type, intro, 2-3 qualifying questions with answer options, privacy text and thank-you screen; (3) 3 ad concepts with primary text, headline and call-to-action button; (4) a same-day call and WhatsApp script for new leads; (5) how to spot and filter fake or junk leads.',
      constraints: [
        'Monthly budget for this channel: {channelBudget}. Do not promise any cost per lead; show me how to calculate my own from real, qualified leads.',
        'Ask the fewest questions that still qualify a lead. Tell me if my business is in a special ad category in my country.',
        'No fake urgency, discounts or claims I have not confirmed.',
      ],
      verify: 'Submit a test lead with Meta’s Lead Ads Testing Tool or your own account, then check it arrives where you download leads within a few minutes.',
    },
  },
  {
    id: 'meta-sales',
    title: 'Meta sales ads: bring buyers to your store',
    problem: 'Facebook and Instagram ads with the Sales objective, sending people to {siteOrNew} to buy. Starting budget: {channelBudget}.',
    why: 'Meta’s Sales objective is built to find people likely to buy, but it needs your Meta Pixel (and ideally the Conversions API) to report purchases, or Meta cannot learn who buys.',
    sources: [S.metaObjective, S.metaMinBudget, S.metaLearning, S.ctwa],
    steps: {
      default: [
        'Before any spend, check your store sends the Purchase event to Meta: run the free Lead Leak Checker on our site, then confirm in Meta Events Manager > your dataset > Overview.',
        'In Meta Ads Manager, click "+ Create" and choose the Sales objective. Select your website and the Purchase event as the conversion.',
        'Set a daily budget that adds up to about {channelBudget} a month, and the countries or cities you deliver to.',
        'Upload 3-5 different creatives: product in use, a close-up, a short phone video, a real customer photo (with permission).',
        'Paste the ad copy drafts from this plan. Send people to the product page or collection, not the homepage.',
        'Publish and leave it for the first few days (learning phase) before changing anything.',
        'Every week, compare orders in your store admin with purchases in Ads Manager, and keep the creatives that bring real orders.',
      ],
    },
    prompt: {
      role: 'a senior Meta Ads specialist for e-commerce and D2C brands in India',
      task:
        'Plan my first Meta Sales campaign for {name}: (1) tracking checks before launch (Pixel, Purchase event, Conversions API); (2) campaign, ad set and ad settings click by click; (3) 5 creative concepts with hooks for my products; (4) primary text, headline and description for each; (5) what to check on days 3, 7 and 14 and when to stop or scale an ad.',
      constraints: [
        'Monthly budget for this channel: {channelBudget}. Do not promise any ROAS or cost per purchase; show me how to read my own numbers.',
        'If I sell with cash on delivery, explain how to count only delivered orders as real sales.',
        'No fake discounts, fake scarcity or claims I have not confirmed.',
      ],
      verify: 'In Meta Events Manager > Test events, place a test order and confirm a Purchase event arrives with the right value and currency.',
    },
  },
  {
    id: 'google-search',
    title: 'Google Search ads: show up when people search for what you sell',
    problem: 'Text ads on Google Search for people in {place} who type what {name} offers (for example "{keywordExample}"). Starting budget: {channelBudget}.',
    why: 'Search ads reach people who are already looking, which suits urgent or high-intent needs. Google lets you target by location, add a call button with call assets, and only pay when someone clicks.',
    sources: [S.gadsSearch, S.gadsRsa, S.gadsLocation, S.gadsCall, S.gadsNegative, S.gadsQuality],
    steps: {
      default: [
        'Go to ads.google.com, sign in and create an account in expert mode (choose "Switch to Expert Mode" if it starts the guided setup) so you control every setting.',
        'Set up a conversion first: a form submit or thank-you page, WhatsApp button clicks, or calls from ads. Google asks for at least one goal when you create a Search campaign.',
        'Click "+ Create" > Campaign > choose Leads (or Sales) > Search. Untick Search partners and the Display Network.',
        'Locations: {place} and the areas you serve. Under Location options choose "Presence: people in or regularly in your included locations".',
        'Budget: a daily budget that adds up to about {channelBudget} a month. Bidding: start with Maximise clicks or Maximise conversions; set a maximum cost per click limit if offered.',
        'Ad group: 5-15 tightly related keywords in phrase or exact match (for example "{keywordExample}"). Add negative keywords such as jobs, free, course, salary.',
        'Write a responsive search ad: up to 15 headlines (30 characters each) and up to 4 descriptions (90 characters each). Use the drafts from this plan. Final URL: your landing page.',
        'Add assets: call asset (your number), sitelinks, callouts and location if you have a Business Profile.',
        'After a week, open Insights and reports > Search terms and add irrelevant searches as negative keywords. Do this every week.',
      ],
    },
    prompt: {
      role: 'a senior Google Ads specialist who runs local Search campaigns for small businesses',
      task:
        'Build my first Google Search campaign for {name}: (1) settings click by click (goal, locations around {place}, location options, budget, bidding, networks); (2) 2 ad groups with 10 keywords each in phrase or exact match, based on what I sell; (3) 30 negative keywords for my type of business; (4) a responsive search ad per ad group: 15 headlines up to 30 characters and 4 descriptions up to 90 characters (count the characters); (5) sitelinks, callouts and a call asset; (6) the conversion to set up first; (7) a weekly 20-minute checklist.',
      constraints: [
        'Monthly budget for this channel: {channelBudget}. Do not quote expected cost per click or cost per lead; tell me how to find my own from the account after two weeks.',
        'Follow Google Ads policies for my industry. If my business needs special certification or has restricted keywords (for example healthcare or finance), tell me.',
        'No claims I cannot prove (such as "best" or "number one") and no prices unless I give them.',
      ],
      verify: 'Use Google Ads > Tools > Ad preview and diagnosis to check your ad shows for your main keyword in {city}, and submit your own form once to confirm the conversion counts.',
    },
  },
];
