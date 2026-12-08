// Business profile: every free tool first works out WHAT business it is looking at (owner rule,
// 9 Dec 2026), so results, fixes and AI prompts fit that business. Read from the page itself:
// structured data (Organization / LocalBusiness / Store), title, meta description, og:site_name,
// headings, address and phone numbers. What the visitor types always wins over what we guess;
// when the site can't be read, the tool asks the visitor for these fields instead.
// Pure functions, no network: shared by all tools.

export const BUSINESS_TYPES = [
  { value: 'ecommerce', label: 'E-commerce / D2C store' },
  { value: 'clinic', label: 'Clinic / healthcare' },
  { value: 'real-estate', label: 'Real estate' },
  { value: 'local-service', label: 'Local service business' },
  { value: 'coaching', label: 'Coaching / education' },
  { value: 'restaurant', label: 'Restaurant / cafe' },
  { value: 'agency', label: 'Agency / B2B services' },
  { value: 'other', label: 'Other' },
] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number]['value'];

export interface BusinessProfile {
  name: string;
  /** One line on what they offer, from meta description / schema (max 220 chars). */
  about: string;
  type: BusinessType | '';
  typeLabel: string;
  /** Where the type came from: what the visitor chose, or what we detected (with the reason). */
  typeSource: 'visitor' | 'detected' | 'unknown';
  typeReason: string;
  city: string;
  citySource: 'visitor' | 'detected' | 'unknown';
  phones: string[];
  /** Was the page readable? false = the tool must ask the visitor for the profile. */
  fromWebsite: boolean;
}

const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#8211;|&ndash;/g, '-').replace(/&#8217;|&rsquo;/g, "'").replace(/&nbsp;/g, ' ').replace(/&#\d+;/g, '');
const clean = (s: string | undefined, max = 220) => decode(String(s ?? '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim().slice(0, max);

function meta(html: string, key: string): string {
  const re = new RegExp(`<meta[^>]+(?:name|property)=["']${key}["'][^>]*>`, 'i');
  const tag = html.match(re)?.[0];
  return tag ? clean(tag.match(/content=["']([^"']*)["']/i)?.[1]) : '';
}

/** All JSON-LD objects on the page, flattened (@graph included). */
function jsonLd(html: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1].trim());
      const walk = (d: unknown) => {
        if (Array.isArray(d)) d.forEach(walk);
        else if (d && typeof d === 'object') {
          out.push(d as Record<string, unknown>);
          const g = (d as Record<string, unknown>)['@graph'];
          if (g) walk(g);
        }
      };
      walk(data);
    } catch {
      /* broken JSON-LD: ignore */
    }
  }
  return out;
}
const types = (o: Record<string, unknown>) => ([] as unknown[]).concat(o['@type'] ?? []).map(String);

// schema.org type -> our business type
const SCHEMA_TYPE: [RegExp, BusinessType][] = [
  [/^(Store|OnlineStore|OnlineBusiness|ClothingStore|ShoeStore|JewelryStore|Product|ProductGroup|Offer)$/i, 'ecommerce'],
  [/^(MedicalClinic|Dentist|Physician|Hospital|MedicalBusiness|MedicalOrganization|Optician|Pharmacy|HealthAndBeautyBusiness|DaySpa|BeautySalon)$/i, 'clinic'],
  [/^(RealEstateAgent|RealEstateListing|Residence|ApartmentComplex|SingleFamilyResidence|Accommodation)$/i, 'real-estate'],
  [/^(EducationalOrganization|School|CollegeOrUniversity|Course|EducationEvent)$/i, 'coaching'],
  [/^(Restaurant|FoodEstablishment|CafeOrCoffeeShop|Bakery|BarOrPub|FastFoodRestaurant)$/i, 'restaurant'],
  [/^(ProfessionalService|LegalService|AccountingService|HomeAndConstructionBusiness|Plumber|Electrician|HVACBusiness|AutoRepair|ExerciseGym|SportsActivityLocation|LocalBusiness|LodgingBusiness|TravelAgency)$/i, 'local-service'],
];

// Keyword fallback, scored on title + description + headings.
const KEYWORDS: [BusinessType, RegExp][] = [
  ['ecommerce', /\b(shop now|add to cart|buy online|free shipping|cash on delivery|\bcod\b|online store|d2c|collections?|best ?sellers?|checkout)\b/gi],
  ['clinic', /\b(clinic|hospital|doctor|dr\.|dental|dentist|skin|derma|hair transplant|physiotherapy|ivf|fertility|ayurved|homeopath|diagnostic|pathology|surgery|patients?|treatment|opd)\b/gi],
  ['real-estate', /\b(real estate|propert(y|ies)|flats?|apartments?|villas?|plots?|bhk|rera|builders?|developers?|residential|commercial space|possession)\b/gi],
  ['coaching', /\b(coaching|classes|academy|institute|courses?|admissions?|tuition|neet|jee|upsc|ielts|training|students?|batch(es)?)\b/gi],
  ['restaurant', /\b(restaurant|cafe|caf[ée]|menu|dine|dining|food delivery|cuisine|biryani|bakery|cloud kitchen|order food)\b/gi],
  ['agency', /\b(agency|marketing services|digital marketing|seo services|web design|software development|consulting|b2b|saas|it services)\b/gi],
  ['local-service', /\b(salon|spa|gym|fitness|interior|repair|services? in|pest control|packers|movers|plumb|electric|car wash|laundry|photograph|event|wedding|travel|tours?|hotel)\b/gi],
];

const INDIAN_CITIES = [
  'Mumbai', 'Delhi', 'New Delhi', 'Bengaluru', 'Bangalore', 'Hyderabad', 'Ahmedabad', 'Chennai', 'Kolkata', 'Pune', 'Jaipur', 'Surat', 'Lucknow',
  'Kanpur', 'Nagpur', 'Indore', 'Thane', 'Bhopal', 'Visakhapatnam', 'Patna', 'Vadodara', 'Ghaziabad', 'Ludhiana', 'Agra', 'Nashik', 'Faridabad',
  'Meerut', 'Rajkot', 'Varanasi', 'Srinagar', 'Aurangabad', 'Amritsar', 'Navi Mumbai', 'Prayagraj', 'Allahabad', 'Ranchi', 'Howrah', 'Coimbatore',
  'Jabalpur', 'Gwalior', 'Vijayawada', 'Jodhpur', 'Madurai', 'Raipur', 'Kota', 'Guwahati', 'Chandigarh', 'Mysuru', 'Mysore', 'Gurugram', 'Gurgaon',
  'Noida', 'Greater Noida', 'Kochi', 'Cochin', 'Thiruvananthapuram', 'Trivandrum', 'Bhubaneswar', 'Dehradun', 'Mohali', 'Udaipur', 'Mangaluru',
  'Mangalore', 'Goa', 'Panaji', 'Shimla', 'Jammu', 'Siliguri', 'Kozhikode', 'Calicut', 'Thrissur', 'Nellore', 'Tiruchirappalli', 'Salem', 'Hubli',
  'Belgaum', 'Belagavi', 'Ajmer', 'Bikaner', 'Jalandhar', 'Zirakpur', 'Panchkula', 'Sonipat', 'Haridwar', 'Rishikesh', 'Bareilly', 'Aligarh', 'Gorakhpur',
];
const CITY_RE = new RegExp(`\\b(${INDIAN_CITIES.map((c) => c.replace(/ /g, '\\s+')).join('|')})\\b`, 'gi');
const canonCity = (c: string) => INDIAN_CITIES.find((x) => x.toLowerCase() === c.replace(/\s+/g, ' ').toLowerCase()) ?? c;

export function labelFor(t: BusinessType | ''): string {
  return BUSINESS_TYPES.find((b) => b.value === t)?.label ?? '';
}
export function cleanBusinessType(b: unknown): BusinessType | '' {
  return BUSINESS_TYPES.some((t) => t.value === b) ? (b as BusinessType) : '';
}
export function cleanText(c: unknown, max = 60): string {
  return String(c ?? '').replace(/[^\p{L}\p{N} ,.&'\-()/]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export interface VisitorProfile {
  businessType?: string;
  city?: string;
  businessName?: string;
  about?: string;
}

/** Builds the profile from the page HTML (or from the visitor's answers only, when html is null). */
export function buildBusinessProfile(html: string | null, host: string, visitor: VisitorProfile = {}, extra: { isStorePlatform?: boolean } = {}): BusinessProfile {
  const vType = cleanBusinessType(visitor.businessType);
  const vCity = cleanText(visitor.city);
  const vName = cleanText(visitor.businessName, 100);
  const vAbout = cleanText(visitor.about, 220);

  if (!html) {
    return {
      name: vName || host,
      about: vAbout,
      type: vType,
      typeLabel: labelFor(vType),
      typeSource: vType ? 'visitor' : 'unknown',
      typeReason: vType ? 'You chose it.' : '',
      city: vCity,
      citySource: vCity ? 'visitor' : 'unknown',
      phones: [],
      fromWebsite: false,
    };
  }

  const ld = jsonLd(html);
  const org = ld.find((o) => types(o).some((t) => /Organization|Business|Store|Clinic|Restaurant|Agent|Service|School|Dentist|Physician|Hospital/i.test(t)));
  const siteName = meta(html, 'og:site_name');
  const title = clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 160);
  const description = meta(html, 'description') || meta(html, 'og:description');
  const h1 = clean(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1], 160);
  const h2s = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].slice(0, 8).map((m) => clean(m[1], 120)).join(' · ');

  // Title parts ("Best Skin Clinic in Pune | Glow Clinic"): prefer the part that matches the domain.
  const letters = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const hostKey = letters(host.split('.')[0]);
  const parts = title.split(/\s[|\-–—:·]\s/).map((t) => t.trim()).filter(Boolean);
  const titleName = parts.find((t) => letters(t) && (hostKey.includes(letters(t)) || letters(t).includes(hostKey))) ?? (parts.length > 1 ? parts[parts.length - 1] : parts[0]);
  const name = vName || clean(org?.name as string, 100) || siteName || titleName || host;
  const about = vAbout || clean((org?.description as string) || description || h1, 220);

  // Business type: visitor > schema.org type > keywords (> store platform).
  let type: BusinessType | '' = vType;
  let typeSource: BusinessProfile['typeSource'] = vType ? 'visitor' : 'unknown';
  let typeReason = vType ? 'You chose it.' : '';
  if (!type) {
    const allTypes = ld.flatMap(types);
    for (const [re, t] of SCHEMA_TYPE) {
      const hit = allTypes.find((x) => re.test(x));
      if (hit) {
        type = t;
        typeSource = 'detected';
        typeReason = `The site describes itself as "${hit}" in its structured data.`;
        break;
      }
    }
  }
  if (!type) {
    const text = `${title} ${description} ${h1} ${h2s}`;
    let best: [BusinessType | '', number, string[]] = ['', 0, []];
    for (const [t, re] of KEYWORDS) {
      const words = [...text.matchAll(re)].map((m) => m[0].toLowerCase());
      const n = words.length + (t === 'ecommerce' && extra.isStorePlatform ? 3 : 0);
      if (n > best[1]) best = [t, n, words];
    }
    if (best[0] && best[1] >= 2) {
      type = best[0];
      typeSource = 'detected';
      const words = [...new Set(best[2])].slice(0, 3);
      typeReason = words.length ? `Words on the page like “${words.join('”, “')}”.` : 'It runs on an online store platform.';
    } else if (extra.isStorePlatform) {
      type = 'ecommerce';
      typeSource = 'detected';
      typeReason = 'It runs on an online store platform.';
    }
  }

  // City: visitor > schema address > first Indian city named in title/description/address/footer.
  let city = vCity;
  let citySource: BusinessProfile['citySource'] = vCity ? 'visitor' : 'unknown';
  if (!city) {
    const addr = ld.map((o) => o.address).find(Boolean) as Record<string, unknown> | string | undefined;
    const locality = typeof addr === 'object' && addr ? clean(addr.addressLocality as string, 60) || clean(addr.addressRegion as string, 60) : '';
    const footer = html.slice(-30000);
    const fromText = `${typeof addr === 'string' ? addr : ''} ${title} ${description} ${h1} ${clean(footer, 20000)}`.match(CITY_RE)?.[0];
    city = locality || (fromText ? canonCity(fromText) : '');
    if (city) citySource = 'detected';
  }

  const phones = [...new Set([...html.matchAll(/(?:\+91[\s-]?|\b0)?([6-9]\d{4}[\s-]?\d{5})\b/g)].map((m) => m[1].replace(/\D/g, '')))].slice(0, 3);

  return { name, about, type, typeLabel: labelFor(type), typeSource, typeReason, city, citySource, phones, fromWebsite: true };
}

/** Lines that describe the business for AI prompts. */
export function profileLines(p: BusinessProfile): string[] {
  return [
    `Business name: ${p.name}`,
    `What it offers: ${p.about || 'not clear from the website (ask me)'}`,
    `Business type: ${p.typeLabel || 'not clear (ask me)'}${p.typeSource === 'detected' ? ' (detected from the website; correct me if wrong)' : ''}`,
    `City / market: ${p.city ? `${p.city}, India` : 'India (city not given, ask me)'}`,
  ];
}
