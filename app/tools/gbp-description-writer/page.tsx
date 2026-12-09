import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { constructMetadata, SITE_URL } from '../../../lib/seo-config';
import { Breadcrumb } from '../../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../../components/sections/FaqAccordion';
import { ORG_ID } from '../../../lib/schema';
import GbpDescriptionTool from './GbpDescriptionTool';

const META = {
  title: 'Free Google Business Profile Description Writer (750 characters)',
  description:
    'Free Google Business Profile description generator: 3 versions within the 750-character limit, a services list and category ideas, in English, Hindi or Hinglish. No sign-up.',
  path: '/tools/gbp-description-writer',
};

export const metadata: Metadata = constructMetadata(META);

const a = 'text-royal-blue font-semibold underline';

const features = [
  { title: 'Three versions', desc: 'Warm, professional and short, each within Google’s 750-character limit, with a live counter you can edit against.' },
  { title: 'Google’s description rules', desc: 'No URLs or HTML, and details about your business instead of promotions, prices or sales. Rules from Google’s help page are separated from our own tips.' },
  { title: 'Checks your current text', desc: 'Paste your existing description and see problems: too long, a link, price or offer words, repeated keywords, missing city or services.' },
  { title: 'Services list', desc: 'A short description for every service you list, ready to paste under Edit profile > Services.' },
  { title: 'Category ideas', desc: 'A primary and a few additional category ideas to search for in Google’s category box. You always pick the exact name from Google’s own list.' },
  { title: 'Fix Kit', desc: 'For every problem: why it matters with Google’s help page, click-by-click steps and an AI prompt filled with your business details.' },
];

const faqs = [
  { question: 'How long can a Google Business Profile description be?', answer: 'Up to 750 characters. Google’s help page says not to exceed 750 characters in the description field. Spaces and punctuation count, and this tool shows a live counter on every version.' },
  { question: 'What should I write in my Google Business Profile description?', answer: 'Google suggests covering what you offer, what makes you special and how long you have been in business. Say it in plain sentences: what you are, your main services, the areas you serve and one true thing that makes you different.' },
  { question: 'Can I put a website link or phone number in the description?', answer: 'Not a link: Google says not to include URLs or HTML code. A phone number is not named on that page, but your profile already has a phone field and a website field, so we advise keeping both out of the description.' },
  { question: 'Can I mention offers or prices in the description?', answer: 'Google says to focus primarily on details about your business instead of promotions, prices or sales. Put real offers in an Offer post, which has start and end dates.' },
  { question: 'How much of the description do people see?', answer: 'We cannot give you a number from Google. As a readability tip we keep the most important facts, what you are, what you offer and where, in the first 250 characters, because many people read only the start.' },
  { question: 'Does a better description improve my ranking?', answer: 'Google does not say that the description changes your ranking, so we do not promise it. It is what a customer reads when they open your profile, so it should be clear, honest and complete.' },
  { question: 'Does the tool use AI?', answer: 'No paid AI. The descriptions are built by rules from our own phrase lists in English, Hinglish and Hindi, so they are a safe starting point. Each version also has a ready-made prompt you can paste into ChatGPT, Claude or Gemini for more versions.' },
  { question: 'Are my details saved?', answer: 'The descriptions are written inside your browser. Your website address is sent only if you press “Read my website”. Only if you choose “Email me my description kit” are your business details and lists sent to our server to build the email.' },
];

export default function GbpDescriptionWriterPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/tools/gbp-description-writer#app`,
    name: 'Google Business Profile Description Writer',
    alternateName: 'Free Google Business Profile description generator',
    url: `${SITE_URL}/tools/gbp-description-writer`,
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
          <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }, { name: 'GBP Description Writer', href: '/tools/gbp-description-writer' }]} />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-container-max mx-auto px-gutter max-w-5xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free tool · No sign-up · Written in your browser
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">
            Google Business Profile Description Writer
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Tell us about your business and get three Google Business Profile descriptions within the 750-character limit, a services list and
            category ideas. In English, Hindi or Hinglish. Paste your current description and we check it against Google&rsquo;s rules.
          </p>
          <div className="mt-8">
            <GbpDescriptionTool />
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">What the writer does</h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-bold text-slate-900">{f.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>

          <article className="mt-16 flex flex-col gap-5 text-slate-700 leading-relaxed">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">How to write and add your description, step by step</h2>
            <p>
              The description is the short text in the About part of your Business Profile in Google Search and Maps. Google explains the field,
              including the 750-character limit, in{' '}
              <a href="https://support.google.com/business/answer/3039617" target="_blank" rel="noopener noreferrer" className={a}>Edit your Business Profile</a>.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 1: Tell the tool about your business</h3>
            <p>
              Add your website and we read your business name, type and city, or type them in. Then list your main services, the areas you serve,
              how many years you have been in business (only if you know it) and one true thing that makes you different.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 2: Pick a version and make it true</h3>
            <p>
              Read the warm, professional and short versions. Edit the one you like and keep the counter at 750 or less. Check that every
              fact is true: the drafts are written by rules, not by a person who knows your business.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 3: Paste it into Google</h3>
            <p>
              Search Google for your business name while signed in to the account that manages it, then select Edit profile &gt; Business
              information &gt; Description, paste the text and save. In the Business Profile app, open Edit profile and look for Business
              information. Menu names can change, so use Google&rsquo;s help page if something looks different.
            </p>

            <h3 className="text-xl font-bold text-slate-900">The rules every description follows</h3>
            <p>
              Google&rsquo;s help page says to keep to 750 characters, not to include URLs or HTML code, and to focus on details about your
              business instead of promotions, prices or sales. Descriptions should also follow the{' '}
              <a href="https://support.google.com/contributionpolicy/answer/7400114" target="_blank" rel="noopener noreferrer" className={a}>Maps content policy</a>:
              no fake or misleading claims. Our own tips, which are not Google rules, are to put the key facts in the first 250 characters
              and to avoid phone numbers, ALL CAPS and repeated keywords.
            </p>

            <h3 className="text-xl font-bold text-slate-900">The description is one part of the profile</h3>
            <p>
              Check the rest of your profile with our free{' '}
              <Link href="/tools/gbp-checklist" className={a}>Google Business Profile checklist</Link>, write your updates with the{' '}
              <Link href="/tools/gbp-post-writer" className={a}>GBP Post Writer</Link>, get your direct review link with the{' '}
              <Link href="/tools/google-review-link" className={a}>Google review link tool</Link>, answer reviews with the{' '}
              <Link href="/tools/review-reply-writer" className={a}>Review Reply Writer</Link>, read{' '}
              <Link href="/blog/how-to-write-google-business-profile-description" className={a}>how to write a Google Business Profile description</Link>,
              see how we work with <Link href="/industries/local-business" className={a}>local businesses and clinics</Link>, or find more on the{' '}
              <Link href="/tools" className={a}>Free Tools page</Link>.
            </p>
          </article>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About the GBP Description Writer" badgeText="FAQ" description="How the descriptions are written and what happens to your details." />
    </>
  );
}
