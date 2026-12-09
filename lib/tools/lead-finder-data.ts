// Lead Finder choices, shared by the page (client) and the search (server). Pure data, no imports.
// Each business type maps to OpenStreetMap tags (https://wiki.openstreetmap.org/wiki/Map_features).

/** Business types a visitor can search, each mapped to OpenStreetMap tags. */
export const CATEGORIES = [
  { value: 'clinic', label: 'Clinics and doctors', tags: [['amenity', 'clinic'], ['amenity', 'doctors']] },
  { value: 'dentist', label: 'Dentists', tags: [['amenity', 'dentist']] },
  { value: 'hospital', label: 'Hospitals', tags: [['amenity', 'hospital']] },
  { value: 'physio', label: 'Physiotherapy', tags: [['healthcare', 'physiotherapist']] },
  { value: 'pharmacy', label: 'Pharmacies / chemists', tags: [['amenity', 'pharmacy']] },
  { value: 'optician', label: 'Opticians', tags: [['shop', 'optician']] },
  { value: 'vet', label: 'Vets and pet clinics', tags: [['amenity', 'veterinary']] },
  { value: 'gym', label: 'Gyms and fitness centres', tags: [['leisure', 'fitness_centre']] },
  { value: 'salon', label: 'Salons and beauty parlours', tags: [['shop', 'hairdresser'], ['shop', 'beauty']] },
  { value: 'restaurant', label: 'Restaurants', tags: [['amenity', 'restaurant']] },
  { value: 'cafe', label: 'Cafes', tags: [['amenity', 'cafe']] },
  { value: 'bakery', label: 'Bakeries and sweet shops', tags: [['shop', 'bakery'], ['shop', 'confectionery']] },
  { value: 'hotel', label: 'Hotels and guest houses', tags: [['tourism', 'hotel'], ['tourism', 'guest_house']] },
  { value: 'real-estate', label: 'Real estate agents', tags: [['office', 'estate_agent']] },
  { value: 'coaching', label: 'Coaching and training institutes', tags: [['amenity', 'training'], ['amenity', 'prep_school'], ['amenity', 'language_school'], ['amenity', 'music_school']] },
  { value: 'school', label: 'Schools', tags: [['amenity', 'school']] },
  { value: 'clothes', label: 'Clothing and boutiques', tags: [['shop', 'clothes'], ['shop', 'boutique']] },
  { value: 'jewellery', label: 'Jewellers', tags: [['shop', 'jewelry']] },
  { value: 'mobile', label: 'Mobile and electronics shops', tags: [['shop', 'mobile_phone'], ['shop', 'electronics']] },
  { value: 'furniture', label: 'Furniture and interiors', tags: [['shop', 'furniture'], ['shop', 'interior_decoration']] },
  { value: 'hardware', label: 'Hardware and building material', tags: [['shop', 'hardware'], ['shop', 'doityourself'], ['shop', 'trade']] },
  { value: 'grocery', label: 'Supermarkets and grocery', tags: [['shop', 'supermarket'], ['shop', 'convenience']] },
  { value: 'car-repair', label: 'Car repair and service', tags: [['shop', 'car_repair']] },
  { value: 'car-dealer', label: 'Car and bike dealers', tags: [['shop', 'car'], ['shop', 'motorcycle']] },
  { value: 'travel', label: 'Travel agents', tags: [['shop', 'travel_agency'], ['office', 'travel_agent']] },
  { value: 'lawyer', label: 'Lawyers', tags: [['office', 'lawyer']] },
  { value: 'accountant', label: 'Accountants / CA firms', tags: [['office', 'accountant'], ['office', 'tax_advisor']] },
  { value: 'architect', label: 'Architects', tags: [['office', 'architect']] },
  { value: 'insurance', label: 'Insurance agents', tags: [['office', 'insurance']] },
  { value: 'it', label: 'IT and software companies', tags: [['office', 'it'], ['office', 'telecommunication']] },
  { value: 'trades', label: 'Plumbers, electricians, carpenters', tags: [['craft', 'plumber'], ['craft', 'electrician'], ['craft', 'carpenter']] },
] as const;
export type CategoryValue = (typeof CATEGORIES)[number]['value'];

export const COUNTRIES = [
  { value: 'in', label: 'India' },
  { value: 'ae', label: 'UAE' },
  { value: 'gb', label: 'United Kingdom' },
  { value: 'us', label: 'United States' },
  { value: 'ca', label: 'Canada' },
  { value: 'au', label: 'Australia' },
  { value: '', label: 'Other / any country' },
] as const;

