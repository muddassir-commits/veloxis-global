import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Wrench } from 'lucide-react';
import { constructMetadata, pageMeta, SITE_URL } from '../../lib/seo-config';
import { Breadcrumb } from '../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../components/ui/SchemaMarkup';
import { ORG_ID } from '../../lib/schema';
import { freeTools } from '../../data/tools';
import { FaqAccordion } from '../../components/sections/FaqAccordion';

const faqs = [
  { question: 'Are these marketing tools really free?', answer: 'Yes. Every tool on this page is free to use with no sign-up. You see the full result on screen. Some tools offer to email you a PDF copy of the report, which is optional.' },
  { question: 'Who are these tools for?', answer: 'Business owners, marketers and small agencies, mainly in India: online stores, clinics, real estate, coaching, restaurants and local service businesses. The fixes are written for non-technical people, with Indian phone formats, WhatsApp and ₹ in mind.' },
  { question: 'How is this different from other free SEO or tracking checkers?', answer: 'Each tool first reads your website to understand what business you run, then gives a fix for every problem: plain steps for your platform (Shopify, WordPress, Wix and others), the official Google or Meta help page, and a detailed AI prompt already filled with your details.' },
  { question: 'What happens to the website I enter?', answer: 'The tool reads the public page once to run the checks and shows you the result. The result is not saved unless you ask for the report by email.' },
];

export const metadata: Metadata = constructMetadata(pageMeta.tools);

export default function ToolsHubPage() {
  const live = freeTools.filter((t) => t.status === 'live');
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${SITE_URL}/tools#page`,
    name: 'Free marketing tools',
    url: `${SITE_URL}/tools`,
    description: pageMeta.tools.description,
    publisher: { '@id': ORG_ID },
    inLanguage: 'en-IN',
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: live.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, url: `${SITE_URL}${t.href}` })),
    },
  };

  return (
    <>
      <SchemaMarkup schema={schema} />
      <section className="bg-slate-50 pt-16 lg:pt-[72px] border-b border-slate-100">
        <div className="max-w-container-max mx-auto px-gutter">
          <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }]} />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-container-max mx-auto px-gutter max-w-5xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free · No sign-up
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">Free marketing tools for Indian businesses</h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
            Tools that find why leads are not coming, or not genuine, and show you how to fix it. Each tool first reads your website to
            understand your business, then gives a Pass, Warning or Fail for every check, with click-by-click steps, links to the official
            Google and Meta help pages, and a ready AI prompt filled with your own details.
          </p>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {freeTools.map((t) =>
              t.status === 'live' && t.href ? (
                <Link key={t.slug} href={t.href} className="group rounded-2xl border border-slate-200 bg-white p-6 hover:border-royal-blue hover:shadow-md transition">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Live</span>
                  <h2 className="mt-2 font-bold text-slate-900 text-lg">{t.name}</h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t.desc}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-royal-blue">
                    Use the tool <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              ) : (
                <div key={t.slug} className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6">
                  <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <Wrench className="w-3.5 h-3.5" aria-hidden="true" /> Coming soon
                  </span>
                  <h2 className="mt-2 font-bold text-slate-700 text-lg">{t.name}</h2>
                  <p className="mt-2 text-sm text-slate-500 leading-relaxed">{t.desc}</p>
                </div>
              ),
            )}
          </div>

          <div className="mt-14 rounded-2xl bg-slate-900 p-8 text-white">
            <h2 className="text-2xl font-extrabold">Rather have someone fix it for you?</h2>
            <p className="mt-2 text-slate-300">Our team checks your tracking, forms, ads and lead follow-up by hand, then shows you what to fix first.</p>
            <Link href="/free-audit" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-900 hover:bg-emerald-300">
              Get a free audit <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About our free tools" badgeText="FAQ" description="What the tools do and how your data is used." />
    </>
  );
}
