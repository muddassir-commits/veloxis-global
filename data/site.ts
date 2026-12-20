// Single source of truth for business facts used in copy, footer, schema and llms.txt.
// Veloxis Global is a service-area business: no public street address is published.
export const siteData = {
  name: "Veloxis Global",
  url: "https://www.veloxisglobal.com",
  phone: "+91-91940 20727",
  phoneRaw: "+919194020727",
  whatsapp: "+919194020727",
  email: "hello@veloxisglobal.com",
  // Shown wherever an address used to appear.
  address: "Based in Noida · Serving India, the UK & the US",
  // City we are based in (no street address: service-area business).
  baseCity: "Noida",
  areaServed: ["Noida", "Greater Noida", "Delhi NCR", "Lucknow", "Kanpur"],
  // Countries we take work from (schema areaServed). Agencies, local businesses and online brands abroad are served remotely (international focus from 1 Dec 2026).
  countriesServed: ["India", "United States", "United Kingdom", "Canada", "Australia", "United Arab Emirates"],
  // Legal venue referenced in the Terms of Service.
  jurisdiction: "Kanpur, Uttar Pradesh",
  // One definition used everywhere AI tools and search engines read about us (schema, llms.txt, About).
  definition:
    "Veloxis Global is a Noida-based e-commerce and D2C growth agency. It runs Meta and Google ads, builds Shopify stores and landing pages, runs Amazon and social media marketing, improves conversion rates, sets up email and WhatsApp retention, and handles SEO, measured on orders and cost per order rather than clicks. It also works with local businesses and real estate companies.",
  // Kept apart from any similarly named company in search results.
  disambiguation: "Indian e-commerce and D2C marketing agency. Not related to Veloxis Pharmaceuticals or VXI Global.",
  booking: "https://calendly.com/veloxis-global/30min",
  // Generic click-to-chat link: opens the WhatsApp AI desk +91 81155 12895 (back on 6 Dec 2026, owner: AI qualifies every chat); `phone` above is the
  // public NAP number. On-page WhatsApp buttons use components/ui/WhatsAppLink (page-specific message, data/whatsapp-messages.ts).
  whatsappLink: "https://wa.me/918115512895?text=Hi%20Veloxis%20Global%2C%20I%27d%20like%20a%20free%20marketing%20audit",
  logo: "https://www.veloxisglobal.com/images/logos/logo.png",
  // Square version for Google's logo and knowledge panel (wide logos get cropped or skipped).
  logoSquare: "https://www.veloxisglobal.com/images/logos/logo-square.png",
  socials: [
    "https://www.instagram.com/veloxisglobal/",
    "https://www.linkedin.com/company/111872222/",
    "https://www.facebook.com/veloxisglobal/",
    "https://x.com/veloxisglobal",
    "https://www.youtube.com/@veloxisglobal",
    "https://www.pinterest.com/veloxisglobal/",
  ],
  // Third-party listings that describe the agency. Joined to the socials in sameAs and listed in llms.txt
  // so search engines and AI tools can match every profile to one entity.
  profiles: [
    "https://clutch.co/profile/veloxis-global",
    "https://www.goodfirms.co/company/veloxis-global",
  ],
};
