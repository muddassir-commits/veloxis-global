// Free tools at /tools (owner decisions 9 Dec 2026: 18 tools first, then a full A-to-Z directory with
// categories and search). A tool goes `live` only when its page exists; `soon` cards are not links.
// Every tool: first reads the business (lib/tools/businessProfile.ts), then shows Pass/Warning/Fail with
// a Fix Kit (lib/fix-kit), and offers the full report by email (CRM lead).

export type ToolCategoryId =
  | 'leads'
  | 'seo-onpage'
  | 'seo-technical'
  | 'seo-offpage'
  | 'google-ads'
  | 'meta-ads'
  | 'social'
  | 'content-ai'
  | 'calculators';

/** Icon names used on /tools (mapped to lucide icons in app/tools/icons.ts). */
export type ToolIconName =
  | 'radar' | 'file-text' | 'gauge' | 'map-pin' | 'mouse-pointer' | 'megaphone' | 'clapperboard' | 'sparkles'
  | 'calculator' | 'message-circle' | 'heart-pulse' | 'pen-line';

export interface ToolCategory {
  id: ToolCategoryId;
  name: string;
  desc: string;
  /** Optional icon shown on tool cards whose home category this is. */
  icon?: ToolIconName;
}

export const toolCategories: ToolCategory[] = [
  { id: 'leads', name: 'Leads & Tracking', desc: 'Find why leads are not coming or not genuine, and track where every enquiry came from.', icon: 'radar' },
  { id: 'seo-onpage', name: 'SEO: On-page', desc: 'Titles, content, headings, images and structured data on each page.', icon: 'file-text' },
  { id: 'seo-technical', name: 'SEO: Technical', desc: 'Speed, mobile, indexing, redirects, robots.txt and sitemaps.', icon: 'gauge' },
  { id: 'seo-offpage', name: 'SEO: Off-page & Local', desc: 'Google Business Profile, reviews, citations and links from other sites.', icon: 'map-pin' },
  { id: 'google-ads', name: 'Google Ads', desc: 'Conversion tags, keywords, negatives, ad copy and landing page checks.', icon: 'mouse-pointer' },
  { id: 'meta-ads', name: 'Meta Ads', desc: 'Pixel and Conversions API, audiences, ad copy, creatives and lead forms for Facebook and Instagram.', icon: 'megaphone' },
  { id: 'social', name: 'Social Media', desc: 'Instagram, YouTube and WhatsApp Business: bios, captions, hooks and content plans.', icon: 'clapperboard' },
  { id: 'content-ai', name: 'Content & AI Writing', desc: 'Keyword ideas, briefs, FAQs and follow-up messages written for your business and city.', icon: 'sparkles' },
  { id: 'calculators', name: 'Calculators', desc: 'ROAS, cost per lead, budgets and margins, worked out in ₹.', icon: 'calculator' },
];

export interface FreeTool {
  slug: string;
  name: string;
  desc: string;
  /** First category is the home category; a tool can show in more than one. */
  cats: ToolCategoryId[];
  status: 'live' | 'soon';
  href?: string;
  /** Extra words people search with (not shown). */
  tags?: string;
  /** Shown in the "Start here" list at the top of /tools (live tools only). */
  featured?: boolean;
}

export const freeTools: FreeTool[] = [
  // Leads & Tracking
  { slug: 'lead-leak-checker', name: 'Lead Leak Checker', cats: ['leads', 'meta-ads', 'google-ads'], status: 'live', href: '/tools/lead-leak-checker', desc: 'Find why leads are not coming or not genuine: GA4, Meta Pixel, Conversions API, lead events, form spam, phone checks, WhatsApp and call tracking.', tags: 'tracking checker pixel ga4 gtm capi form spam fake leads conversion', featured: true },
  { slug: 'lead-finder', name: 'Lead Finder', cats: ['leads'], status: 'live', href: '/tools/lead-finder', desc: 'Pick a business type and city, get a list of businesses with phone and website from open map data, ready as CSV.', tags: 'b2b leads list prospects scraper google maps' },
  { slug: 'lead-generation-plan', name: 'Lead Generation Plan Builder', cats: ['leads'], status: 'live', href: '/tools/lead-generation-plan', desc: 'Business type, city and budget in, a channel plan out: Google Business Profile, Meta lead ads, WhatsApp, landing page, referrals.', tags: 'marketing plan strategy' },
  { slug: 'fake-lead-checker', name: 'Fake Lead Checker', cats: ['leads', 'meta-ads'], status: 'live', href: '/tools/fake-lead-checker', desc: 'Paste a list of leads and spot fake numbers, junk names, repeats and bot patterns before your team calls them.', tags: 'junk leads spam lead quality validation phone', featured: true },
  { slug: 'utm-builder', name: 'UTM Builder', cats: ['leads', 'social'], status: 'live', href: '/tools/utm-builder', desc: 'Build clean tracking links for ads, WhatsApp, Instagram bio and email, so GA4 shows where each lead came from.', tags: 'campaign url builder tracking link ga4 source medium' },
  { slug: 'whatsapp-link-qr', name: 'WhatsApp Link and QR Generator', cats: ['leads', 'social'], status: 'live', href: '/tools/whatsapp-link-qr', desc: 'Make a wa.me chat link with a pre-filled message and a QR code for your shop, visiting card or ads.', tags: 'wa.me click to chat qr code' },
  { slug: 'consent-checker', name: 'Cookie Consent and Consent Mode Checker', cats: ['leads', 'google-ads'], status: 'soon', desc: 'Check that your cookie banner and Google Consent Mode are set up, so ads and GA4 keep measuring within the rules.', tags: 'cookie banner gdpr consent mode v2 dpdp' },
  { slug: 'landing-page-checker', name: 'Landing Page Lead Checker', cats: ['leads', 'google-ads', 'meta-ads'], status: 'soon', desc: 'Score a landing page on the things that turn visitors into enquiries: offer, proof, form, speed and WhatsApp.', tags: 'conversion rate optimisation cro landing page audit' },

  // SEO: On-page
  { slug: 'website-audit', name: 'Website Audit', cats: ['seo-onpage', 'seo-technical'], status: 'live', href: '/tools/website-audit', desc: 'SEO, speed, mobile, tracking and AI search check for any page, with a pre-launch mode.', tags: 'seo checker site audit on page analysis', featured: true },
  { slug: 'serp-preview', name: 'Google and Social Share Preview', cats: ['seo-onpage', 'social'], status: 'soon', desc: 'See how your page looks in Google results and when shared on WhatsApp or Facebook, and fix the title and image.', tags: 'serp snippet preview open graph og image title length' },
  { slug: 'ai-meta-writer', name: 'Title and Meta Description Writer', cats: ['seo-onpage', 'content-ai'], status: 'soon', desc: 'Titles and meta descriptions written for your page, keyword and city, at the right length.', tags: 'meta title generator description ai' },
  { slug: 'heading-checker', name: 'Heading and Content Structure Checker', cats: ['seo-onpage'], status: 'soon', desc: 'Check the H1 to H3 outline, thin sections and missing topics on any page.', tags: 'h1 h2 headings outline content' },
  { slug: 'keyword-placement-checker', name: 'Keyword Placement Checker', cats: ['seo-onpage'], status: 'soon', desc: 'See if your main keyword is in the title, H1, first paragraph, URL and image text, without stuffing.', tags: 'keyword density optimisation' },
  { slug: 'image-seo-checker', name: 'Image SEO Checker', cats: ['seo-onpage', 'seo-technical'], status: 'soon', desc: 'Find images with no alt text, heavy file sizes and old formats that slow the page down.', tags: 'alt text image size webp compression' },
  { slug: 'internal-link-finder', name: 'Internal Link Finder', cats: ['seo-onpage'], status: 'soon', desc: 'Find pages on your own site that should link to each other, with suggested anchor text.', tags: 'internal linking anchor text' },
  { slug: 'schema-generator', name: 'Schema Generator', cats: ['seo-onpage', 'seo-offpage'], status: 'soon', desc: 'Make LocalBusiness, FAQ, Product and Article structured data for your site without code.', tags: 'json-ld structured data rich results faq schema local business' },
  { slug: 'ai-search-checker', name: 'AI Search Readiness Checker', cats: ['seo-onpage', 'seo-technical'], status: 'soon', desc: 'Check if ChatGPT, Gemini and Google AI Overviews can read and quote your page.', tags: 'geo aeo llm ai overview chatgpt search' },
  { slug: 'readability-checker', name: 'Readability Checker', cats: ['seo-onpage', 'content-ai'], status: 'soon', desc: 'Find long sentences, jargon and walls of text that make visitors leave.', tags: 'reading level plain english' },

  // SEO: Technical
  { slug: 'page-speed-checker', name: 'Page Speed and Core Web Vitals Checker', cats: ['seo-technical'], status: 'soon', desc: 'Load time, LCP, INP and CLS on mobile, with the fixes that matter most for your platform.', tags: 'pagespeed core web vitals lcp cls inp slow website' },
  { slug: 'mobile-checker', name: 'Mobile-friendly Checker', cats: ['seo-technical'], status: 'soon', desc: 'Check text size, tap targets, viewport and pop-ups on a phone screen.', tags: 'mobile responsive test' },
  { slug: 'robots-sitemap-checker', name: 'Robots and Sitemap Checker', cats: ['seo-technical'], status: 'soon', desc: 'Check that robots.txt and your sitemap let Google and AI search read the pages that matter.', tags: 'robots.txt xml sitemap crawl blocked' },
  { slug: 'index-checker', name: 'Index and Canonical Checker', cats: ['seo-technical'], status: 'soon', desc: 'Find noindex tags, wrong canonicals and duplicate URLs that keep pages out of Google.', tags: 'noindex canonical duplicate content not indexed' },
  { slug: 'redirect-checker', name: 'Redirect and Broken Link Checker', cats: ['seo-technical'], status: 'soon', desc: 'Follow every redirect and find broken links that lose visitors and ad clicks.', tags: '301 302 404 redirect chain broken links' },
  { slug: 'status-code-checker', name: 'Bulk URL Status Checker', cats: ['seo-technical'], status: 'soon', desc: 'Paste many URLs and see which load, redirect or fail.', tags: 'http status code bulk 404 500' },
  { slug: 'security-checker', name: 'SSL and Security Headers Checker', cats: ['seo-technical'], status: 'soon', desc: 'Check HTTPS, certificate expiry, mixed content and basic security headers.', tags: 'ssl certificate https hsts mixed content' },
  { slug: 'robots-generator', name: 'Robots.txt and llms.txt Generator', cats: ['seo-technical'], status: 'soon', desc: 'Make a robots.txt and an llms.txt for your platform with the right rules for search and AI bots.', tags: 'robots txt generator llms txt ai crawlers' },

  // SEO: Off-page & Local
  { slug: 'gbp-checklist', name: 'Google Business Profile Score', cats: ['seo-offpage'], status: 'live', href: '/tools/gbp-checklist', desc: 'Score your Google Business Profile against Google’s own guidelines and get the missing items.', tags: 'gmb google my business local seo maps ranking', featured: true },
  { slug: 'google-review-link', name: 'Google Review Link and QR', cats: ['seo-offpage', 'social'], status: 'live', href: '/tools/google-review-link', desc: 'Get the direct link and QR code that opens your Google review box in one tap.', tags: 'review link qr code get more reviews' },
  { slug: 'review-reply-writer', name: 'Review Reply Writer', cats: ['seo-offpage', 'content-ai'], status: 'live', href: '/tools/review-reply-writer', desc: 'Polite, on-brand replies to good and bad Google reviews, in English or Hinglish.', tags: 'respond to reviews negative review reply' },
  { slug: 'gbp-post-writer', name: 'Google Business Profile Post Writer', cats: ['seo-offpage', 'content-ai'], status: 'live', href: '/tools/gbp-post-writer', desc: '30 days of Google Business Profile posts for your business and city: updates, offers and events, within Google\u2019s limits and rules.', tags: 'gbp posts google posts google my business updates offers' },
  { slug: 'gbp-description-writer', name: 'Google Business Profile Description Writer', cats: ['seo-offpage', 'content-ai'], status: 'live', href: '/tools/gbp-description-writer', desc: 'A 750-character profile description, services list and category ideas written for your business, following Google\u2019s guidelines.', tags: 'gbp description about business profile seo categories services' },
  { slug: 'nap-checker', name: 'NAP Consistency Checker', cats: ['seo-offpage'], status: 'soon', desc: 'Check your business name, address and phone match across your site and listings.', tags: 'name address phone citations consistency local seo' },
  { slug: 'citation-list', name: 'Local Citation Finder for India', cats: ['seo-offpage'], status: 'soon', desc: 'A list of business directories worth listing on for your business type and city.', tags: 'directories listings justdial sulekha indiamart citations' },
  { slug: 'local-keyword-generator', name: 'Local Keyword Generator', cats: ['seo-offpage', 'content-ai'], status: 'live', href: '/tools/local-keyword-generator', desc: 'Service plus city and area keyword ideas, such as "dentist in Sector 62 Noida".', tags: 'near me keywords local seo city' },
  { slug: 'link-opportunity-finder', name: 'Link Opportunity Finder', cats: ['seo-offpage'], status: 'soon', desc: 'Ready Google search strings to find guest posts, resource pages and local sites that link to businesses like yours.', tags: 'backlinks link building guest post outreach' },
  { slug: 'competitor-compare', name: 'Competitor Page Compare', cats: ['seo-offpage', 'seo-onpage'], status: 'soon', desc: 'Put your page next to a competitor’s and see the gaps in content, schema, speed and tracking.', tags: 'competitor analysis comparison' },

  // Google Ads
  { slug: 'google-ads-tag-checker', name: 'Google Ads Conversion Tag Checker', cats: ['google-ads', 'leads'], status: 'soon', desc: 'Check the Google tag, conversion events, enhanced conversions and auto-tagging on your site.', tags: 'aw tag gtag conversion tracking enhanced conversions gclid' },
  { slug: 'negative-keyword-builder', name: 'Negative Keyword List Builder', cats: ['google-ads'], status: 'soon', desc: 'A starter list of negative keywords for your business type, such as "free", "jobs" and "course", to stop wasted clicks.', tags: 'negatives wasted spend search terms' },
  { slug: 'match-type-tool', name: 'Keyword Match Type Tool', cats: ['google-ads'], status: 'soon', desc: 'Paste keywords and get them as phrase and exact match, cleaned and de-duplicated.', tags: 'phrase match exact match broad keyword wrapper' },
  { slug: 'rsa-writer', name: 'Responsive Search Ad Writer', cats: ['google-ads', 'content-ai'], status: 'soon', desc: '15 headlines and 4 descriptions for your business and city, inside Google’s character limits.', tags: 'rsa headlines descriptions ad copy generator' },
  { slug: 'ad-length-checker', name: 'Ad Text Length Checker', cats: ['google-ads', 'meta-ads'], status: 'soon', desc: 'Check headlines, descriptions and primary text against Google and Meta length limits.', tags: 'character count limit' },
  { slug: 'google-ads-landing-check', name: 'Ad to Landing Page Match Checker', cats: ['google-ads'], status: 'soon', desc: 'Check that your keyword and ad promise show up on the landing page, which affects Quality Score.', tags: 'quality score landing page experience relevance' },
  { slug: 'pmax-asset-checklist', name: 'Performance Max Asset Checklist', cats: ['google-ads'], status: 'soon', desc: 'Check you have every image, video, headline and signal Performance Max asks for.', tags: 'pmax assets audience signals' },
  { slug: 'google-ads-budget-planner', name: 'Google Ads Budget Planner', cats: ['google-ads', 'calculators'], status: 'soon', desc: 'From your target leads and expected cost per click, work out the daily budget you need.', tags: 'budget cpc daily budget planner' },

  // Meta Ads
  { slug: 'pixel-capi-checker', name: 'Pixel and Conversions API Dedup Checker', cats: ['meta-ads', 'leads'], status: 'soon', desc: 'Check that browser and server events share an event ID, so Meta does not count a lead twice.', tags: 'capi deduplication event_id event match quality' },
  { slug: 'meta-ad-copy-writer', name: 'Meta Ad Copy Writer', cats: ['meta-ads', 'content-ai'], status: 'soon', desc: 'Primary text, headlines and descriptions for your offer, written for Facebook and Instagram feeds and Reels.', tags: 'facebook ads copy instagram ads text generator' },
  { slug: 'audience-builder', name: 'Meta Audience Idea Builder', cats: ['meta-ads'], status: 'soon', desc: 'Interest, lookalike and retargeting audience ideas for your business type and city.', tags: 'targeting interests lookalike retargeting custom audience' },
  { slug: 'ad-library-helper', name: 'Competitor Ad Library Search', cats: ['meta-ads'], status: 'soon', desc: 'Open the Meta Ad Library for any competitor in one click and get a checklist for reading their ads.', tags: 'spy competitor ads facebook ad library' },
  { slug: 'creative-size-checker', name: 'Ad Creative Size and Safe Zone Checker', cats: ['meta-ads', 'social'], status: 'soon', desc: 'Upload an image and check its ratio, size and text safe zones for Feed, Stories and Reels.', tags: '1080x1350 9:16 4:5 safe zone image size' },
  { slug: 'lead-form-builder', name: 'Lead Form Question Builder', cats: ['meta-ads', 'leads'], status: 'soon', desc: 'Questions for Meta instant forms that filter out junk leads, written for your business type.', tags: 'instant form higher intent lead quality' },
  { slug: 'ctwa-planner', name: 'Click-to-WhatsApp Ad Planner', cats: ['meta-ads', 'leads'], status: 'soon', desc: 'Plan a WhatsApp ad: greeting, quick replies and the follow-up messages that turn chats into sales.', tags: 'ctwa whatsapp ads messages' },
  { slug: 'ad-policy-precheck', name: 'Ad Policy Pre-check', cats: ['meta-ads', 'google-ads'], status: 'soon', desc: 'Flag words and claims that often get ads rejected, and when a Special Ad Category applies (housing, jobs, credit).', tags: 'ad rejected disapproved policy special ad category housing health claims' },
  { slug: 'learning-phase-calculator', name: 'Learning Phase Calculator', cats: ['meta-ads', 'calculators'], status: 'soon', desc: 'From your cost per result, see the budget an ad set needs to get through the learning phase.', tags: 'learning limited 50 conversions budget' },

  // Social Media
  { slug: 'instagram-bio-generator', name: 'Instagram Bio Writer', cats: ['social', 'content-ai'], status: 'soon', desc: 'Bios that say what you do, where, and how to contact you, within Instagram’s limit.', tags: 'ig bio generator profile' },
  { slug: 'caption-writer', name: 'Caption Writer', cats: ['social', 'content-ai'], status: 'soon', desc: 'Captions for posts and Reels with a hook, value and a clear call to action, in English or Hinglish.', tags: 'instagram caption generator' },
  { slug: 'reel-hook-generator', name: 'Reel and Short Hook Ideas', cats: ['social', 'content-ai'], status: 'soon', desc: 'Opening lines for Reels and YouTube Shorts based on your business and audience.', tags: 'hooks reels shorts viral opening line' },
  { slug: 'hashtag-generator', name: 'Hashtag Ideas', cats: ['social'], status: 'soon', desc: 'Topic, location and niche hashtag ideas for your post, grouped by type.', tags: 'hashtags instagram' },
  { slug: 'content-calendar', name: '30-day Content Calendar Builder', cats: ['social', 'content-ai'], status: 'soon', desc: 'A month of post ideas for your business, mixed across education, proof, offers and behind-the-scenes.', tags: 'content plan social media calendar posting schedule' },
  { slug: 'social-image-sizes', name: 'Social Image Size Guide and Resizer', cats: ['social'], status: 'soon', desc: 'Current sizes for Instagram, Facebook, YouTube and LinkedIn, and resize your image to fit.', tags: 'image dimensions resize cover thumbnail' },
  { slug: 'instagram-profile-score', name: 'Instagram Profile Score', cats: ['social'], status: 'soon', desc: 'Answer a few questions about your profile and get a score with what to fix first.', tags: 'instagram audit profile checklist' },
  { slug: 'youtube-title-checker', name: 'YouTube Title and Description Checker', cats: ['social', 'seo-onpage'], status: 'soon', desc: 'Check title length, keywords and description links for search on YouTube.', tags: 'youtube seo video title' },
  { slug: 'whatsapp-business-checker', name: 'WhatsApp Business Setup Checker', cats: ['social', 'leads'], status: 'soon', desc: 'Check your WhatsApp Business profile, catalogue, greeting, away message and quick replies.', tags: 'whatsapp business catalog greeting message' },

  // Content & AI Writing
  { slug: 'blog-keyword-ideas', name: 'Blog Keyword Ideas', cats: ['content-ai', 'seo-onpage'], status: 'soon', desc: 'Real search suggestions for your topic and city, grouped into blog post ideas.', tags: 'keyword research blog topics' },
  { slug: 'content-brief', name: 'Content Brief Builder', cats: ['content-ai', 'seo-onpage'], status: 'soon', desc: 'An outline, questions to answer and internal links for one blog post or service page.', tags: 'seo content brief outline writer' },
  { slug: 'faq-writer', name: 'FAQ Writer', cats: ['content-ai', 'seo-onpage'], status: 'soon', desc: 'Turn the questions customers ask you into clear FAQs, with the schema code ready.', tags: 'faq generator people also ask' },
  { slug: 'whatsapp-campaign-writer', name: 'WhatsApp Offer and Campaign Writer', cats: ['content-ai', 'social'], status: 'soon', desc: 'Festival offers, reminders and broadcast messages for customers who opted in, in English or Hinglish.', tags: 'whatsapp broadcast marketing offers festival campaign' },
  { slug: 'whatsapp-followup-writer', name: 'WhatsApp Follow-up Message Writer', cats: ['content-ai', 'leads'], status: 'live', href: '/tools/whatsapp-followup-writer', desc: 'Day 0, day 1 and day 3 follow-up messages for new enquiries, in your tone.', tags: 'follow up templates whatsapp messages sales' },
  { slug: 'email-subject-checker', name: 'Email Subject Line Checker', cats: ['content-ai'], status: 'soon', desc: 'Check length, spam words and preview text for your email subject lines.', tags: 'email marketing subject line tester' },

  // Calculators
  { slug: 'roas-calculator', name: 'ROAS and Break-even Calculator', cats: ['calculators', 'google-ads', 'meta-ads'], status: 'soon', desc: 'Find the return on ad spend you need to break even, with your own margins in ₹.', tags: 'roas break even acos poas' },
  { slug: 'cpl-calculator', name: 'CPL, CAC and Budget Calculator', cats: ['calculators', 'leads'], status: 'soon', desc: 'Work out cost per lead, cost per customer and the ad budget your target needs.', tags: 'cost per lead cac customer acquisition cost' },
  { slug: 'conversion-rate-calculator', name: 'Conversion Rate Calculator', cats: ['calculators'], status: 'soon', desc: 'Visitors to leads to sales: see where most people drop off.', tags: 'conversion rate funnel' },
  { slug: 'ltv-calculator', name: 'Customer Lifetime Value Calculator', cats: ['calculators'], status: 'soon', desc: 'What a customer is worth over time, and how much you can spend to win one.', tags: 'ltv clv lifetime value repeat customers' },
  { slug: 'discount-calculator', name: 'Discount and Offer Profit Calculator', cats: ['calculators'], status: 'soon', desc: 'See what a discount, free shipping or COD charge does to your profit per order.', tags: 'discount margin cod ecommerce offer' },
  { slug: 'metrics-finder', name: 'Marketing Metrics Finder', cats: ['calculators', 'leads'], status: 'soon', desc: 'Which numbers to watch for your business type, what each means and where to find it.', tags: 'kpi metrics dashboard' },
];

// Tool packs (owner 9 Dec 2026): tools grouped by the job they do, like a product with tools inside.
// A tool can sit in more than one pack. Every tool in freeTools must be in at least one pack.
export interface ToolPack {
  id: string;
  name: string;
  desc: string;
  /** Done-for-you line shown under the pack. */
  dfy: string;
  slugs: string[];
  /** Optional icon for the pack card and section header. */
  icon?: ToolIconName;
}

export const toolPacks: ToolPack[] = [
  {
    id: 'google-profile', icon: 'map-pin', name: 'Google Profile pack', desc: 'Get found and get calls from Google Search and Maps: profile score, reviews, replies and weekly posts.',
    dfy: 'Want your Google profile, reviews and posts handled every month?',
    slugs: ['gbp-checklist', 'google-review-link', 'review-reply-writer', 'gbp-post-writer', 'gbp-description-writer', 'local-keyword-generator', 'nap-checker', 'citation-list', 'schema-generator'],
  },
  {
    id: 'whatsapp-email', icon: 'message-circle', name: 'WhatsApp and Email pack', desc: 'Turn chats into customers: chat links and QR codes, follow-ups, offers and a setup check.',
    dfy: 'Want a WhatsApp assistant that replies, follows up and books calls for you?',
    slugs: ['whatsapp-link-qr', 'whatsapp-business-checker', 'whatsapp-followup-writer', 'whatsapp-campaign-writer', 'ctwa-planner', 'google-review-link', 'email-subject-checker'],
  },
  {
    id: 'leads-tracking', icon: 'radar', name: 'Leads and Tracking pack', desc: 'Find why leads are not coming or not genuine, plan where they come from and track every enquiry.',
    dfy: 'Want us to fix your tracking and lead flow?',
    slugs: ['lead-leak-checker', 'fake-lead-checker', 'lead-generation-plan', 'utm-builder', 'lead-finder', 'landing-page-checker', 'consent-checker', 'pixel-capi-checker', 'google-ads-tag-checker'],
  },
  {
    id: 'website-health', icon: 'heart-pulse', name: 'Website Health pack', desc: 'Speed, mobile, indexing, redirects, security and sitemaps: the technical checks behind every ranking.',
    dfy: 'Want our team to fix what these checks find?',
    slugs: ['website-audit', 'page-speed-checker', 'mobile-checker', 'robots-sitemap-checker', 'index-checker', 'redirect-checker', 'status-code-checker', 'security-checker', 'robots-generator', 'consent-checker'],
  },
  {
    id: 'seo-content', icon: 'pen-line', name: 'SEO and Content pack', desc: 'Pages and posts that rank on Google and show up in AI answers: titles, headings, keywords, briefs and links.',
    dfy: 'Want SEO pages and blog posts written and published for you?',
    slugs: ['serp-preview', 'ai-meta-writer', 'heading-checker', 'keyword-placement-checker', 'image-seo-checker', 'internal-link-finder', 'schema-generator', 'ai-search-checker', 'readability-checker', 'blog-keyword-ideas', 'content-brief', 'faq-writer', 'competitor-compare', 'link-opportunity-finder', 'local-keyword-generator'],
  },
  {
    id: 'google-ads', icon: 'mouse-pointer', name: 'Google Ads pack', desc: 'Tags, keywords, negatives, ad copy and landing page checks so ad spend turns into enquiries.',
    dfy: 'Want your Google Ads checked and fixed?',
    slugs: ['google-ads-tag-checker', 'negative-keyword-builder', 'match-type-tool', 'rsa-writer', 'ad-length-checker', 'google-ads-landing-check', 'pmax-asset-checklist', 'google-ads-budget-planner', 'utm-builder', 'roas-calculator', 'cpl-calculator'],
  },
  {
    id: 'meta-ads', icon: 'megaphone', name: 'Meta Ads pack', desc: 'Facebook and Instagram ads: Pixel and Conversions API, audiences, copy, creatives, lead forms and WhatsApp ads.',
    dfy: 'Want your Meta ads checked and fixed?',
    slugs: ['pixel-capi-checker', 'meta-ad-copy-writer', 'audience-builder', 'ad-library-helper', 'creative-size-checker', 'lead-form-builder', 'ctwa-planner', 'ad-policy-precheck', 'learning-phase-calculator', 'fake-lead-checker', 'utm-builder'],
  },
  {
    id: 'social', icon: 'clapperboard', name: 'Social Media pack', desc: 'Instagram, YouTube and posts: bios, captions, hooks, hashtags, sizes and a 30-day plan.',
    dfy: 'Want a month of posts planned and made for you?',
    slugs: ['instagram-bio-generator', 'caption-writer', 'reel-hook-generator', 'hashtag-generator', 'content-calendar', 'social-image-sizes', 'instagram-profile-score', 'youtube-title-checker', 'serp-preview'],
  },
  {
    id: 'numbers', icon: 'calculator', name: 'Numbers pack', desc: 'ROAS, cost per lead, budgets, margins and lifetime value, worked out in \u20b9.',
    dfy: 'Want a monthly report with these numbers for your business?',
    slugs: ['roas-calculator', 'cpl-calculator', 'conversion-rate-calculator', 'ltv-calculator', 'discount-calculator', 'metrics-finder', 'learning-phase-calculator', 'google-ads-budget-planner'],
  },
];
