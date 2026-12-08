import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { constructMetadata, pageMeta, SITE_URL } from '../../lib/seo-config';
import { Breadcrumb } from '../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../components/ui/SchemaMarkup';
import { ORG_ID } from '../../lib/schema';
import { freeTools, toolCategories } from '../../data/tools';
import { ToolsDirectory } from './ToolsDirectory';
import { FaqAccordion } from '../../components/sections/FaqAccordion';

const faqs = [
  { question: 'Are these marketing tools really free?', answer: 'Yes. Every tool on this page is free to use with no sign-up. You see the full result on screen. Some tools offer to email you a PDF copy of the report, which is optional.' },
  { question: 'Who are these tools for?', answer: 'Business owners, marketers and small agencies, mainly in India: online stores, clinics, real estate, coaching, restaurants and local service businesses. The fixes are written for non-technical people, with Indian phone formats, WhatsApp and ₹ in mind.' },
  { question: 'How is this different from other free SEO or tracking checkers?', answer: 'Each tool first reads your website to understand what business you run, then gives a fix for every problem: plain steps for your platform (Shopify, WordPress, Wix and others), the official Google or Meta help page, and a detailed AI prompt already filled with your details.' },
  { question: 'Which free tools are live now?', answer: `Live now: ${freeTools.filter((t) => t.status === 'live').map((t) => t.name).join(' and ')}. Every other tool on this page is marked Coming soon and is being built one by one. Tick "Show only tools you can use now" to see just the live ones.` },
  { question: 'Which tool should I start with?', answer: 'If you run ads or get enquiries from your website, start with the Lead Leak Checker: it finds tracking, form and WhatsApp gaps that lose or fake leads. For Google rankings, start with the Website Audit.' },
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
        <div className="max-w-container-max mx-auto px-gutter max-w-6xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free · No sign-up
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">Free marketing tools: SEO, Google Ads, Meta Ads and social media</h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
            One place for the tools Indian businesses need to get more genuine leads: tracking and lead checks, on-page, technical and
            local SEO, Google Ads, Meta Ads, social media, AI writing and ad calculators. Each tool first reads your website to understand
            your business, then gives a Pass, Warning or Fail for every check, with click-by-click steps, links to the official Google and
            Meta help pages, and a ready AI prompt filled with your own details.
          </p>
          <p className="mt-3 text-sm text-slate-500">
            {live.length} of {freeTools.length} tools are live now; the rest are being built and are marked &ldquo;Coming soon&rdquo;. Search by
            name or problem, or pick a category: {toolCategories.map((c) => c.name).join(', ')}.
          </p>

          <ToolsDirectory />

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
