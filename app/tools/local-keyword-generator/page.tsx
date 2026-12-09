import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { constructMetadata, SITE_URL } from '../../../lib/seo-config';
import { Breadcrumb } from '../../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../../components/sections/FaqAccordion';
import { ORG_ID } from '../../../lib/schema';
import LocalKeywordTool from './LocalKeywordTool';

const META = {
  title: 'Free Local Keyword Generator: Service, City and Area Keyword Ideas',
  description:
    'Free local keyword generator: service plus city and area keyword ideas, “near me” and question keywords, with where to use each one. Ideas, not search volumes. No sign-up.',
  path: '/tools/local-keyword-generator',
};

export const metadata: Metadata = constructMetadata(META);

const a = 'text-royal-blue font-semibold underline';

const features = [
  { title: 'Service + city keywords', desc: 'Ideas like “dentist in Noida”, built from your services and your city.' },
  { title: 'Area keywords', desc: 'Ideas like “dentist in Sector 62 Noida”, built only from the localities you type. We never invent areas.' },
  { title: '“Near me” and modifiers', desc: 'Best, top, affordable, open now, 24 hours and near me, with a warning on the ones that must be true.' },
  { title: 'Question keywords', desc: 'Questions such as “how much does a root canal cost in Noida”, good for an FAQ or a short blog post.' },
  { title: 'Where to use each one', desc: 'Every idea shows where it fits: service page, page title, Business Profile description, posts, FAQ or blog.' },
  { title: 'Fix Kit', desc: 'For each job: why it matters with Google’s help pages, click-by-click steps and an AI prompt filled with your own keywords.' },
];

const faqs = [
  { question: 'What is a local keyword?', answer: 'A local keyword is a search phrase that includes a place, such as “dentist in Noida” or “interior designer in Sector 62”. People type them, or say them to their phone, when they want a business nearby.' },
  { question: 'Does this tool show search volume?', answer: 'No. We have no volume data and will not guess. The tool gives keyword ideas from patterns. To see real interest, use Google Keyword Planner, Google Trends and, once your site is live, Google Search Console. All three are free from Google.' },
  { question: 'Where should I use local keywords?', answer: 'In plain words where they fit: your page titles and headings, one page per main service, your Google Business Profile description and posts, the FAQ on your site and short blog posts. Write for a customer first. Repeating keywords in lists does not help people and can look spammy.' },
  { question: 'Can I put keywords in my Google Business Profile name?', answer: 'No. Google’s guidelines say the name should reflect your real-world name, and extra keywords or descriptors in it can get your profile suspended. Use the keywords in your description, posts and website instead.' },
  { question: 'Do keywords in my profile description or posts improve my ranking?', answer: 'Google does not say so, and we do not promise it. A clear description and posts make it easy for a customer to understand what you do and where. That is why we show where each idea fits instead of promising a result.' },
  { question: 'What does “near me” mean for my business?', answer: 'It is a phrase people type when they want something close to where they are. Google works out “near” from the searcher’s location. You cannot target it by repeating the words, so use it naturally in a post or heading, a few times at most.' },
  { question: 'Does the tool use AI or outside data?', answer: 'No AI and no paid keyword data. The ideas come from our own pattern lists for service, city, area, modifiers and questions. Each group also has a ready-made prompt you can paste into ChatGPT, Claude or Gemini for more ideas.' },
  { question: 'Are my details saved?', answer: 'The keywords are built inside your browser. Your website address is sent only if you press “Read my website”. Only if you choose “Email me my keyword kit” are your business details and lists sent to our server to build the email.' },
];

export default function LocalKeywordGeneratorPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/tools/local-keyword-generator#app`,
    name: 'Local Keyword Generator',
    alternateName: 'Free local keyword ideas generator',
    url: `${SITE_URL}/tools/local-keyword-generator`,
    description: META.description,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any (web browser)',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    provider: { '@id': ORG_ID },
    inLanguage: 'en-IN',
    featureList: features.map((f) => f.title),
  };
  const howTo = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to find local keywords for your business',
    description: 'Build keyword ideas from your services, city and areas, then check real interest in Google’s free tools.',
    step: [
      { '@type': 'HowToStep', name: 'Tell the tool about your business', text: 'Add your website so we read your business name, type and city, or type them in.' },
      { '@type': 'HowToStep', name: 'Add your services and areas', text: 'List your main services and the areas you really serve, and tick the service details you offer.' },
      { '@type': 'HowToStep', name: 'Read the keyword ideas', text: 'Choose the ideas that are true for your business, using the “where to use it” tags.' },
      { '@type': 'HowToStep', name: 'Check real interest', text: 'Paste a short list into Google Keyword Planner and compare phrases in Google Trends.' },
      { '@type': 'HowToStep', name: 'Use them in plain words', text: 'Put them in page titles, service pages, your Business Profile description and posts, and an FAQ.' },
    ],
  };

  return (
    <>
      <SchemaMarkup schema={schema} />
      <SchemaMarkup schema={howTo} />
      <section className="bg-slate-50 pt-16 lg:pt-[72px] border-b border-slate-100">
        <div className="max-w-container-max mx-auto px-gutter">
          <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }, { name: 'Local Keyword Generator', href: '/tools/local-keyword-generator' }]} />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-container-max mx-auto px-gutter max-w-5xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free tool · No sign-up · Built in your browser
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">
            Local Keyword Generator
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Add your services, city and areas and get local keyword ideas such as &ldquo;dentist in Sector 62 Noida&rdquo;, grouped by what the customer wants,
            with where to use each one. These are ideas, not search volumes: we show how to check real interest in Google&rsquo;s free tools.
          </p>
          <div className="mt-8">
            <LocalKeywordTool />
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">What the generator does</h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-bold text-slate-900">{f.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>

          <article className="mt-16 flex flex-col gap-5 text-slate-700 leading-relaxed">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">How to find and use local keywords, step by step</h2>
            <p>
              Local keywords are the phrases customers type when they want a business in a place. Google&rsquo;s{' '}
              <a href="https://developers.google.com/search/docs/fundamentals/seo-starter-guide" target="_blank" rel="noopener noreferrer" className={a}>SEO Starter Guide</a>{' '}
              says to make clear, useful pages for people. Use keywords to understand what people say, not to repeat words.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 1: Tell the tool about your business</h3>
            <p>
              Add your website and we read your business name, type and city, or type them in. Check what we found and correct anything that is wrong.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 2: Add your services and areas</h3>
            <p>
              List your main services in the words customers use, such as &ldquo;dentist&rdquo; or &ldquo;interior designer&rdquo;. Add the localities you really serve. We never
              invent areas. Then tick the service details you really offer, so every keyword is true for your business.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 3: Check real interest</h3>
            <p>
              The ideas come from patterns, so we cannot say how many people search for them. Paste a short list into{' '}
              <a href="https://support.google.com/google-ads/answer/7337243" target="_blank" rel="noopener noreferrer" className={a}>Google Keyword Planner</a>, compare phrases in{' '}
              <a href="https://trends.google.com/trends/" target="_blank" rel="noopener noreferrer" className={a}>Google Trends</a>, and once your site is live read the{' '}
              <a href="https://support.google.com/webmasters/answer/7576553" target="_blank" rel="noopener noreferrer" className={a}>Search Console performance report</a>.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 4: Use them in plain words</h3>
            <p>
              Put the main service and city in page titles and headings, give each main service its own page, and use a few words in your Business Profile
              description and posts. Never add keywords to your Business Profile name: Google&rsquo;s{' '}
              <a href="https://support.google.com/business/answer/3038177" target="_blank" rel="noopener noreferrer" className={a}>guidelines</a>{' '}
              say it must be your real-world name.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Keywords are one part of local search</h3>
            <p>
              Write your description with the{' '}
              <Link href="/tools/gbp-description-writer" className={a}>GBP Description Writer</Link>, plan your updates with the{' '}
              <Link href="/tools/gbp-post-writer" className={a}>GBP Post Writer</Link>, check the whole profile with the{' '}
              <Link href="/tools/gbp-checklist" className={a}>Google Business Profile checklist</Link>,
              see how we work with <Link href="/industries/local-business" className={a}>local businesses and clinics</Link>, or find more on the{' '}
              <Link href="/tools" className={a}>Free Tools page</Link>.
            </p>
          </article>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About the Local Keyword Generator" badgeText="FAQ" description="How the keyword ideas are made and what happens to your details." />
    </>
  );
}
