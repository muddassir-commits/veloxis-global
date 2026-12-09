import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { constructMetadata, SITE_URL } from '../../../lib/seo-config';
import { Breadcrumb } from '../../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../../components/sections/FaqAccordion';
import { ORG_ID } from '../../../lib/schema';
import UtmBuilderTool from './UtmBuilderTool';

const meta = {
  title: 'Free UTM Builder: Tracking Links for Ads, WhatsApp, Email',
  description:
    'Free UTM link builder for Meta ads, Google Ads, Instagram, WhatsApp, email and QR codes. Checks GA4 rules, shows the channel, bulk CSV and a naming sheet.',
  path: '/tools/utm-builder',
};

export const metadata: Metadata = constructMetadata(meta);

const a = 'text-royal-blue font-semibold underline';

const features = [
  { title: 'Presets for where the link goes', desc: 'Meta ads, Google Ads, Instagram bio, Facebook post, WhatsApp, email, YouTube and QR or print. Source and medium fill in correctly.' },
  { title: 'Knows your business', desc: 'Give your website and the tool reads your business type and city to suggest campaign names. You can correct what it understood.' },
  { title: 'Checks against GA4 rules', desc: 'Catches capital letters, spaces, missing medium, mixed source names, links on your own site and personal data in links.' },
  { title: 'Shows the GA4 channel', desc: 'Tells you which default channel (Paid Social, Email, Organic Social and so on) the visit should land in.' },
  { title: 'Bulk mode and saved list', desc: 'Paste many rows, download a CSV, and keep your links in a list saved in your own browser.' },
  { title: 'Fix Kit for every warning', desc: 'What is wrong, click-by-click steps, and an AI prompt already filled with your link and business.' },
];

const faqs = [
  { question: 'What is a UTM link?', answer: 'A UTM link is a normal web address with a few tracking words added at the end, such as utm_source=instagram. When someone clicks it, Google Analytics 4 (GA4) records where the visit came from, so you can see which post, ad or email brought each lead.' },
  { question: 'Which UTM parameters should I always fill?', answer: 'Google’s GA4 help says to always use utm_source (the platform), utm_medium (the type of link, such as cpc or email) and utm_campaign (the promotion). utm_content, utm_term and utm_id are optional extras for telling ads or keywords apart.' },
  { question: 'Why must UTM values be lowercase?', answer: 'GA4 treats values as case sensitive, so “Facebook” and “facebook” appear as two different sources and split your numbers. Google’s help recommends lowercase as a standard practice. Pick one spelling per platform and keep it.' },
  { question: 'Which medium puts my traffic in the right GA4 channel?', answer: 'GA4’s default channel group uses rules on source and medium. For example, a paid medium such as cpc or paid_social with a social source lands in Paid Social, medium email lands in Email, and medium social lands in Organic Social. The rules are on Google’s “Default channel group” help page, and the tool shows its reading of them for each link.' },
  { question: 'Do I need UTM links for Google Ads?', answer: 'Usually not. With auto-tagging on, Google adds a gclid to each click, and Google’s help says that in GA4 auto-tagging takes priority over manual tagging. Use manual UTMs only if you have a reason, such as another tool that needs them.' },
  { question: 'Can I put UTM links on my own website?', answer: 'No. A UTM link on a menu or banner inside your own site starts a new visit and overwrites the real source, such as Google or Instagram. Use UTMs only on links outside your site. To count clicks on your own banners, use a GA4 event instead.' },
  { question: 'What do the {{campaign.name}} codes in the Meta preset mean?', answer: 'They are Meta’s dynamic URL parameters. Meta replaces each one with your real campaign, ad set or ad name when someone clicks, so you do not type names by hand. The names then appear in GA4 exactly as written in Ads Manager, so name your campaigns in lowercase with dashes.' },
  { question: 'Is it free? Do you store my links?', answer: 'Yes, free with no sign-up. Links are built in your browser and your saved list stays in your browser only. If you enter your website, our server reads its home page once to learn your business type and city; nothing is stored.' },
];

export default function UtmBuilderPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/tools/utm-builder#app`,
    name: 'UTM Builder',
    alternateName: 'Free UTM link builder for GA4',
    url: `${SITE_URL}/tools/utm-builder`,
    description: meta.description,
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
          <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }, { name: 'UTM Builder', href: '/tools/utm-builder' }]} />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free tool · No sign-up
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">
            UTM Builder: tracking links that GA4 reads correctly
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Build clean tracking links for your ads, Instagram bio, WhatsApp and email, so Google Analytics shows which one brought each
            lead. The tool checks every link against Google’s own rules and tells you how to fix mistakes.
          </p>
          <div className="mt-8">
            <UtmBuilderTool />
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">What the UTM Builder gives you</h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-bold text-slate-900">{f.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>

          <article className="mt-16 flex flex-col gap-5 text-slate-700 leading-relaxed">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">How to use UTM links so your reports can be trusted</h2>
            <p>
              A UTM link is your normal page address plus a few tracking words. When a visitor clicks it, GA4 reads those words and files the
              visit under the source, medium and campaign you chose. Done well, you can say &ldquo;this Instagram bio link brought most of this month’s enquiries&rdquo;.
              Done badly, your reports fill with &ldquo;(not set)&rdquo; and duplicate rows. Here is the simple routine.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 1: Fill the three basics every time</h3>
            <p>
              Google’s help page on{' '}
              <a href="https://support.google.com/analytics/answer/10917952" target="_blank" rel="noopener noreferrer" className={a}>custom campaign URLs</a>{' '}
              says to always use <strong>utm_source</strong> (the platform), <strong>utm_medium</strong> (the type of link) and{' '}
              <strong>utm_campaign</strong> (the promotion). The tool fills source and medium when you pick where the link goes.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 2: Choose a medium GA4 understands</h3>
            <p>
              GA4 sorts visits into channels using fixed rules, listed on its{' '}
              <a href="https://support.google.com/analytics/answer/9756891" target="_blank" rel="noopener noreferrer" className={a}>default channel group</a>{' '}
              page. A medium like <code>cpc</code> or <code>paid_social</code> counts as paid, <code>email</code> goes to Email and{' '}
              <code>social</code> goes to Organic Social. A medium GA4 does not know ends up in &ldquo;Unassigned&rdquo;.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 3: Keep one spelling for everything</h3>
            <p>
              Values are case sensitive, so use lowercase, dashes instead of spaces and one name per platform (facebook, not fb or Facebook).
              Download the naming-convention sheet and share it with whoever runs your ads.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 4: Never tag links inside your own website</h3>
            <p>
              A UTM link on your own menu or banner starts a new visit and hides where the person really came from. Use UTMs only on links
              that sit outside your site. To count clicks on your own banners, send a GA4 event instead.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 5: Let Meta and Google fill in what they can</h3>
            <p>
              For Meta ads, the tool offers{' '}
              <a href="https://www.facebook.com/business/help/1016122818401732" target="_blank" rel="noopener noreferrer" className={a}>Meta’s dynamic URL parameters</a>{' '}
              so campaign, ad set and ad names come from Ads Manager. For Google Ads, leave auto-tagging on: according to{' '}
              <a href="https://support.google.com/google-ads/answer/3095550" target="_blank" rel="noopener noreferrer" className={a}>Google’s auto-tagging help</a>,
              it takes priority over manual UTMs in GA4.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 6: Test one click before you publish</h3>
            <p>
              Click your new link yourself, then open GA4 Realtime and look for your source and medium. If it does not show, use the Fix Kit
              under the link. Then check how
              your site handles the enquiry with the free{' '}
              <Link href="/tools/lead-leak-checker" className={a}>Lead Leak Checker</Link>. More tools are on the{' '}
              <Link href="/tools" className={a}>Free Tools page</Link>.
            </p>
          </article>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About the UTM Builder" badgeText="FAQ" description="How UTM links work and how GA4 reads them." />
    </>
  );
}
