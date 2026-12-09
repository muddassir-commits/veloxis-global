// Data for the WhatsApp Follow-up Message Writer (/tools/whatsapp-followup-writer).
// All message wording is written by us (templates, not statistics). Pure data, no runtime imports except types.
import type { BusinessType } from './businessProfile';

export interface FuType {
  id: string;
  label: string;
  /** Matching broad type from the shared business profile (used when the site is read). */
  base: BusinessType;
  /** What a customer of this business is called, in lower case. */
  who: string;
  /** What the booked slot is called. */
  slot: string;
  /** Default service when the visitor leaves it empty. */
  service: string;
}

export const FU_TYPES: FuType[] = [
  { id: 'clinic', label: 'Clinic / doctor', base: 'clinic', who: 'patient', slot: 'appointment', service: 'consultation' },
  { id: 'dentist', label: 'Dentist', base: 'clinic', who: 'patient', slot: 'appointment', service: 'dental check-up' },
  { id: 'skin-hair', label: 'Skin or hair clinic', base: 'clinic', who: 'client', slot: 'appointment', service: 'consultation' },
  { id: 'gym', label: 'Gym / fitness studio', base: 'local-service', who: 'member', slot: 'free trial', service: 'membership' },
  { id: 'salon', label: 'Salon / spa', base: 'local-service', who: 'client', slot: 'appointment', service: 'salon service' },
  { id: 'real-estate', label: 'Real estate', base: 'real-estate', who: 'buyer', slot: 'site visit', service: 'property' },
  { id: 'restaurant', label: 'Restaurant / cafe', base: 'restaurant', who: 'guest', slot: 'table booking', service: 'table or order' },
  { id: 'coaching', label: 'Coaching / classes', base: 'coaching', who: 'student', slot: 'demo class', service: 'course' },
  { id: 'interior', label: 'Interior designer', base: 'local-service', who: 'client', slot: 'design meeting', service: 'interior design' },
  { id: 'ecommerce', label: 'E-commerce store', base: 'ecommerce', who: 'customer', slot: 'order', service: 'order' },
  { id: 'plumber', label: 'Plumber / electrician / repair', base: 'local-service', who: 'customer', slot: 'service visit', service: 'repair visit' },
  { id: 'photographer', label: 'Photographer / events', base: 'local-service', who: 'client', slot: 'planning call', service: 'booking' },
  { id: 'travel', label: 'Travel / tours', base: 'local-service', who: 'traveller', slot: 'planning call', service: 'trip' },
  { id: 'car', label: 'Car service / dealer', base: 'local-service', who: 'customer', slot: 'service slot', service: 'car service' },
  { id: 'legal', label: 'Lawyer / CA / consultant', base: 'agency', who: 'client', slot: 'meeting', service: 'consultation' },
  { id: 'agency', label: 'Agency / B2B services', base: 'agency', who: 'client', slot: 'discovery call', service: 'project' },
  { id: 'school', label: 'School / admissions', base: 'coaching', who: 'parent', slot: 'campus visit', service: 'admission' },
  { id: 'wedding', label: 'Wedding / event venue', base: 'local-service', who: 'client', slot: 'venue visit', service: 'venue booking' },
  { id: 'jewellery', label: 'Jewellery / boutique shop', base: 'ecommerce', who: 'customer', slot: 'store visit', service: 'purchase' },
  { id: 'other', label: 'Other (generic)', base: 'local-service', who: 'customer', slot: 'appointment', service: 'enquiry' },
];

export function typeById(id: string): FuType {
  return FU_TYPES.find((t) => t.id === id) ?? FU_TYPES[FU_TYPES.length - 1];
}
export function cleanTypeId(v: unknown): string {
  return FU_TYPES.some((t) => t.id === v) ? String(v) : '';
}
/** Best specific type for a broad profile type read from a website. */
export function typeFromBase(base: string): string {
  return FU_TYPES.find((t) => t.base === base)?.id ?? '';
}

export type Source = 'website' | 'meta' | 'google' | 'instagram' | 'walkin' | 'referral';
export const SOURCES: { value: Source; label: string; en: string; hl: string }[] = [
  { value: 'website', label: 'Website form', en: 'sending an enquiry on our website', hl: 'website par enquiry bhejne' },
  { value: 'meta', label: 'Facebook / Instagram ad', en: 'your interest in our ad', hl: 'hamare ad mein interest dikhane' },
  { value: 'google', label: 'Google search or Maps', en: 'getting in touch from Google', hl: 'Google se contact karne' },
  { value: 'instagram', label: 'Instagram message', en: 'messaging us on Instagram', hl: 'Instagram par message karne' },
  { value: 'walkin', label: 'Walk-in / phone call', en: 'visiting or calling us', hl: 'aane ya call karne' },
  { value: 'referral', label: 'Referral', en: 'getting in touch through a referral', hl: 'reference se contact karne' },
];

export type Tone = 'friendly' | 'professional' | 'hinglish';
export const TONES: { value: Tone; label: string }[] = [
  { value: 'friendly', label: 'Friendly' },
  { value: 'professional', label: 'Professional' },
  { value: 'hinglish', label: 'Hinglish, short' },
];

export type NextStep = 'book' | 'consult' | 'call' | 'details';
export const NEXT_STEPS: { value: NextStep; label: string; en: string; pro: string; hl: string }[] = [
  { value: 'book', label: 'Book a visit or slot', en: 'Shall I book {aslot} for you? Tell me a day and time that suits you.', pro: 'Please let me know a convenient day and time and I will book your {slot}.', hl: 'Kya main aapka {slot} book kar doon? Aapko kaunsa din aur time theek rahega?' },
  { value: 'consult', label: 'Free consultation', en: 'We can do a free consultation first. Shall I fix a time?', pro: 'We offer a free consultation. Please share a convenient time and I will confirm it.', hl: 'Hum pehle free consultation kar sakte hain. Kab time theek rahega?' },
  { value: 'call', label: 'A quick call', en: 'A quick call may be easier. What is a good time to call you?', pro: 'I can explain the details on a short call. Please tell me a suitable time.', hl: 'Ek chhota call easy rahega. Aapko kis time call karun?' },
  { value: 'details', label: 'Send full details here', en: 'Shall I send the full details here on WhatsApp?', pro: 'I can share the full details here on WhatsApp. Shall I send them?', hl: 'Kya main poori details yahin WhatsApp par bhej doon?' },
];

export const OFFICIAL = {
  policy: 'https://business.whatsapp.com/policy',
  serviceWindow: 'https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages',
  pricing: 'https://developers.facebook.com/docs/whatsapp/pricing',
  greeting: 'https://faq.whatsapp.com/501866148528310',
  away: 'https://faq.whatsapp.com/2565868990219715',
  aboutBusiness: 'https://faq.whatsapp.com/641572844337957',
  clickToChat: 'https://faq.whatsapp.com/general/chats/how-to-use-click-to-chat/',
} as const;
