import React from 'react';
import { Metadata } from 'next';
import { Button } from '../../../components/ui/Button';
import { WhatsAppLink } from '../../../components/ui/WhatsAppLink';
import { SchemaMarkup } from '../../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../../components/sections/FaqAccordion';
import { CtaBanner } from '../../../components/sections/CtaBanner';
import { getBreadcrumbListSchema } from '../../../lib/schema';
import { constructMetadata, pageMeta, SITE_URL } from '../../../lib/seo-config';

// White-label partner offer for marketing agencies (29 Nov 2026). US English on this page.
export const metadata: Metadata = constructMetadata(pageMeta.agencies);

const services: { title: string; href: string; desc: string }[] = [
  { title: 'Google Ads management', href: '/services/paid-ads', desc: 'Search, Performance Max and app campaigns: setup, search term reviews, negative keywords, budget pacing and weekly changes.' },
  { title: 'Meta Ads management', href: '/services/paid-ads', desc: 'Campaign setup on Facebook and Instagram, creative testing plans, audiences and weekly optimization.' },
  { title: 'Tracking and analytics', href: '/services/conversion-rate-optimization', desc: 'Google Tag Manager, GA4, conversion tracking, Meta Pixel and Conversions API, tested before spend goes up.' },
  { title: 'Reports under your brand', href: '/blog/meta-ads-client-reporting', desc: 'Plain-English reports with your logo: what was spent, what it produced, what changed and what is next.' },
  { title: 'Landing pages', href: '/services/high-converting-landing-pages', desc: 'Fast, focused pages for the campaigns, so clicks have somewhere useful to go.' },
  { title: 'Account audits', href: '/tools/website-audit', desc: 'A second pair of eyes on an account before a client call or a pitch.' },
  { title: 'WhatsApp and AI automation', href: '/services/ai-automation', desc: 'Instant replies to new leads, follow-up reminders and simple AI assistants that hand hot leads to your team.' },
  { title: 'Social media management', href: '/services/social-media-marketing', desc: 'Content calendars, posting and community replies for client pages, under your brand.' },
];

const steps = [
  { title: '1. Free sample audit', desc: 'Pick one account or one website. We send back what we would fix first.' },
  { title: '2. One paid trial account', desc: 'Start with a single client for one month, with a written scope and a fixed quote.' },
  { title: '3. Weekly rhythm', desc: 'A short written update every week and a report every month. Add or pause accounts month to month.' },
];

const different = [
  { title: 'Your accounts stay yours', desc: 'We never own a client ad account, pixel or card. You give us limited access and take it back in one click.' },
  { title: 'Proof before you pay', desc: 'A free sample audit on one real account or website, then one trial client. You judge the work, not a pitch deck.' },
  { title: 'Plain words, every week', desc: 'A short written update you can read over morning coffee: what we spent, what it brought, what we changed, what we need from you.' },
  { title: 'No lock-in', desc: 'Month to month, per client account. Add one, pause one, or stop. No long contract.' },
];

const faqs = [
  { question: 'Will you contact our clients?', answer: 'No. We work behind your agency. We do not contact your clients, pitch them or name them in our marketing.' },
  { question: 'Who owns the ad accounts and data?', answer: 'Your agency or your client. We ask for partner or user access, which you can remove at any time. Ad spend is paid directly to Google and Meta.' },
  { question: 'Where is your team, and when are you online?', answer: 'We are based in India and plan calls for US mornings (Eastern Time). We send written updates you can read at the start of your day.' },
  { question: 'Which countries do you work with?', answer: 'Agencies in the United States, the United Kingdom, Canada and Australia, and brands in the UAE and India. All work is remote, in English, with written updates.' },
  { question: 'What does it cost?', answer: 'A fixed monthly quote per client account, based on platforms and workload. No long contract.' },
  { question: 'Will you sign an NDA?', answer: 'Yes. We are happy to sign your non-disclosure agreement before you share access.' },
  { question: 'What proof can you show?', answer: 'Our anonymized case studies are on the Case Studies page. The sample audit lets you judge the quality of the work before you pay.' },
];

export default function AgencyPartnerPage() {
  return (
    <>
      <SchemaMarkup
        schema={getBreadcrumbListSchema([
          { name: 'Home', item: SITE_URL },
          { name: 'For Agencies', item: `${SITE_URL}/partners/agencies` },
        ])}
      />
      <section className="bg-slate-900 text-white pt-32 pb-16" lang="en-US">
        <div className="max-w-container-max mx-auto px-gutter">
          <span className="inline-flex bg-white/10 border border-white/20 px-3 py-1 rounded-full text-xs font-bold text-blue-200 uppercase tracking-wider mb-6">
            For marketing agencies in the US, UK, Canada and Australia
          </span>
          <h1 className="text-[34px] sm:text-[48px] font-extrabold tracking-[-0.02em] leading-[1.1] max-w-3xl mb-6">
            Your name on the work. Our team behind it.
          </h1>
          <p className="text-[17px] text-white/80 leading-relaxed max-w-2xl mb-8">
            We run your clients' Google Ads, Meta Ads and tracking, quietly, under your brand. You keep the client,
            the accounts and the credit, without the cost of another full-time hire.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button id="agency-audit-btn" variant="primary" size="lg" href="/free-audit">
              Request a free sample audit →
            </Button>
            <WhatsAppLink
              id="agency-whatsapp-btn"
              placement="hero"
              className="inline-flex items-center justify-center text-[15px] font-bold text-white px-5 py-3.5 border border-white/25 rounded-xl hover:bg-white/10"
            >
              Message us on WhatsApp
            </WhatsAppLink>
          </div>
          <p className="text-sm text-white/70 mt-5">
            Prefer email?{' '}
            <a className="underline font-bold" href="mailto:hello@veloxisglobal.com?subject=Agency%20partnership">hello@veloxisglobal.com</a>
          </p>
        </div>
      </section>

      <section className="py-section-gap bg-white" lang="en-US">
        <div className="max-w-container-max mx-auto px-gutter">
          <h2 className="text-3xl font-bold text-slate-900 mb-8">What we can take off your plate</h2>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <li key={s.title} className="border border-slate-200 rounded-xl p-6 bg-slate-50">
                <h3 className="font-bold text-slate-900 text-lg mb-2">
                  {s.href ? <a className="hover:text-blue-700 underline-offset-4 hover:underline" href={s.href}>{s.title}</a> : s.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
              </li>
            ))}
          </ul>
          <h2 className="text-3xl font-bold text-slate-900 mt-16 mb-8">What makes us different</h2>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {different.map((s) => (
              <li key={s.title} className="border border-emerald-200 rounded-xl p-6 bg-emerald-50/50">
                <h3 className="font-bold text-slate-900 text-lg mb-2">{s.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
              </li>
            ))}
          </ul>
          <h2 className="text-3xl font-bold text-slate-900 mt-16 mb-8">How we start</h2>
          <ol className="grid gap-5 sm:grid-cols-3">
            {steps.map((s) => (
              <li key={s.title} className="border border-slate-200 rounded-xl p-6">
                <h3 className="font-bold text-slate-900 text-lg mb-2">{s.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="Questions agencies ask" badgeText="FAQ" description="Straight answers about working behind your agency." />
      <CtaBanner title="Try us on one account" description="Send one website or account. We reply with what we would fix first. No obligation." />
    </>
  );
}
