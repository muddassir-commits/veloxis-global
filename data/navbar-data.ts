// Header menu (components/layout/Navbar.tsx). Owner plan of record, 2 Dec 2026:
// Logo · Offer · Results · Blog · About · [Book a Call]. One offer page (/offer) replaces the Services and
// Industries dropdowns in the header; service, industry and real estate pages stay live for SEO and are linked
// from /offer, the footer and inside pages. servicesMenu / industriesMenu below are kept for other uses.

export type NavIcon = 'ads' | 'web' | 'seo' | 'automation' | 'ecommerce' | 'local' | 'realestate' | 'shopify' | 'cro' | 'retention' | 'amazon' | 'social';

export interface NavbarMenuItem {
  title: string;
  href: string;
  icon: NavIcon;
  description: string;
}

export interface NavbarMenu {
  /** Button label in the header */
  title: string;
  /** Section the button lights up for (pathname starts with it) */
  activePrefix: string;
  items: NavbarMenuItem[];
  /** "All services" / "All industries" link at the bottom of the panel */
  all: { title: string; href: string };
}

export const servicesMenu: NavbarMenu = {
  title: 'Services',
  activePrefix: '/services',
  items: [
    { title: 'E-commerce Marketing', href: '/services/ecommerce-marketing', icon: 'ecommerce', description: 'Your outsourced growth team for online stores' },
    { title: 'Meta & Google Ads', href: '/services/paid-ads', icon: 'ads', description: 'Campaigns judged on orders, not clicks' },
    { title: 'Shopify Development', href: '/services/shopify-development', icon: 'shopify', description: 'Stores built for phones and Indian buyers' },
    { title: 'Conversion Optimisation', href: '/services/conversion-rate-optimization', icon: 'cro', description: 'More orders from the traffic you already pay for' },
    { title: 'Email & WhatsApp Marketing', href: '/services/email-whatsapp-marketing', icon: 'retention', description: 'Cart recovery and repeat orders' },
    { title: 'Amazon Marketing', href: '/services/amazon-marketing', icon: 'amazon', description: 'Listings and ads run against your margin' },
    { title: 'Social Media Marketing', href: '/services/social-media-marketing', icon: 'social', description: 'Content plans, Reels and community replies' },
    { title: 'Websites & Landing Pages', href: '/services/high-converting-landing-pages', icon: 'web', description: 'Fast pages that turn visits into enquiries' },
    { title: 'SEO & Local SEO', href: '/services/seo', icon: 'seo', description: 'Search, Google Business Profile and Maps visibility' },
    { title: 'WhatsApp & AI Automation', href: '/services/ai-automation', icon: 'automation', description: 'Instant replies and follow-ups for every enquiry' },
  ],
  all: { title: 'All services', href: '/services' },
};

export const industriesMenu: NavbarMenu = {
  title: 'Industries',
  activePrefix: '/industries',
  items: [
    { title: 'E-commerce & D2C', href: '/industries/ecommerce', icon: 'ecommerce', description: 'More orders from your own online store' },
    { title: 'Local Businesses', href: '/industries/local-business', icon: 'local', description: 'Clinics, dentists, salons and home services' },
    { title: 'Real Estate', href: '/industries/real-estate', icon: 'realestate', description: 'Builders, brokers and channel partners' },
  ],
  all: { title: 'All industries', href: '/industries' },
};

/** Dropdowns shown in the header. Empty since 2 Dec 2026 (one offer page instead). */
export const navMenus: NavbarMenu[] = [];

/** Plain links after the two menus, in order. */
export const primaryLinks: { title: string; href: string; activeAlso?: string[] }[] = [
  { title: 'Offer', href: '/offer', activeAlso: ['/services', '/industries'] },
  { title: 'Results', href: '/case-studies' },
  { title: 'Blog', href: '/blog', activeAlso: ['/guides'] },
  { title: 'About', href: '/about' },
  { title: 'Free Tools', href: '/tools' },
];

/** The header's main button: the short audit form on /offer (Cal.com booking comes in the funnel step). */
export const freeAuditLink = { title: 'Book a Call', href: '/offer#book' };
