// Data for the Local Keyword Generator (/tools/local-keyword-generator). Everything here is written by us: pattern
// lists and common sub-services per kind of business. There are NO search volumes, difficulty scores or percentages
// anywhere in this tool: the keywords are ideas, and the visitor checks real volume in Google's own free tools.
// Sub-services are common examples for a kind of business; the visitor ticks only what they really offer.
// Official pages used for sources (checked 9 Dec 2026):
//  - Google Business Profile Help, "Guidelines for representing your business on Google" (no keyword stuffing in the name).
//  - Google Business Profile Help, "Edit your Business Profile information" (description rules).
//  - Google Search Central, "SEO Starter Guide" (descriptive titles, helpful content written for people).
//  - Google Ads Help, "About Keyword Planner" (free tool for keyword ideas and forecasts).
//  - Google Trends, Google Search Console Help "Performance report".

export type Lang = 'en' | 'hinglish';
export const LANGS: { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'hinglish', label: 'English + Hinglish terms' },
];

export const SRC = {
  guidelines: { label: 'Google Business Profile Help: Guidelines for representing your business on Google', url: 'https://support.google.com/business/answer/3038177' },
  edit: { label: 'Google Business Profile Help: Edit your Business Profile information (description: up to 750 characters, no URLs, details instead of promotions, prices or sales)', url: 'https://support.google.com/business/answer/3039617' },
  posts: { label: 'Google Business Profile Help: About posts on your Business Profile', url: 'https://support.google.com/business/answer/7342169' },
  starter: { label: 'Google Search Central: SEO Starter Guide', url: 'https://developers.google.com/search/docs/fundamentals/seo-starter-guide' },
  helpful: { label: 'Google Search Central: Creating helpful, reliable, people-first content', url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content' },
  titles: { label: 'Google Search Central: Influencing your title links in search results', url: 'https://developers.google.com/search/docs/appearance/title-link' },
  faq: { label: 'Google Search Central: FAQPage structured data', url: 'https://developers.google.com/search/docs/appearance/structured-data/faqpage' },
  planner: { label: 'Google Ads Help: About Keyword Planner', url: 'https://support.google.com/google-ads/answer/7337243' },
  trends: { label: 'Google Trends', url: 'https://trends.google.com/trends/' },
  console: { label: 'Google Search Console Help: Performance report (Search results)', url: 'https://support.google.com/webmasters/answer/7576553' },
} as const;

export type UseKey = 'gbp-description' | 'gbp-posts' | 'service-page' | 'page-title' | 'faq' | 'blog';
export const USE_LABELS: Record<UseKey, string> = {
  'gbp-description': 'GBP description',
  'gbp-posts': 'GBP posts',
  'service-page': 'Service page',
  'page-title': 'Page title',
  faq: 'FAQ',
  blog: 'Blog post',
};

export type GroupId = 'service-city' | 'service-area' | 'modifiers' | 'questions' | 'sub-services';
export const GROUPS: { id: GroupId; title: string; intro: string; use: UseKey[] }[] = [
  { id: 'service-city', title: '1. Service + city', intro: 'The core words a customer types when they look for what you do in your city.', use: ['page-title', 'service-page', 'gbp-description'] },
  { id: 'service-area', title: '2. Service + area + city', intro: 'The same, down to the locality. Built only from the areas you typed.', use: ['service-page', 'gbp-posts', 'gbp-description'] },
  { id: 'modifiers', title: '3. “Near me”, “best”, “open now” and other modifiers', intro: 'Words people add when they are ready to choose. Use only the ones that are true for you.', use: ['gbp-posts', 'blog'] },
  { id: 'questions', title: '4. Question keywords', intro: 'Questions people type or ask by voice. Good headings for an FAQ or a short blog post.', use: ['faq', 'blog'] },
  { id: 'sub-services', title: '5. Service-detail keywords', intro: 'Specific services you ticked. Each can have its own page or post.', use: ['service-page', 'gbp-posts', 'page-title'] },
];

/** Modifier words (group 3). `careful` ones can mislead or break Google's description rule unless they are true. */
export const MODIFIERS: { word: string; careful?: string; hinglish?: string }[] = [
  { word: 'best', hinglish: 'sabse accha' },
  { word: 'top', hinglish: 'top' },
  { word: 'good' },
  { word: 'affordable', careful: 'Only if it is true for you. Google asks the profile description to avoid prices and promotions, so use this in posts or page text, not in the description.', hinglish: 'sasta' },
  { word: 'trusted' },
  { word: 'open now', careful: 'Only if your Business Profile hours are correct and kept up to date.' },
  { word: '24 hours', careful: 'Only if you really are open 24 hours.' },
  { word: 'open on Sunday', careful: 'Only if you are really open on Sundays.' },
  { word: 'home service', careful: 'Only if you really visit customers at home.' },
];

export interface Kind {
  id: string;
  label: string;
  /** Main words for the service when the visitor types none (singular, lower case). */
  main: string[];
  /** Words in a service or business name that point to this kind. */
  match: string[];
  /** Matching coarse business type from lib/tools/businessProfile.ts, used to pre-select. */
  coarse?: string;
  /** Common sub-services. Examples only: the visitor ticks the ones they really offer. */
  subs: string[];
}

export const KINDS: Kind[] = [
  { id: 'dentist', label: 'Dentist / dental clinic', main: ['dentist', 'dental clinic'], match: ['dentist', 'dental', 'orthodont'], coarse: 'clinic', subs: ['root canal treatment', 'teeth whitening', 'braces', 'dental implants', 'teeth cleaning', 'kids dentist', 'wisdom tooth removal', 'dentures'] },
  { id: 'vet', label: 'Vet / pet care', main: ['vet', 'pet clinic'], match: ['vet', 'pet', 'dog', 'animal'], subs: ['dog vaccination', 'pet grooming', 'pet boarding', 'cat vet', 'pet surgery', 'dog training', 'pet food', 'home visit vet'] },
  { id: 'doctor', label: 'Doctor / clinic', main: ['doctor', 'clinic'], match: ['doctor', 'clinic', 'physician', 'hospital', 'skin', 'dermat', 'physio', 'paediatric', 'pediatric', 'gynae', 'ortho'], coarse: 'clinic', subs: ['general physician', 'skin specialist', 'child specialist', 'physiotherapy', 'health check-up', 'women health clinic', 'diabetes care', 'eye check-up'] },
  { id: 'gym', label: 'Gym / fitness studio', main: ['gym', 'fitness centre'], match: ['gym', 'fitness', 'yoga', 'crossfit', 'zumba'], subs: ['personal trainer', 'weight loss programme', 'yoga classes', 'zumba classes', 'strength training', 'ladies gym', 'cardio', 'diet plan'] },
  { id: 'salon', label: 'Salon / beauty parlour', main: ['salon', 'beauty parlour'], match: ['salon', 'parlour', 'parlor', 'beauty', 'spa', 'barber', 'makeup', 'bridal'], subs: ['haircut', 'bridal makeup', 'facial', 'hair colour', 'hair spa', 'keratin treatment', 'manicure and pedicure', 'waxing'] },
  { id: 'real-estate', label: 'Real estate / property', main: ['property dealer', 'real estate agent'], match: ['real estate', 'property', 'realtor', 'builder', 'broker', 'flats', 'apartment'], coarse: 'real-estate', subs: ['2 BHK flat', '3 BHK flat', 'flat for rent', 'property for sale', 'plots', 'commercial space', 'ready to move flats', 'resale flat'] },
  { id: 'restaurant', label: 'Restaurant / cafe', main: ['restaurant', 'cafe'], match: ['restaurant', 'cafe', 'café', 'dhaba', 'bakery', 'biryani', 'pizza', 'food', 'caterer', 'catering'], coarse: 'restaurant', subs: ['family restaurant', 'home delivery', 'birthday party venue', 'veg restaurant', 'rooftop cafe', 'catering for events', 'buffet', 'takeaway'] },
  { id: 'coaching', label: 'Coaching / tuition centre', main: ['coaching centre', 'tuition classes'], match: ['coaching', 'tuition', 'classes', 'academy', 'institute', 'school', 'training'], coarse: 'coaching', subs: ['class 10 tuition', 'class 12 tuition', 'IIT JEE coaching', 'NEET coaching', 'spoken English classes', 'maths tuition', 'online classes', 'competitive exam coaching'] },
  { id: 'interior', label: 'Interior designer', main: ['interior designer'], match: ['interior', 'decor', 'furnish', 'carpent'], subs: ['modular kitchen', 'wardrobe design', 'living room interior', 'full home interior', 'false ceiling', '2 BHK interior', 'office interior', 'bedroom interior'] },
  { id: 'plumber', label: 'Plumber / home repair', main: ['plumber'], match: ['plumb', 'repair', 'handyman', 'electrician', 'carpenter', 'pest', 'ac service', 'appliance'], coarse: 'local-service', subs: ['bathroom leakage repair', 'tap and pipe fitting', 'water tank cleaning', 'geyser repair', 'drain cleaning', 'RO service', 'AC repair', 'electrician'] },
  { id: 'electrician', label: 'Electrician', main: ['electrician'], match: ['electric'], coarse: 'local-service', subs: ['wiring', 'inverter installation', 'fan repair', 'switch board repair', 'MCB and fuse repair', 'home electrical repair', 'light fitting', 'earthing'] },
  { id: 'ecommerce', label: 'Online store / D2C brand', main: ['online store'], match: ['store', 'shop', 'boutique', 'brand', 'ecommerce', 'e-commerce'], coarse: 'ecommerce', subs: ['gift sets', 'handmade products', 'wholesale', 'same day delivery', 'cash on delivery', 'custom orders', 'festival collection', 'bulk orders'] },
  { id: 'lawyer', label: 'Lawyer / legal services', main: ['lawyer', 'advocate'], match: ['lawyer', 'advocate', 'legal', 'law firm', 'attorney'], subs: ['divorce lawyer', 'property lawyer', 'criminal lawyer', 'family court lawyer', 'legal notice', 'cheque bounce case', 'consumer court lawyer', 'will and succession'] },
  { id: 'ca', label: 'Chartered accountant / tax', main: ['chartered accountant', 'CA'], match: ['accountant', 'chartered', 'tax', 'gst', 'audit', 'bookkeep'], subs: ['GST registration', 'GST return filing', 'income tax return filing', 'company registration', 'bookkeeping', 'tax planning', 'ITR filing', 'audit'] },
  { id: 'photographer', label: 'Photographer / videographer', main: ['photographer'], match: ['photograph', 'videograph', 'studio', 'wedding'], subs: ['wedding photography', 'pre wedding shoot', 'baby photoshoot', 'product photography', 'event photography', 'maternity shoot', 'candid photography', 'portrait shoot'] },
  { id: 'event', label: 'Event planner / wedding', main: ['event planner', 'wedding planner'], match: ['event', 'wedding planner', 'decorat', 'banquet', 'tent'], subs: ['wedding planning', 'birthday party decoration', 'corporate events', 'engagement decoration', 'baby shower decoration', 'banquet hall', 'stage decoration', 'destination wedding'] },
  { id: 'travel', label: 'Travel agent / tours', main: ['travel agent'], match: ['travel', 'tour', 'holiday', 'cab', 'taxi'], subs: ['holiday packages', 'family tour packages', 'honeymoon packages', 'visa assistance', 'cab booking', 'flight tickets', 'group tours', 'weekend getaways'] },
  { id: 'school', label: 'School / play school', main: ['play school', 'school'], match: ['play school', 'preschool', 'nursery', 'kindergarten', 'daycare', 'day care'], subs: ['nursery admission', 'daycare', 'summer camp', 'after school activities', 'kindergarten', 'montessori', 'preschool', 'hobby classes'] },
  { id: 'auto', label: 'Car service / garage', main: ['car service centre', 'garage'], match: ['car', 'garage', 'auto', 'bike', 'mechanic', 'tyre', 'tire', 'driving'], subs: ['car wash', 'car AC repair', 'denting and painting', 'wheel alignment', 'car detailing', 'bike service', 'periodic car service', 'driving school'] },
  { id: 'agency', label: 'Agency / B2B service', main: ['digital marketing agency'], match: ['agency', 'consult', 'marketing', 'software', 'web design', 'seo'], coarse: 'agency', subs: ['website design', 'SEO services', 'social media marketing', 'Google ads management', 'app development', 'branding', 'content writing', 'lead generation'] },
];

/** Used when the visitor's business is not in the list above. No sub-services are suggested; they type their own. */
export const GENERIC_KIND: Kind = { id: 'other', label: 'Other (type your own services)', main: [], match: [], subs: [] };

/** Question templates (group 4). {s} = service, {c} = city. */
export const QUESTIONS_EN: string[] = [
  'how much does {s} cost in {c}',
  '{s} cost in {c}',
  'which is the best {s} in {c}',
  'who is the best {s} in {c}',
  'how to choose the right {s} in {c}',
  'what to check before choosing {s} in {c}',
  'where to find a good {s} in {c}',
];
export const QUESTIONS_HINGLISH: string[] = [
  '{c} mein {s} kitna kharcha aata hai',
  '{c} mein best {s} kaun sa hai',
  '{c} mein accha {s} kaise chune',
];
