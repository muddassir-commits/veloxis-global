import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { constructMetadata, SITE_URL } from '../../../lib/seo-config';
import { Breadcrumb } from '../../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../../components/sections/FaqAccordion';
import { ORG_ID } from '../../../lib/schema';
import { GROUPS, ITEMS } from '../../../lib/tools/gbp-score-data';
import GbpTool from './GbpTool';

// Kept here (not in lib/seo-config pageMeta) so this tool's files stay self-contained.
const META = {
  title: 'Free Google Business Profile Score: Check Your Profile',
  description:
    'Free Google Business Profile checklist and score: 29 checks based on Google’s own guidelines, a website NAP check, the top 5 fixes and AI prompts for each.',
  path: '/tools/gbp-checklist',
};

export const metadata: Metadata = constructMetadata(META);

const a = 'text-royal-blue font-semibold underline';
const ext = { target: '_blank', rel: 'noopener noreferrer', className: a } as const;

const features = [
  { title: 'Reads your business first', desc: 'Add your website and the tool reads your business name, type, city and phone. You see it and can correct it. No website? Type the details.' },
  { title: '29 checks from Google’s own rules', desc: 'Basics, categories, description, hours, photos, services, posts, reviews, chat and booking, and the website link. Each one links to Google’s help page.' },
  { title: 'NAP check', desc: 'Compares the name, phone and city on your website with what your Google profile shows, and flags extra keywords in the business name.' },
  { title: 'A score and the top 5 fixes', desc: 'A score out of 100 with our weighting shown openly below, results by group, and the five fixes worth the most points first.' },
  { title: 'Fix Kit with AI prompts', desc: 'For every “No” or “Not sure”: why it matters, click-by-click steps in your profile, and a detailed AI prompt filled with your business details.' },
  { title: 'PDF report by email', desc: 'Every answer, the NAP check and the full Fix Kit in one PDF to share with your team. Optional.' },
];

const faqs = [
  { question: 'Does this tool read my Google Business Profile?', answer: 'No. It does not log in to your profile or use any Google API. You open your profile in another tab and answer each question yourself, so the score is only as accurate as your answers. The only thing we read is the public home page of your website, if you give it, for the business details and the NAP check.' },
  { question: 'Is the score a Google score?', answer: 'No. Google does not publish a profile score. This is our own weighting of how much each item matters for a complete, accurate profile, based on Google’s own guidelines and help pages. Every weight is shown on this page. A higher score does not guarantee a higher ranking.' },
  { question: 'How is the score worked out?', answer: 'Each item has points (shown next to it). “Yes” earns the points, “No” and “Not sure” earn none, and items that do not apply to you are left out. Your score is the points you earned divided by the points that apply to you, times 100.' },
  { question: 'What is a NAP check?', answer: 'NAP means name, address and phone. The tool compares the name, phone and city found on your website with what you type from your Google profile and shows where they differ. It also flags words in your Google name that look added, like the city or “best”, which Google’s guidelines do not allow.' },
  { question: 'Can I put keywords in my Google business name?', answer: 'No. Google’s guidelines say the name must match your real-world name and that including unnecessary information, such as marketing taglines, is not permitted. Put service words in your categories, services, description and posts instead.' },
  { question: 'How long can my Google Business Profile description be?', answer: 'Up to 750 characters. Google says to use it for useful information on your services and products, mission and history, and does not allow links, or a focus on promotions and prices.' },
  { question: 'Is it free? What do you store?', answer: 'Yes, free with no sign-up. Your answers are not saved. If you ask for the report by email, we save your name, email, phone (if given), website (if given) and a short summary of the score, so our team can send the PDF and follow up once.' },
];

const groupWeights = GROUPS.map((g) => ({ ...g, points: ITEMS.filter((i) => i.group === g.id).reduce((s, i) => s + i.weight, 0), count: ITEMS.filter((i) => i.group === g.id).length }));

export default function GbpChecklistPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/tools/gbp-checklist#app`,
    name: 'Google Business Profile Score',
    alternateName: 'Free Google Business Profile checklist',
    url: `${SITE_URL}/tools/gbp-checklist`,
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
          <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }, { name: 'Google Business Profile Score', href: '/tools/gbp-checklist' }]} />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free tool · No sign-up
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">
            Google Business Profile Score: check your profile against Google&rsquo;s own rules
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Answer 29 quick yes or no questions about your Google Business Profile, each tied to Google&rsquo;s own help pages. Compare your website
            with your profile, get a score out of 100, the top 5 fixes first, and click-by-click steps with a ready AI prompt for every item to fix.
          </p>
          <div className="mt-8">
            <GbpTool />
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">What the check gives you</h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-bold text-slate-900">{f.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>

          <h2 id="weights" className="mt-16 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">How the score is weighted</h2>
          <p className="mt-3 text-slate-700 leading-relaxed">
            These weights are <strong>our own judgement</strong> of how much each part matters for a complete, accurate profile. They are not a Google
            score and Google does not publish one. Items that do not apply to you (for example products, if you only offer services) are left out.
          </p>
          <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr><th className="px-4 py-2">Group</th><th className="px-4 py-2">Checks</th><th className="px-4 py-2">Points</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {groupWeights.map((g) => (
                  <tr key={g.id}><td className="px-4 py-2 text-slate-900">{g.label}</td><td className="px-4 py-2 text-slate-600">{g.count}</td><td className="px-4 py-2 font-semibold text-slate-900">{g.points}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <article className="mt-16 flex flex-col gap-5 text-slate-700 leading-relaxed">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">How to improve a Google Business Profile</h2>
            <p>
              Google says local results are based mainly on relevance, distance and prominence, and that &ldquo;businesses with complete and accurate
              info are more likely to show up in local search results&rdquo; (see{' '}
              <a href="https://support.google.com/business/answer/7091" {...ext}>tips to improve your local ranking</a>). You cannot change your distance
              from a searcher, but you can control the rest.
            </p>
            <h3 className="text-xl font-bold text-slate-900">1. Get the basics right</h3>
            <p>
              Verify the profile, keep the business as its primary owner, and use your real-world name with no added keywords. Google&rsquo;s{' '}
              <a href="https://support.google.com/business/answer/3038177" {...ext}>guidelines for representing your business</a> say that including
              unnecessary information in the name isn&rsquo;t permitted, and that the phone number must be under the business&rsquo;s direct control.
            </p>
            <h3 className="text-xl font-bold text-slate-900">2. Pick the most specific primary category</h3>
            <p>
              The primary category tells Google what you are. Google asks you to use as few categories as possible to describe your core business,
              and not to use categories as keywords (see{' '}
              <a href="https://support.google.com/business/answer/7249669" {...ext}>manage your business category</a>).
            </p>
            <h3 className="text-xl font-bold text-slate-900">3. Fill every section with real details</h3>
            <p>
              Write a description of up to 750 characters with no links or offers, set hours and special hours, list your services and products, and
              add real photos and short videos. Google&rsquo;s own page on how to{' '}
              <a href="https://support.google.com/business/answer/10515606" {...ext}>complete your Business Profile</a> says customers are &ldquo;70% more
              likely to visit and 50% more likely to consider purchasing from businesses with a complete Business Profile&rdquo;.
            </p>
            <h3 className="text-xl font-bold text-slate-900">4. Ask for reviews and reply to all of them</h3>
            <p>
              Google says more reviews and positive ratings can help local ranking, and that replying shows you value feedback. Make your review link and
              QR code with our free <Link href="/tools/google-review-link" className={a}>Google Review Link and QR</Link> tool, and draft polite replies
              with the <Link href="/tools/review-reply-writer" className={a}>Review Reply Writer</Link>. Never pay or give discounts for reviews.
            </p>
            <h3 className="text-xl font-bold text-slate-900">5. Keep it alive every month</h3>
            <p>
              Post an update every week or two, add new photos every month and check your hours before every holiday. Tag the website link with UTM
              parameters (build one with the <Link href="/tools/utm-builder" className={a}>UTM Builder</Link>) so you can see visits from the profile, and
              check the landing page with the <Link href="/tools/lead-leak-checker" className={a}>Lead Leak Checker</Link>. Read our{' '}
              <Link href="/blog/google-business-profile-checklist" className={a}>Google Business Profile checklist</Link> guide. See how we work
              with <Link href="/industries/local-business" className={a}>local businesses and clinics</Link>, or browse all{' '}
              <Link href="/tools" className={a}>free tools</Link>.
            </p>
          </article>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About the Google Business Profile Score" badgeText="FAQ" description="How the checklist and score work." />
    </>
  );
}
