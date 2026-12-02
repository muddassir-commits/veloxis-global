// /offer page content (owner plan of record, 2 Dec 2026): one offer, services become sections.
// No prices, no invented numbers, no client names. The promise is the owner's own wording.

export const offerLine = 'We fix your ads and tracking in 30 days.';
export const offerPromise = 'Month-to-month. If we miss the work we agreed, next month is free.';

export const offerProblems = [
  {
    title: 'Ads spend, but sales stay flat',
    desc: 'Campaigns built around clicks and reach instead of orders and enquiries, so budget goes up and results do not.',
  },
  {
    title: 'Tracking you cannot trust',
    desc: 'Pixel, Conversions API and GA4 counting the wrong things or counting twice, so Meta and Google optimise on bad data.',
  },
  {
    title: 'Leads go cold before anyone replies',
    desc: 'Pages that load slowly on phones, forms that leak, and no fast WhatsApp or email reply when someone does enquire.',
  },
];

export const offerSections = [
  {
    id: 'ads',
    title: 'Meta & Google ads',
    desc: 'We rebuild the account around your real goal (orders, leads or bookings), clean up audiences and budgets, and test new creative every week.',
    points: ['Account and campaign structure', 'Audiences, budgets and bidding', 'Weekly creative tests', 'Shopping, Performance Max and Amazon where they fit'],
    links: [
      { title: 'Meta & Google Ads', href: '/services/paid-ads' },
      { title: 'Amazon Marketing', href: '/services/amazon-marketing' },
    ],
  },
  {
    id: 'tracking',
    title: 'Tracking that counts the right things',
    desc: 'Meta Pixel with Conversions API, GA4 and Google Ads conversions set up so every order or lead is counted once and sent back to the ad platforms.',
    points: ['Meta Pixel + Conversions API', 'GA4 events and conversions', 'Google Ads conversion tracking', 'One simple weekly report'],
    links: [{ title: 'E-commerce Marketing', href: '/services/ecommerce-marketing' }],
  },
  {
    id: 'pages',
    title: 'Pages that turn visits into sales',
    desc: 'We fix the store or landing pages your ads send people to: speed on phones, clear offer, fewer steps to buy or enquire.',
    points: ['Landing pages for each campaign', 'Shopify fixes and builds', 'Checkout and form clean-up', 'Speed on mobile'],
    links: [
      { title: 'Websites & Landing Pages', href: '/services/high-converting-landing-pages' },
      { title: 'Shopify Development', href: '/services/shopify-development' },
      { title: 'Conversion Optimisation', href: '/services/conversion-rate-optimization' },
    ],
  },
  {
    id: 'follow-up',
    title: 'Fast follow-up on every lead',
    desc: 'Instant WhatsApp and email replies, cart recovery and follow-ups, so people who showed interest hear from you in minutes, not days.',
    points: ['Instant WhatsApp reply to enquiries', 'Abandoned cart and follow-up emails', 'Simple lead list your team can use', 'Repeat-order messages'],
    links: [
      { title: 'Email & WhatsApp Marketing', href: '/services/email-whatsapp-marketing' },
      { title: 'WhatsApp & AI Automation', href: '/services/ai-automation' },
    ],
  },
];

/** Search, social and local SEO stay available as add-ons; they are not part of the 30-day fix. */
export const offerAddOns = [
  { title: 'SEO & Local SEO', href: '/services/seo' },
  { title: 'Social Media Marketing', href: '/services/social-media-marketing' },
];

export const offerSteps = [
  {
    title: 'Free audit',
    desc: 'You fill the short form. We review your ads, tracking, pages and follow-up and show you what is broken, with screenshots.',
  },
  {
    title: 'Plan',
    desc: 'A short call. We agree in writing on the exact work for the first 30 days and what you will see at the end of it.',
  },
  {
    title: '30-day fix',
    desc: 'We do the agreed work and report every week. If we miss what we agreed, the next month is free.',
  },
];

export const offerTerms = [
  'Month-to-month, no lock-in',
  'You own your ad accounts and pay ad spend directly to Meta and Google',
  'The work for each month is agreed in writing before we start',
  'Miss the agreed work and the next month is free',
];

export const budgetOptions = [
  'Not running ads yet',
  'Under ₹50,000 a month',
  '₹50,000 to ₹2 lakh a month',
  '₹2 lakh to ₹5 lakh a month',
  'More than ₹5 lakh a month',
];

export const offerFaqs = [
  {
    question: 'What exactly do you fix in the 30 days?',
    answer:
      'Your ads, your tracking and the path from ad to sale: the pages people land on and how fast leads get a reply. After the free audit we write down the exact list of work for the first 30 days, so you know what you are paying for before we start.',
  },
  {
    question: 'What does "next month free" mean?',
    answer:
      'Before we start, we agree in writing on the work for the month. If we do not deliver that work, you do not pay for the next month. It is a promise about the work we do, not a promise of a sales number, because sales also depend on your product, prices and stock.',
  },
  {
    question: 'Do you guarantee results or work on commission?',
    answer:
      'No. Nobody can honestly promise a sales number from ads. We promise the work, report on it every week and stay month-to-month, so you can stop whenever it is not worth it.',
  },
  {
    question: 'Who owns the ad accounts and data?',
    answer:
      'You do. We work inside your Meta, Google and store accounts with access you give us, and you pay ad spend directly to the platforms. If you stop, everything stays with you.',
  },
  {
    question: 'Who is this for?',
    answer:
      'E-commerce and D2C brands first, including Shopify stores. Local businesses, clinics and real estate teams that run ads for enquiries can use the same offer.',
  },
  {
    question: 'How much does it cost?',
    answer:
      'It depends on how many channels and pages we need to fix, so we quote after the free audit. Ad spend is separate and paid by you directly to Meta and Google.',
  },
];
