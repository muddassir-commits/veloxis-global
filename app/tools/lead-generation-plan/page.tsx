import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { constructMetadata, SITE_URL } from '../../../lib/seo-config';
import { Breadcrumb } from '../../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../../components/sections/FaqAccordion';
import { ORG_ID } from '../../../lib/schema';
import LeadPlanTool from './LeadPlanTool';

// Kept here (not in lib/seo-config pageMeta) so this tool's files stay self-contained.
const META = {
  title: 'Free Lead Generation Plan Builder: 30-Day Plan by Budget',
  description:
    'Free lead generation plan for your business: enter your city, budget and goal, get the channels in order, a budget split, a 30-day plan, ad copy and AI prompts.',
  path: '/tools/lead-generation-plan',
};

export const metadata: Metadata = constructMetadata(META);

const a = 'text-royal-blue font-semibold underline';

const features = [
  { title: 'Reads your business first', desc: 'Add your website and the tool works out your business name, type, city and what you sell. You see it and can correct it. No website? Just type the details.' },
  { title: 'Channels in the right order', desc: 'Google Business Profile, WhatsApp follow-up, reviews, a landing page, directories, Meta ads and Google Search ads, ordered for your goal and budget.' },
  { title: 'A clear budget split', desc: 'Your monthly budget split across one or two paid channels. It is labelled as a starting suggestion, never as an industry average.' },
  { title: '30-day action list', desc: 'Week by week: set up, launch, follow up, then measure your own cost per genuine lead and decide where next month’s money goes.' },
  { title: 'Ad copy drafts', desc: 'Meta primary text, headlines and buttons, plus Google Search headlines (30 characters) and descriptions (90 characters), written from your details.' },
  { title: 'Set-up kit with AI prompts', desc: 'Every channel has the official Google, Meta or WhatsApp help page, click-by-click steps and a detailed AI prompt filled with your business.' },
];

const faqs = [
  { question: 'How does the Lead Generation Plan Builder decide the channels?', answer: 'It follows fixed rules, not guesses. Free basics come first (Google Business Profile, WhatsApp follow-up, reviews, a landing page and directories for local businesses; a landing page and WhatsApp for online stores). Then your goal picks the paid channel: click-to-WhatsApp ads for WhatsApp chats, Meta lead ads for form leads, Google Search ads for calls and visits, Meta sales ads for online sales. A bigger budget adds a second paid channel.' },
  { question: 'Is the budget split a benchmark?', answer: 'No. It is our starting suggestion for how to divide your own budget so each channel gets enough money to learn. It is not an industry average and it does not predict results. After two to three weeks, move money to the channel that brings genuine leads at a lower cost, using the numbers from your own lead sheet.' },
  { question: 'Why does the tool not tell me how many leads I will get?', answer: 'Because nobody can honestly know that before you start. Results depend on your offer, prices, area, competition, ads and how fast you reply. The plan shows you how to measure your own cost per genuine lead instead of quoting an average that may not fit your business.' },
  { question: 'Can I make a plan with no ad budget?', answer: 'Yes. Enter 0 and the plan uses free channels only: Google Business Profile, WhatsApp Business, reviews and referrals, directories and your own page. You still get ad copy drafts for the day you are ready to test ads.' },
  { question: 'Why does it ask for my website?', answer: 'To understand your business before planning, so every step, ad draft and AI prompt fits what you actually sell. The tool reads the public home page only, shows you what it found and lets you correct it. The website is optional.' },
  { question: 'Who pays for the ads in this plan?', answer: 'You do, directly to Meta or Google, from your own ad accounts. The budget you enter is your ad spend. Each platform has its own minimum budgets and billing rules, linked from the steps.' },
  { question: 'Is it free? What do you store?', answer: 'Yes, free with no sign-up. Plans are not saved. If you ask for the plan by email, we save your name, email, phone (if given), website (if given) and the plan summary, so our team can send the PDF and follow up once.' },
];

export default function LeadPlanPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/tools/lead-generation-plan#app`,
    name: 'Lead Generation Plan Builder',
    alternateName: 'Free 30-day lead generation plan by budget and city',
    url: `${SITE_URL}/tools/lead-generation-plan`,
    description: META.description,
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
          <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }, { name: 'Lead Generation Plan Builder', href: '/tools/lead-generation-plan' }]} />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free tool · No sign-up
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">
            Lead Generation Plan Builder: your 30-day plan in a minute
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Tell us your business, city, monthly ad budget and what you want more of: calls, WhatsApp chats, form leads, visits or online
            sales. Get the channels in the right order, a suggested budget split, a week-by-week action list, ready ad copy and a set-up kit
            with official sources and AI prompts for every step.
          </p>
          <div className="mt-8">
            <LeadPlanTool />
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">What the plan gives you</h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-bold text-slate-900">{f.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>

          <article className="mt-16 flex flex-col gap-5 text-slate-700 leading-relaxed">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">How to plan lead generation for a small business</h2>
            <p>
              Most small businesses do not have a lead problem first; they have an order problem. They start ads before anyone answers
              WhatsApp, or send paid clicks to a homepage that does not say what to do next. A good plan fixes the order: be findable, be
              reachable, then pay to be seen.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 1: Be findable for free</h3>
            <p>
              If customers come to you or you serve an area, claim your{' '}
              <a href="https://support.google.com/business/answer/2911778" target="_blank" rel="noopener noreferrer" className={a}>Google Business Profile</a>{' '}
              first. Google says local results depend mainly on relevance, distance and prominence, and a complete profile with real photos and
              reviews helps (see{' '}
              <a href="https://support.google.com/business/answer/7091" target="_blank" rel="noopener noreferrer" className={a}>tips to improve your local ranking</a>).
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 2: Be reachable in minutes</h3>
            <p>
              Set up the free{' '}
              <a href="https://business.whatsapp.com/products/business-app" target="_blank" rel="noopener noreferrer" className={a}>WhatsApp Business app</a>{' '}
              with a greeting message, away message, quick replies and labels. Every channel in the plan sends people to talk to you, so a slow
              reply wastes the effort and the money.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 3: One page, one offer</h3>
            <p>
              Before paid ads, make one landing page for the one offer you will advertise, with WhatsApp and call buttons near the top. Google
              Ads counts{' '}
              <a href="https://support.google.com/google-ads/answer/2404197" target="_blank" rel="noopener noreferrer" className={a}>landing page experience</a>{' '}
              in Quality Score. Check the page’s tracking and forms with our free{' '}
              <Link href="/tools/lead-leak-checker" className={a}>Lead Leak Checker</Link>.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 4: Pick the paid channel that matches your goal</h3>
            <p>
              Want chats? Meta’s{' '}
              <a href="https://business.whatsapp.com/products/ads-that-click-to-whatsapp" target="_blank" rel="noopener noreferrer" className={a}>ads that click to WhatsApp</a>.
              Want form enquiries? Meta{' '}
              <a href="https://www.facebook.com/business/help/1481110642181372" target="_blank" rel="noopener noreferrer" className={a}>lead ads</a>.
              Want calls from people already searching? A{' '}
              <a href="https://support.google.com/google-ads/answer/9510373" target="_blank" rel="noopener noreferrer" className={a}>Google Search campaign</a>{' '}
              with a call asset. With a small budget, start with one channel; split it across two only when each can get enough money to learn.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 5: Measure with your own numbers</h3>
            <p>
              Log every enquiry in a simple sheet with the channel it came from. After a month, divide what you spent on each channel by its
              genuine leads. That is your cost per genuine lead, and it is the only figure that should move your budget. Need a list of
              businesses to sell to instead? Try the{' '}
              <Link href="/tools/lead-finder" className={a}>Lead Finder</Link>. See how we work with{' '}
              <Link href="/industries/local-business" className={a}>local businesses and clinics</Link>,{' '}
              <Link href="/industries/ecommerce" className={a}>e-commerce brands</Link> and{' '}
              <Link href="/industries/real-estate" className={a}>real estate</Link>, or browse all{' '}
              <Link href="/tools" className={a}>free tools</Link>.
            </p>
          </article>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About the Lead Generation Plan Builder" badgeText="FAQ" description="How the plan is made and how to use it well." />
    </>
  );
}
