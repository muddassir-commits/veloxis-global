import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { constructMetadata, SITE_URL } from '../../../lib/seo-config';
import { Breadcrumb } from '../../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../../components/sections/FaqAccordion';
import { ORG_ID } from '../../../lib/schema';
import GbpPostTool from './GbpPostTool';

const META = {
  title: 'Free Google Business Profile Post Writer: 30 Days of Posts',
  description:
    'Free Google Business Profile post generator: 30 days of Update, Offer and Event posts with button and photo idea, in English, Hindi or Hinglish. No sign-up.',
  path: '/tools/gbp-post-writer',
};

export const metadata: Metadata = constructMetadata(META);

const a = 'text-royal-blue font-semibold underline';

const features = [
  { title: '30 days or 12 posts', desc: 'Pick one post a day for 30 days, or a lighter plan of 12 posts, three a week. Every post has a date, so you can follow it like a calendar.' },
  { title: 'Update, Offer and Event', desc: 'Add your real offers and events with dates and the tool writes the launch post and a reminder. Everything else becomes Update posts about your services.' },
  { title: 'Google’s real buttons', desc: 'Book, Order online, Buy, Learn more, Sign up or Call now. Each post tells people to use the button, so no phone numbers or links go into the text.' },
  { title: 'A photo idea for every post', desc: 'What to shoot, with your own phone, in your own place. No stock photos. Shoot a dozen in one sitting and cover the whole month.' },
  { title: 'Not repetitive', desc: 'Services and themes rotate and the wording changes, so the posts do not read the same. The city is used naturally, not stuffed in.' },
  { title: 'Policy checks and Fix Kit', desc: 'Flags a missing offer end date, phone numbers, e-mails and links in text, risky claim words and missing photos, each with Google’s help page, steps and an AI prompt.' },
];

const faqs = [
  { question: 'What should I post on Google Business Profile?', answer: 'Three kinds of post: Updates (a service, a tip, a behind-the-scenes photo, an answer to a common question), Offers (a real deal with a title and start and end dates) and Events (something with a date). Use your own photos and keep each post about one thing.' },
  { question: 'How often should I post on Google Business Profile?', answer: 'Google does not set a number. Google says posts older than 6 months are archived unless you set a date range, so a regular rhythm keeps something recent on your profile. Two or three posts a week is a plan most small businesses can keep; the 12-post plan in this tool is exactly that.' },
  { question: 'Can I put my phone number in a Google Business Profile post?', answer: 'It is better not to. Google may remove posts with contact details it cannot verify for your business, including phone numbers, e-mail addresses and social handles. Add a Call now button instead: it uses the verified phone number on your profile.' },
  { question: 'How long can a Google Business Profile post be?', answer: 'Google’s post box accepts up to 1,500 characters, but short posts are easier to read on a phone. This tool aims for about 300 characters and shows a counter on every post. If Google’s limit changes, the box in your Business Profile always has the final say.' },
  { question: 'What buttons can I add to a Google post?', answer: 'The buttons Google shows when you add a post are Book, Order online, Buy, Learn more, Sign up and Call now. The button should lead to a page where the customer can complete that action. Offer posts get a View offer button automatically.' },
  { question: 'Do I need dates for an Offer post?', answer: 'Yes. Google needs a title and start and end dates (and times) for an Offer post. A coupon code, a link and terms are optional. If you add an offer without an end date, this tool flags it and shows how to fix it.' },
  { question: 'Is this tool using AI?', answer: 'No paid AI. Posts are built by rules from our own phrase lists in English, Hinglish and Hindi, so they are a safe starting point. Each post also has a ready-made prompt you can paste into ChatGPT, Claude or Gemini for more versions.' },
  { question: 'Are my details saved?', answer: 'The posts are written inside your browser. Your website address is sent only if you press “Read my website”. Only if you choose “Email me my posts” are your business details and lists sent to our server to build the email.' },
];

export default function GbpPostWriterPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/tools/gbp-post-writer#app`,
    name: 'Google Business Profile Post Writer',
    alternateName: 'Free Google Business Profile post generator',
    url: `${SITE_URL}/tools/gbp-post-writer`,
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
          <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }, { name: 'GBP Post Writer', href: '/tools/gbp-post-writer' }]} />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-container-max mx-auto px-gutter max-w-5xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free tool · No sign-up · Written in your browser
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">
            Google Business Profile Post Writer: 30 days of posts
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Tell us about your business and what you want to promote. You get a month of Google Business Profile posts, mixing Updates,
            Offers and Events, each with the right button and a photo idea. In English, Hindi or Hinglish. Copy each post, download a CSV or
            print the calendar.
          </p>
          <div className="mt-8">
            <GbpPostTool />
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
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">How to post on Google Business Profile, step by step</h2>
            <p>
              A post appears on your Business Profile in Google Search and Maps. It is a small, cheap way to show that your business is open
              and active, and to point people to the next step. Google explains the options in{' '}
              <a href="https://support.google.com/business/answer/7342169" target="_blank" rel="noopener noreferrer" className={a}>About posts</a>.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 1: Tell the tool about your business</h3>
            <p>
              Add your website and we read your business name, type and city, or type them in. Then list the services or products you want
              to promote, one per line. Add real offers and events with their dates if you have them.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 2: Pick the plan, language and button</h3>
            <p>
              Choose 30 days or 12 posts, English, Hindi or Hinglish, and the button that fits your business: Book for appointments, Order
              online for food, Buy for a store, Learn more for information, Sign up for classes and Call now for services people phone for.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 3: Edit, add a photo and publish</h3>
            <p>
              Read each post and make it true for your business. Then follow Google&rsquo;s steps to{' '}
              <a href="https://support.google.com/business/answer/7662907" target="_blank" rel="noopener noreferrer" className={a}>add a post</a>:
              open your profile, select Posts, Add post, choose Update, Offer or Event, add a photo and button, and post. You can also
              schedule a post for later.
            </p>

            <h3 className="text-xl font-bold text-slate-900">The rules every post follows</h3>
            <p>
              Google&rsquo;s{' '}
              <a href="https://support.google.com/business/answer/7213077" target="_blank" rel="noopener noreferrer" className={a}>posts content policy</a>{' '}
              says posts with unverified contact information may be removed and suggests a Call now button instead, so our posts never contain
              phone numbers, e-mail addresses or links. Posts also follow the{' '}
              <a href="https://support.google.com/contributionpolicy/answer/7400114" target="_blank" rel="noopener noreferrer" className={a}>Maps content policy</a>:
              no fake or misleading claims and nothing offered in return for reviews. Drafts avoid guarantees and cure claims. Clinics and
              other regulated businesses should also follow their own professional rules.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Posting is one part of the profile</h3>
            <p>
              Posts work best on a complete profile that also gets new reviews. Check your profile with our free{' '}
              <Link href="/tools/gbp-checklist" className={a}>Google Business Profile checklist</Link>, get your direct review link with the{' '}
              <Link href="/tools/google-review-link" className={a}>Google review link tool</Link>, answer reviews with the{' '}
              <Link href="/tools/review-reply-writer" className={a}>Review Reply Writer</Link>, read{' '}
              <Link href="/blog/what-to-post-on-google-business-profile" className={a}>what to post on Google Business Profile</Link>, see how we work with{' '}
              <Link href="/industries/local-business" className={a}>local businesses and clinics</Link>, or find more on the{' '}
              <Link href="/tools" className={a}>Free Tools page</Link>.
            </p>
          </article>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About the GBP Post Writer" badgeText="FAQ" description="How the posts are written and what happens to your details." />
    </>
  );
}
