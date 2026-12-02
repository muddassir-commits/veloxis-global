import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, CheckCircle, ArrowRight, Target, LineChart, LayoutTemplate, MessageCircle } from 'lucide-react';
import { Breadcrumb } from '../../components/ui/Breadcrumb';
import { Button } from '../../components/ui/Button';
import { WhatsAppLink } from '../../components/ui/WhatsAppLink';
import { SchemaMarkup } from '../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../components/sections/FaqAccordion';
import { OfferForm } from '../../components/forms/OfferForm';
import { getWebPageSchema } from '../../lib/schema';
import { constructMetadata, pageMeta } from '../../lib/seo-config';
import {
  offerLine,
  offerPromise,
  offerProblems,
  offerSections,
  offerAddOns,
  offerSteps,
  offerTerms,
  offerFaqs,
} from '../../data/offer';

export const metadata: Metadata = constructMetadata(pageMeta.offer);

const sectionIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  ads: Target,
  tracking: LineChart,
  pages: LayoutTemplate,
  'follow-up': MessageCircle,
};

// The one offer page (owner plan, 2 Dec 2026). Services are sections here; the old service pages
// stay live for SEO and are linked from each section. FAQPage schema comes from FaqAccordion.
export default function OfferPage() {
  return (
    <>
      <SchemaMarkup
        schema={getWebPageSchema({
          name: 'The 30-day ads and tracking fix',
          description: pageMeta.offer.description,
          path: '/offer',
        })}
      />

      <section className="bg-slate-50 pt-16 lg:pt-[72px] border-b border-slate-100">
        <div className="max-w-container-max mx-auto px-gutter">
          <Breadcrumb items={[{ name: 'Offer', href: '/offer' }]} />
        </div>
      </section>

      {/* Hero + form */}
      <section className="bg-slate-900 text-white relative py-16 lg:py-24 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-40" aria-hidden="true" />
        <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="aurora-blob -top-40 -right-40 w-96 h-96 bg-[rgba(37,99,235,0.3)]" />
          <div className="aurora-blob aurora-blob-delay -bottom-48 left-1/4 w-80 h-80 bg-[rgba(52,211,153,0.12)]" />
        </div>

        <div className="max-w-container-max mx-auto px-gutter relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 flex flex-col items-start gap-6">
            <span className="inline-flex items-center gap-2 bg-royal-blue/20 border border-royal-blue/30 px-3 py-1 rounded-full text-xs font-bold text-blue-300 uppercase tracking-wider">
              For e-commerce & D2C brands
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.1] text-white">
              {offerLine}
            </h1>
            <p className="text-lg sm:text-xl text-slate-300 leading-relaxed max-w-2xl">{offerPromise}</p>
            <ul className="flex flex-col gap-3">
              {offerTerms.map((t) => (
                <li key={t} className="flex items-start gap-3 text-slate-200 font-semibold">
                  <CheckCircle className="w-5 h-5 text-teal-accent shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <div id="book" className="lg:col-span-5 w-full max-w-xl lg:max-w-none scroll-mt-28">
            <h2 className="text-lg font-bold text-white mb-4">Get your free audit</h2>
            <OfferForm />
          </div>
        </div>
      </section>

      {/* 3 problems */}
      <section className="py-20 bg-white">
        <div className="max-w-container-max mx-auto px-gutter">
          <div className="text-center max-w-2xl mx-auto mb-12 section-reveal">
            <span className="text-xs font-bold text-royal-blue uppercase tracking-widest block mb-3">What we usually find</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">Three problems that waste ad money</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 stagger-reveal">
            {offerProblems.map((p) => (
              <div key={p.title} className="bg-slate-50 border border-slate-100 rounded-2xl p-7">
                <AlertTriangle className="w-6 h-6 text-amber-500 mb-4" aria-hidden="true" />
                <h3 className="font-extrabold text-slate-900 mb-2">{p.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What we fix (services as sections) */}
      <section className="py-20 bg-slate-50 border-y border-slate-100">
        <div className="max-w-container-max mx-auto px-gutter">
          <div className="text-center max-w-2xl mx-auto mb-12 section-reveal">
            <span className="text-xs font-bold text-royal-blue uppercase tracking-widest block mb-3">What the 30 days cover</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">Four things we fix, in one plan</h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {offerSections.map((s) => {
              const Icon = sectionIcons[s.id] ?? Target;
              return (
                <div key={s.id} id={s.id} className="bg-white border border-slate-200 rounded-2xl p-7 scroll-mt-28">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="w-11 h-11 rounded-xl bg-royal-blue/10 text-royal-blue flex items-center justify-center shrink-0" aria-hidden="true">
                      <Icon className="w-5 h-5" />
                    </span>
                    <h3 className="text-xl font-extrabold text-slate-900">{s.title}</h3>
                  </div>
                  <p className="text-slate-600 leading-relaxed mb-4">{s.desc}</p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-5">
                    {s.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2 text-sm text-slate-700 font-semibold">
                        <CheckCircle className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {s.links.map((l) => (
                      <Link key={l.href} href={l.href} className="inline-flex items-center gap-1 text-sm font-bold text-royal-blue hover:underline underline-offset-2">
                        {l.title} <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-center text-sm text-slate-500 mt-8">
            Also available as add-ons:{' '}
            {offerAddOns.map((a, i) => (
              <React.Fragment key={a.href}>
                {i > 0 && ' · '}
                <Link href={a.href} className="font-semibold text-slate-700 hover:text-royal-blue underline-offset-2 hover:underline">{a.title}</Link>
              </React.Fragment>
            ))}
          </p>
        </div>
      </section>

      {/* Audit > Plan > 30-day fix */}
      <section className="py-20 bg-white">
        <div className="max-w-container-max mx-auto px-gutter">
          <div className="text-center max-w-2xl mx-auto mb-12 section-reveal">
            <span className="text-xs font-bold text-royal-blue uppercase tracking-widest block mb-3">How it works</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">Audit, plan, then a 30-day fix</h2>
          </div>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-6 stagger-reveal">
            {offerSteps.map((step, i) => (
              <li key={step.title} className="bg-slate-50 border border-slate-100 rounded-2xl p-7">
                <span className="w-10 h-10 rounded-full bg-royal-blue text-white font-bold flex items-center justify-center mb-4" aria-hidden="true">
                  {i + 1}
                </span>
                <h3 className="font-extrabold text-slate-900 text-lg">{step.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed mt-2">{step.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Results link */}
      <section className="py-16 bg-slate-50 border-y border-slate-100">
        <div className="max-w-3xl mx-auto px-gutter text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">See the work before you decide</h2>
          <p className="text-slate-600 mt-3 leading-relaxed">
            Our results page shows real numbers from real account screens, with client names covered.
          </p>
          <Link href="/case-studies" className="inline-flex items-center gap-1.5 mt-5 font-bold text-royal-blue hover:underline underline-offset-2">
            View results <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <FaqAccordion
        customFaqs={offerFaqs}
        title="Questions about the offer"
        badgeText="FAQ"
        description="What the 30 days cover, the next-month-free promise, and who owns what."
      />

      {/* Final CTA */}
      <section className="py-20 bg-slate-900 text-white">
        <div className="max-w-3xl mx-auto px-gutter text-center flex flex-col items-center gap-5">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{offerLine}</h2>
          <p className="text-slate-300 text-lg">{offerPromise}</p>
          <div className="flex flex-col sm:flex-row gap-4 mt-2">
            <Button id="offer-bottom-btn" href="#book" variant="white" size="md" cta="offer_bottom_audit">
              Get my free audit →
            </Button>
            <WhatsAppLink
              placement="banner"
              className="text-[15px] font-bold text-white/85 hover:text-white transition-colors px-5 py-3 border border-white/25 rounded-xl hover:bg-white/10 text-center"
            >
              Ask on WhatsApp
            </WhatsAppLink>
          </div>
        </div>
      </section>
    </>
  );
}
