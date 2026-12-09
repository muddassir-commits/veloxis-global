// Data for the Google Business Profile Description Writer (/tools/gbp-description-writer).
// Rules below were checked on 9 Dec 2026 against Google Business Profile Help, "Edit your Business Profile"
// (https://support.google.com/business/answer/3039617), which says: "Do not exceed 750 characters in the description
// field"; "Do not include URLs or HTML code"; "Focus primarily on details about your business instead of details about
// promotions, prices, or sales"; suggested content is what you offer, what makes you special and how long you have been
// in business. The same page says: all locations share a primary category; you can pick up to 9 more categories; do not use
// categories solely as keywords or to describe features of your business. Everything else here (front-loading the first
// ~250 characters, phone numbers, ALL CAPS, repeated keywords) is our own readability tip and is labelled as a tip.
import type { Lang } from './gbp-post-data';

export type { Lang };
export { LANGS } from './gbp-post-data';

export const DESC_LIMIT = 750;
/** Readability tip (not a Google rule): put the most important facts in the first ~250 characters. */
export const FRONT_TIP = 250;

export const SRC = {
  edit: { label: 'Google Business Profile Help: Edit your Business Profile information (description: up to 750 characters, no URLs, details instead of promotions, prices or sales)', url: 'https://support.google.com/business/answer/3039617' },
  guidelines: { label: 'Google Business Profile Help: Guidelines for representing your business on Google', url: 'https://support.google.com/business/answer/3038177' },
  maps: { label: 'Maps User Generated Content Policy: Prohibited & restricted content', url: 'https://support.google.com/contributionpolicy/answer/7400114' },
  category: { label: 'Google Business Profile Help: Manage your business category', url: 'https://support.google.com/business/answer/7249669' },
  services: { label: 'Google Business Profile Help: Manage your services on your Business Profile', url: 'https://support.google.com/business/answer/9455399' },
  complete: { label: 'Google Business Profile Help: Complete your Business Profile on Google', url: 'https://support.google.com/business/answer/10515606' },
} as const;

export const TYPE_NOUN: Record<string, Record<Lang, string>> = {
  ecommerce: { en: 'online store', hinglish: 'online store', hi: 'ऑनलाइन स्टोर' },
  clinic: { en: 'clinic', hinglish: 'clinic', hi: 'क्लिनिक' },
  'real-estate': { en: 'real estate business', hinglish: 'real estate business', hi: 'रियल एस्टेट बिज़नेस' },
  'local-service': { en: 'local service business', hinglish: 'local service business', hi: 'लोकल सर्विस बिज़नेस' },
  coaching: { en: 'coaching and training centre', hinglish: 'coaching aur training centre', hi: 'कोचिंग और ट्रेनिंग सेंटर' },
  restaurant: { en: 'restaurant', hinglish: 'restaurant', hi: 'रेस्टोरेंट' },
  agency: { en: 'business services company', hinglish: 'business services company', hi: 'बिज़नेस सर्विस कंपनी' },
  other: { en: 'local business', hinglish: 'local business', hi: 'लोकल बिज़नेस' },
};

/** Neutral wording used only when the visitor lists no services (and the tool says so). */
export const GENERIC_SERVICES: Record<Lang, string[]> = {
  en: ['our main services'],
  hinglish: ['hamari main services'],
  hi: ['हमारी मुख्य सेवाएँ'],
};

// Words that point to promotions, prices or sales. Google's description rule: focus on details about the business,
// not promotions, prices or sales.
export const PROMO_RE = /(₹|\brs\.?\s?\d|\binr\b|\bdiscounts?\b|\b(special|limited|exclusive|best|great|festive|diwali|new year|combo)\s+offers?\b|\boffers? (ends?|valid)\b|\bsale\b|\bcoupons?\b|\bcheap(est)?\b|\blowest price\b|\bbest price\b|\bprice[sd]?\b|\bstarting (at|from)\b|\d+\s?%\s?off|\bflat \d+|\bfree\b|\bcashback\b|\bdeals?\b)/i;

/** Ideas for the category box: words to SEARCH for. Not a promise that a category with this exact name exists. */
export const CATEGORY_IDEAS: { match: RegExp; primary: string; more: string[] }[] = [
  { match: /\b(dent|teeth|tooth|root canal|braces|aligner|implant)/i, primary: 'Dentist', more: ['Dental clinic', 'Orthodontist', 'Cosmetic dentist', 'Pediatric dentist'] },
  { match: /\b(skin|derma|hair transplant|acne|laser)/i, primary: 'Dermatologist', more: ['Skin care clinic', 'Hair transplant clinic', 'Cosmetic surgeon'] },
  { match: /\b(physio|rehab|back pain|sports injury)/i, primary: 'Physiotherapist', more: ['Physical therapy clinic', 'Rehabilitation center'] },
  { match: /\b(eye|optic|lens|spectacle|glasses)/i, primary: 'Eye care center', more: ['Optician', 'Ophthalmologist', 'Optometrist'] },
  { match: /\b(salon|haircut|hair cut|facial|bridal|makeup|beauty|spa|massage|waxing)/i, primary: 'Beauty salon', more: ['Hair salon', 'Bridal makeup artist', 'Spa', 'Nail salon'] },
  { match: /\b(gym|fitness|yoga|zumba|crossfit|personal train)/i, primary: 'Gym', more: ['Fitness center', 'Yoga studio', 'Personal trainer'] },
  { match: /\b(restaurant|menu|biryani|pizza|dine|thali|cafe|coffee|bakery|cake|sweets)/i, primary: 'Restaurant', more: ['Cafe', 'Bakery', 'Takeaway restaurant', 'Sweet shop'] },
  { match: /\b(plumb|pipe|leak|tap repair)/i, primary: 'Plumber', more: ['Plumbing service', 'Water tank cleaning service'] },
  { match: /\b(electric|wiring|inverter)/i, primary: 'Electrician', more: ['Electrical installation service'] },
  { match: /\b(ac repair|air condition|hvac|refrigerator|washing machine)/i, primary: 'Air conditioning repair service', more: ['Appliance repair service', 'Air conditioning contractor'] },
  { match: /\b(coaching|tuition|ielts|neet|jee|upsc|class|course|training|exam|spoken english)/i, primary: 'Coaching center', more: ['Tutoring service', 'Training center', 'Educational consultant'] },
  { match: /\b(property|flat|apartment|villa|plot|broker|real estate|builder|rental)/i, primary: 'Real estate agency', more: ['Real estate consultant', 'Property management company', 'Real estate developer'] },
  { match: /\b(lawyer|advocate|legal|court|divorce|notary)/i, primary: 'Lawyer', more: ['Law firm', 'Notary public', 'Legal services'] },
  { match: /\b(ca |chartered|account|tax|gst|itr|audit|bookkeep)/i, primary: 'Accountant', more: ['Tax consultant', 'Accounting firm', 'Financial consultant'] },
  { match: /\b(interior|furniture|modular|kitchen|carpent|wardrobe)/i, primary: 'Interior designer', more: ['Furniture store', 'Carpenter', 'Home improvement store'] },
  { match: /\b(car|bike|garage|mechanic|puncture|servic.*vehicle|car wash|detailing)/i, primary: 'Car repair and maintenance service', more: ['Auto repair shop', 'Car detailing service', 'Car wash'] },
  { match: /\b(photo|wedding shoot|videograph|album)/i, primary: 'Photographer', more: ['Wedding photographer', 'Videographer'] },
  { match: /\b(travel|tour|visa|ticket|hotel booking)/i, primary: 'Travel agency', more: ['Tour operator', 'Visa consultant'] },
  { match: /\b(pet|dog|vet)/i, primary: 'Veterinarian', more: ['Pet store', 'Pet groomer'] },
  { match: /\b(clothes|garment|saree|kurta|boutique|fashion|tailor|stitch)/i, primary: 'Clothing store', more: ['Boutique', 'Tailor', 'Saree shop'] },
  { match: /\b(jewel|gold|silver|diamond)/i, primary: 'Jewelry store', more: ['Jewelry designer'] },
  { match: /\b(mobile|laptop|computer|electronics)/i, primary: 'Electronics store', more: ['Computer repair service', 'Mobile phone repair shop'] },
  { match: /\b(web|seo|marketing|ads|social media|branding|software|app develop)/i, primary: 'Marketing agency', more: ['Internet marketing service', 'Website designer', 'Software company'] },
];

export const TYPE_CATEGORY_IDEAS: Record<string, { primary: string; more: string[] }> = {
  ecommerce: { primary: 'Store (search for the type of product you mainly sell)', more: [] },
  clinic: { primary: 'Clinic (or the specific doctor type, such as Dentist or Dermatologist)', more: ['Medical clinic', 'Doctor'] },
  'real-estate': { primary: 'Real estate agency', more: ['Real estate consultant'] },
  'local-service': { primary: 'Search for the exact trade, such as Plumber or Electrician', more: [] },
  coaching: { primary: 'Coaching center', more: ['Training center', 'Tutoring service'] },
  restaurant: { primary: 'Restaurant', more: ['Cafe', 'Takeaway restaurant'] },
  agency: { primary: 'Marketing agency', more: ['Consultant'] },
  other: { primary: 'Search for what your business mainly is, in one or two words', more: [] },
};
