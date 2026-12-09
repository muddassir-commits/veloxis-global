import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { constructMetadata, pageMeta, SITE_URL } from '../../../lib/seo-config';
import { Breadcrumb } from '../../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../../components/sections/FaqAccordion';
import { ORG_ID } from '../../../lib/schema';
import LeadFinderTool from './LeadFinderTool';

export const metadata: Metadata = constructMetadata(pageMeta.leadFinder);

const a = 'text-royal-blue font-semibold underline';

const features = [
  { title: '31 business types', desc: 'Clinics, dentists, gyms, salons, restaurants, real estate agents, coaching institutes, shops, CA firms, lawyers, trades and more.' },
  { title: 'Any city or locality', desc: 'Search a whole city like Noida or a locality like Koramangala, Bengaluru. Works in India, the UAE, the UK, the US and other countries.' },
  { title: 'Phone, website, email, address', desc: 'Whatever the open map has for each business, with a map link to check it. Rows with a phone and website come first.' },
  { title: 'Honest counts', desc: 'You see exactly how many have a phone, a website and an email. Nothing is padded or guessed.' },
  { title: 'Full list as CSV', desc: 'The first 25 show on screen. Every business (up to 500 per search) comes to your inbox as a CSV for Excel or Google Sheets.' },
  { title: 'Outreach Kit', desc: 'Research steps, first messages, a call script and a no-website angle, each with the official rules and an AI prompt filled with your search.' },
];

const faqs = [
  { question: 'Where does the Lead Finder get its data?', answer: 'From OpenStreetMap, the free world map that volunteers build and keep up to date. We find your city with OpenStreetMap’s Nominatim search and list the businesses inside it with the Overpass service. The data is under the Open Database Licence (ODbL), so the list keeps the “© OpenStreetMap contributors” credit.' },
  { question: 'Is this the same as scraping Google Maps?', answer: 'No. Google Maps data cannot be copied into lists under Google’s terms. This tool uses only open map data that may be reused with credit. The trade-off: open map data is thinner than Google in many Indian cities, so some businesses have no phone listed. Use the map link and Google Maps to fill the gaps by hand.' },
  { question: 'Why do so few businesses have a phone number?', answer: 'Volunteers add phone numbers only when they know them. In big metros and tourist areas the map is fuller; in smaller cities many listings have only a name and location. The tool shows the real counts so you know what you are getting before you download.' },
  { question: 'Can I send bulk WhatsApp messages to this list?', answer: 'No, and you should not. WhatsApp’s Business Policy asks for a person’s opt-in before you message them, and bulk cold messages can get your number restricted. In India, TRAI rules also cover unsolicited commercial calls and SMS. Start with a personal email or call, and move to WhatsApp after the business replies.' },
  { question: 'How do I find leads for my business for free?', answer: 'Pick the type of business that buys from you and the city you serve, run the search, check each result on Google Maps, and contact the best 10 a day with a short, personal message. The Outreach Kit below your results gives the steps and AI prompts for each part.' },
  { question: 'Why does it ask about my own business?', answer: 'So the outreach messages fit what you sell. If you add your website, the tool reads it to learn your business name, type, city and offer, shows you what it understood, and lets you correct it. It is optional.' },
  { question: 'Is it free? What do you store?', answer: 'Yes, free with no sign-up. Searches are not saved. If you ask for the full list by email, we save your name, email, phone (if given), your website (if given) and what you searched, so our team can send the list and follow up once.' },
];

export default function LeadFinderPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/tools/lead-finder#app`,
    name: 'Lead Finder',
    alternateName: 'Free business leads list by city with phone numbers',
    url: `${SITE_URL}/tools/lead-finder`,
    description: pageMeta.leadFinder.description,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any (web browser)',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    provider: { '@id': ORG_ID },
    inLanguage: 'en-IN',
    featureList: features.map((f) => f.title),
  };

  return (
    <>
      <SchemaMarkup schema={schema} />
      <section className="bg-slate-50 pt-16 lg:pt-[72px] border-b border-slate-100">
        <div className="max-w-container-max mx-auto px-gutter">
          <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }, { name: 'Lead Finder', href: '/tools/lead-finder' }]} />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free tool · No sign-up
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">
            Lead Finder: a free list of businesses in any city
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Pick the type of business you sell to and the city. In a few seconds see every matching business on the open map, with phone,
            website, email and address where the map has them. Get the full list as a CSV, plus an Outreach Kit with first messages and a
            call script written for your offer.
          </p>
          <div className="mt-8">
            <LeadFinderTool />
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">What the Lead Finder gives you</h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-bold text-slate-900">{f.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>

          <article className="mt-16 flex flex-col gap-5 text-slate-700 leading-relaxed">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">How to build a B2B lead list for free, without spamming anyone</h2>
            <p>
              If you sell to other businesses, such as software for clinics, supplies for salons or marketing for restaurants, your first
              customers are usually within a few kilometres. A lead list tells you who they are. The hard part is not the list: it is
              reaching the right people in a way they welcome. Here is a simple routine that works with this tool.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 1: Search the businesses that buy from you</h3>
            <p>
              Choose one business type and one city or locality. Narrow is better: &ldquo;dentists in Sector 18, Noida&rdquo; gives a list you
              can finish this week; &ldquo;all shops in Delhi&rdquo; does not. If the area is very large, the tool asks you to search a smaller one.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 2: Check every lead before you contact it</h3>
            <p>
              The list comes from{' '}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className={a}>OpenStreetMap</a>, which
              volunteers keep up to date, so some details are old and some phones are missing. Open each business on Google Maps, confirm it is
              open, copy the current phone and website, and note one real detail about it to use in your first message.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 3: Score and pick 10 a day</h3>
            <p>
              Give each business a fit score from 1 to 3 and start with the 3s. Ten good, personal contacts a day beat a hundred copy-paste
              messages, and they keep your email and phone number in good standing.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 4: Make first contact the right way</h3>
            <p>
              Start with a short, personal email or a polite call. Say who you are, mention one real thing about their business, ask one easy
              question and give an easy way to say no. Move to WhatsApp only after they reply: the{' '}
              <a href="https://business.whatsapp.com/policy" target="_blank" rel="noopener noreferrer" className={a}>WhatsApp Business Policy</a>{' '}
              asks for opt-in first. In India, follow the{' '}
              <a href="https://www.trai.gov.in/consumer-info/telecom/unsolicited-commercial-communication" target="_blank" rel="noopener noreferrer" className={a}>TRAI rules on unsolicited commercial communication</a>{' '}
              for calls and SMS.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 5: Use the Outreach Kit</h3>
            <p>
              Under your results, the Outreach Kit gives four ready steps: checking leads, first messages, a call script, and an approach for
              businesses with no website. Each has an AI prompt already filled with your search and your business. Paste it into ChatGPT, Claude
              or Gemini; it asks about your offer first instead of guessing.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 6: Follow up, then stop</h3>
            <p>
              Send one follow-up after a few days and one more a few days later, then stop. Note every reply and every &ldquo;no&rdquo; in your sheet,
              and never contact a business again after it says no. A good follow-up adds something useful rather than &ldquo;just checking in&rdquo;. See our{' '}
              <Link href="/blog/real-estate-lead-management" className={a}>lead management guide</Link> for how to track it.
            </p>

            <h3 className="text-xl font-bold text-slate-900">When a list is not the answer</h3>
            <p>
              Outbound works best for business-to-business offers. If your customers are the public, such as patients, shoppers or home buyers,
              you will get more from being found: a strong Google Business Profile, ads that send people to a page that converts, and fast
              WhatsApp replies. Check how your own site captures enquiries with the free{' '}
              <Link href="/tools/lead-leak-checker" className={a}>Lead Leak Checker</Link>, and see how we work with{' '}
              <Link href="/industries/local-business" className={a}>local businesses and clinics</Link>,{' '}
              <Link href="/industries/ecommerce" className={a}>e-commerce brands</Link> and{' '}
              <Link href="/industries/real-estate" className={a}>real estate</Link>. More free tools are on the{' '}
              <Link href="/tools" className={a}>Free Tools page</Link>.
            </p>
          </article>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About the Lead Finder" badgeText="FAQ" description="Where the data comes from and how to use the list well." />
    </>
  );
}
