// Free tools at /tools (owner decision 9 Dec 2026). Order = build order. A tool goes `live` only when
// its page exists. Every tool: first reads the business (lib/tools/businessProfile.ts), then shows
// Pass/Warning/Fail with a Fix Kit (lib/fix-kit), and offers the full report by email (CRM lead).
export interface FreeTool {
  slug: string;
  name: string;
  desc: string;
  status: 'live' | 'soon';
  href?: string;
}

export const freeTools: FreeTool[] = [
  { slug: 'lead-leak-checker', name: 'Lead Leak Checker', desc: 'Find why leads are not coming or not genuine: GA4, Meta Pixel, Conversions API, lead events, form spam, phone checks, WhatsApp and call tracking.', status: 'live', href: '/tools/lead-leak-checker' },
  { slug: 'lead-finder', name: 'Lead Finder', desc: 'Pick a business type and city, get a list of businesses with phone and website from open map data, ready as CSV.', status: 'soon' },
  { slug: 'lead-generation-plan', name: 'Lead Generation Plan Builder', desc: 'Business type, city and budget in, a channel plan out: Google Business Profile, Meta lead ads, WhatsApp, landing page, referrals.', status: 'soon' },
  { slug: 'fake-lead-checker', name: 'Fake Lead Checker', desc: 'Paste a list of leads and spot fake numbers, junk names, repeats and bot patterns before your team calls them.', status: 'soon' },
  { slug: 'utm-builder', name: 'UTM Builder', desc: 'Build clean tracking links for ads, WhatsApp, Instagram bio and email, so GA4 shows where each lead came from.', status: 'soon' },
  { slug: 'whatsapp-link-qr', name: 'WhatsApp Link and QR Generator', desc: 'Make a wa.me chat link with a pre-filled message and a QR code for your shop, visiting card or ads.', status: 'soon' },
  { slug: 'website-audit', name: 'Website Audit', desc: 'SEO, speed, mobile, tracking and AI search check for any page, with a pre-launch mode.', status: 'live', href: '/tools/website-audit' },
  { slug: 'serp-preview', name: 'Google and Meta Preview', desc: 'See how your page looks in Google results and when shared on WhatsApp or Facebook, and fix the title and image.', status: 'soon' },
  { slug: 'robots-sitemap-checker', name: 'Robots and Sitemap Checker', desc: 'Check that robots.txt and your sitemap let Google and AI search read the pages that matter.', status: 'soon' },
  { slug: 'schema-generator', name: 'Schema Generator', desc: 'Make LocalBusiness, FAQ and Product structured data for your site without code.', status: 'soon' },
  { slug: 'redirect-checker', name: 'Redirect and Broken Link Checker', desc: 'Follow every redirect and find broken links that lose visitors and ad clicks.', status: 'soon' },
  { slug: 'google-review-link', name: 'Google Review Link and QR', desc: 'Get the direct link and QR code that opens your Google review box in one tap.', status: 'soon' },
  { slug: 'gbp-checklist', name: 'Google Business Profile Score', desc: 'Score your Google Business Profile against Google’s own guidelines and get the missing items.', status: 'soon' },
  { slug: 'roas-calculator', name: 'ROAS and Break-even Calculator', desc: 'Find the return on ad spend you need to break even, with your own margins in ₹.', status: 'soon' },
  { slug: 'cpl-calculator', name: 'CPL, CAC and Budget Calculator', desc: 'Work out cost per lead, cost per customer and the ad budget your target needs.', status: 'soon' },
  { slug: 'metrics-finder', name: 'Marketing Metrics Finder', desc: 'Which numbers to watch for your business type, what each means and where to find it.', status: 'soon' },
  { slug: 'blog-keyword-ideas', name: 'Blog Keyword Ideas', desc: 'Real search suggestions for your topic and city, grouped into blog post ideas.', status: 'soon' },
  { slug: 'ai-meta-writer', name: 'AI Meta and Brief Writer', desc: 'Titles, meta descriptions and content briefs written for your page and city.', status: 'soon' },
];
