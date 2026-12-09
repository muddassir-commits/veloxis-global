import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { constructMetadata, pageMeta, SITE_URL } from '../../lib/seo-config';
import { Breadcrumb } from '../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../components/ui/SchemaMarkup';
import { ORG_ID } from '../../lib/schema';
import { freeTools, toolPacks } from '../../data/tools';
import { ToolsDirectory } from './ToolsDirectory';
import { ToolMeter } from './ToolMeter';
import { ToolIcon } from './icons';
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

  const soon = freeTools.length - live.length;
  const featured = live.filter((t) => t.featured);

  return (
    <>
      <SchemaMarkup schema={schema} />

      {/* Hero: dark ink panel. Left = what this is; right = the most useful live tools to start with. */}
      <section className="relative overflow-hidden bg-[#0B0F19] pt-16 lg:pt-[72px] text-white">
        <div className="absolute inset-0 tools-grid-bg" aria-hidden="true" />
        <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="aurora-blob -left-40 -top-24 h-[420px] w-[420px] bg-[rgba(37,99,235,0.30)]" />
          <div className="aurora-blob aurora-blob-delay right-0 bottom-[-180px] h-[380px] w-[380px] bg-[rgba(52,211,153,0.14)]" />
        </div>

        <div className="relative max-w-container-max mx-auto px-gutter">
          <div className="[&_nav]:text-slate-400 [&_a:hover]:text-white [&_[aria-current]]:text-white [&_svg]:text-slate-500">
            <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }]} />
          </div>

          <div className="grid gap-10 pb-14 pt-6 sm:pb-20 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-14 lg:pt-10">
            <div className="min-w-0 hero-fade-in">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                Free · No sign-up
              </span>
              <h1 className="mt-5 text-[34px] sm:text-[44px] lg:text-[52px] font-extrabold leading-[1.06] tracking-[-0.025em]">
                Free marketing tools: <span className="text-emerald-400">SEO, Google Ads, Meta Ads</span> and social media
              </h1>
              <p className="mt-5 max-w-[640px] text-[15px] sm:text-lg leading-relaxed text-slate-300">
                One place for the tools Indian businesses need to get more genuine leads: tracking and lead checks, on-page, technical and
                local SEO, Google Ads, Meta Ads, social media, AI writing and ad calculators. Each tool first reads your website to understand
                your business, then gives a Pass, Warning or Fail for every check, with click-by-click steps, links to the official Google and
                Meta help pages, and a ready AI prompt filled with your own details.
              </p>

              <div className="mt-8 max-w-[640px] meter-animate">
                <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2 font-mono text-[12px] uppercase tracking-[0.08em]">
                  <span className="text-emerald-300">
                    <span className="text-base font-bold text-white">{live.length}</span> live now
                  </span>
                  <span className="text-slate-400">
                    <span className="text-base font-bold text-slate-200">{soon}</span> coming soon, built one by one
                  </span>
                </div>
                <ToolMeter live={live.length} total={freeTools.length} tone="dark" size="lg" />
                <p className="mt-3 text-sm text-slate-400">
                  Grouped into {toolPacks.length} packs by the job they do. Search by name or problem, or pick a pack below.
                </p>
              </div>
            </div>

            <div className="min-w-0 hero-fade-in" style={{ animationDelay: '0.15s' }}>
              <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-2 backdrop-blur-sm shadow-[0_30px_80px_rgba(0,0,0,0.35)]">
                <div className="flex items-center justify-between px-4 pb-2 pt-3">
                  <h2 className="text-sm font-bold text-white">Start with these</h2>
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-slate-400">Live · free</span>
                </div>
                <ul className="space-y-1.5">
                  {featured.map((t) => {
                    return (
                      <li key={t.slug}>
                        <Link
                          href={t.href!}
                          className="group flex items-start gap-3.5 rounded-2xl border border-white/[0.06] bg-[#0F172A]/80 p-4 transition-colors hover:border-royal-blue/60 hover:bg-[#121c33] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                        >
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-royal-blue/15 text-blue-300 ring-1 ring-inset ring-royal-blue/30">
                            <ToolIcon tool={t} className="h-5 w-5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2 font-bold text-white">
                              {t.name}
                              <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-400" aria-hidden="true" />
                            </span>
                            <span className="mt-1 block text-[13px] leading-snug text-slate-400 line-clamp-2">{t.desc}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 pb-16 sm:pb-24">
        <div className="max-w-container-max mx-auto px-gutter">
          <ToolsDirectory />

          <div className="relative mt-16 overflow-hidden rounded-3xl bg-[#0B0F19] p-8 sm:p-12 text-white">
            <div className="absolute inset-0 tools-grid-bg opacity-60" aria-hidden="true" />
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" aria-hidden="true" />
            <div className="relative grid items-center gap-6 lg:grid-cols-[1fr_auto]">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Rather have someone fix it for you?</h2>
                <p className="mt-3 max-w-2xl text-slate-300">Our team checks your tracking, forms, ads and lead follow-up by hand, then shows you what to fix first.</p>
              </div>
              <Link href="/free-audit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-6 py-3.5 font-bold text-slate-900 transition-colors hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F19]">
                Get a free audit <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About our free tools" badgeText="FAQ" description="What the tools do and how your data is used." />
    </>
  );
}
