// Data for the WhatsApp Link and QR tool: country list and pre-filled message templates.
// Message templates are plain wording written by us (not statistics). Pure data, no imports of runtime code.

export interface Country {
  id: string;
  label: string;
  dial: string;
  /** Allowed length of the number WITHOUT the country code (after removing a leading 0). */
  min: number;
  max: number;
}

export const COUNTRIES: Country[] = [
  { id: 'IN', label: 'India (+91)', dial: '91', min: 10, max: 10 },
  { id: 'AE', label: 'United Arab Emirates (+971)', dial: '971', min: 9, max: 9 },
  { id: 'GB', label: 'United Kingdom (+44)', dial: '44', min: 10, max: 10 },
  { id: 'US', label: 'United States (+1)', dial: '1', min: 10, max: 10 },
  { id: 'CA', label: 'Canada (+1)', dial: '1', min: 10, max: 10 },
  { id: 'SA', label: 'Saudi Arabia (+966)', dial: '966', min: 9, max: 9 },
  { id: 'SG', label: 'Singapore (+65)', dial: '65', min: 8, max: 8 },
  { id: 'AU', label: 'Australia (+61)', dial: '61', min: 9, max: 9 },
  { id: 'NP', label: 'Nepal (+977)', dial: '977', min: 10, max: 10 },
  { id: 'BD', label: 'Bangladesh (+880)', dial: '880', min: 10, max: 10 },
  { id: 'OTHER', label: 'Other country (type the full number with country code)', dial: '', min: 7, max: 15 },
];

export type Goal = 'book' | 'quote' | 'order' | 'product' | 'visit' | 'general';
export const GOALS: { value: Goal; label: string }[] = [
  { value: 'book', label: 'Book an appointment or slot' },
  { value: 'quote', label: 'Ask for a price or quote' },
  { value: 'order', label: 'Place an order' },
  { value: 'product', label: 'Ask about a product' },
  { value: 'visit', label: 'Visit the store or site' },
  { value: 'general', label: 'General enquiry' },
];

export type Lang = 'en' | 'hinglish' | 'hi';
export const LANGS: { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'hinglish', label: 'Hinglish' },
  { value: 'hi', label: 'हिन्दी' },
];

/** What the customer is asking about, by business type (used inside the message). */
const SUBJECT: Record<string, { en: string; hl: string; hi: string }> = {
  ecommerce: { en: 'a product from your store', hl: 'aapke store ke ek product', hi: 'आपके स्टोर के एक प्रोडक्ट' },
  clinic: { en: 'a consultation', hl: 'consultation', hi: 'कंसल्टेशन' },
  'real-estate': { en: 'a property', hl: 'ek property', hi: 'एक प्रॉपर्टी' },
  'local-service': { en: 'your service', hl: 'aapki service', hi: 'आपकी सर्विस' },
  coaching: { en: 'a course or class', hl: 'ek course ya class', hi: 'एक कोर्स या क्लास' },
  restaurant: { en: 'a table or an order', hl: 'table ya order', hi: 'टेबल या ऑर्डर' },
  agency: { en: 'your services', hl: 'aapki services', hi: 'आपकी सर्विसेज़' },
  other: { en: 'your products or services', hl: 'aapke products ya services', hi: 'आपके प्रोडक्ट या सर्विस' },
};

/**
 * Pre-filled first message the CUSTOMER sends to the business. Written from the customer's side.
 * No personal details are asked for: the customer chooses what to share after the chat opens.
 */
export function buildPrefill(goal: Goal, lang: Lang, businessType: string, businessName: string): string {
  const s = SUBJECT[businessType] ?? SUBJECT.other;
  const n = businessName.trim();
  if (lang === 'hinglish') {
    const m: Record<Goal, string> = {
      book: `Hi${n ? ` ${n}` : ''}, mujhe ${s.hl} ke liye appointment book karni hai. Kaunsa time available hai?`,
      quote: `Hi${n ? ` ${n}` : ''}, mujhe ${s.hl} ka price aur details jaanne hain.`,
      order: `Hi${n ? ` ${n}` : ''}, mujhe order dena hai. Kaise karein?`,
      product: `Hi${n ? ` ${n}` : ''}, mujhe ${s.hl} ke baare mein jaankari chahiye. Kya available hai?`,
      visit: `Hi${n ? ` ${n}` : ''}, main aana chahta hoon. Address aur timing bata dijiye.`,
      general: `Hi${n ? ` ${n}` : ''}, mujhe aapse kuch poochna hai.`,
    };
    return m[goal];
  }
  if (lang === 'hi') {
    const m: Record<Goal, string> = {
      book: `नमस्ते${n ? ` ${n}` : ''}, मुझे ${s.hi} के लिए अपॉइंटमेंट बुक करनी है। कौन सा समय उपलब्ध है?`,
      quote: `नमस्ते${n ? ` ${n}` : ''}, मुझे ${s.hi} की कीमत और जानकारी चाहिए।`,
      order: `नमस्ते${n ? ` ${n}` : ''}, मुझे ऑर्डर देना है। कैसे करूँ?`,
      product: `नमस्ते${n ? ` ${n}` : ''}, मुझे ${s.hi} के बारे में जानकारी चाहिए। क्या उपलब्ध है?`,
      visit: `नमस्ते${n ? ` ${n}` : ''}, मैं आना चाहता हूँ। कृपया पता और समय बताइए।`,
      general: `नमस्ते${n ? ` ${n}` : ''}, मुझे आपसे कुछ पूछना है।`,
    };
    return m[goal];
  }
  const m: Record<Goal, string> = {
    book: `Hi${n ? ` ${n}` : ''}, I would like to book an appointment for ${s.en}. What times are available?`,
    quote: `Hi${n ? ` ${n}` : ''}, I would like the price and details for ${s.en}.`,
    order: `Hi${n ? ` ${n}` : ''}, I would like to place an order. How do I do it?`,
    product: `Hi${n ? ` ${n}` : ''}, I would like to know more about ${s.en}. Is it available?`,
    visit: `Hi${n ? ` ${n}` : ''}, I would like to visit. Could you share the address and timings?`,
    general: `Hi${n ? ` ${n}` : ''}, I have a question for you.`,
  };
  return m[goal];
}

/** Where the link will be placed: appended to the message as ref text so the owner can tell sources apart. */
export const PLACES = [
  { id: 'website', label: 'Website button' },
  { id: 'instagram', label: 'Instagram bio' },
  { id: 'gbp', label: 'Google Business Profile' },
  { id: 'print', label: 'Printed QR (shop, card, bill)' },
  { id: 'email', label: 'Email signature' },
] as const;

export const QR_SIZES = [
  { id: 'bill', label: 'Bill / visiting card', note: 'about 2.5 cm wide on print', px: 300 },
  { id: 'tent', label: 'Table tent / flyer', note: 'about 5 cm wide on print', px: 600 },
  { id: 'counter', label: 'Counter card / A5 poster', note: 'about 8 to 10 cm wide', px: 1200 },
] as const;

export const OFFICIAL = {
  clickToChat: 'https://faq.whatsapp.com/general/chats/how-to-use-click-to-chat/',
  greeting: 'https://faq.whatsapp.com/501866148528310',
  away: 'https://faq.whatsapp.com/2565868990219715',
  aboutBusiness: 'https://faq.whatsapp.com/641572844337957',
  downloadBusiness: 'https://faq.whatsapp.com/665643701880397',
  moveToBusiness: 'https://faq.whatsapp.com/3059780464322392',
  policy: 'https://business.whatsapp.com/policy',
  brand: 'https://www.meta.com/brand/resources/whatsapp/whatsapp-brand/',
} as const;
