/**
 * HeroSection — Server Component (homepage).
 * E-commerce first since 10 Nov 2026. Local businesses and real estate stay available through the quick links.
 * No client-side dependencies for maximum LCP performance; the WhatsApp button is a small client island.
 */
import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '../ui/Button';
import { WhatsAppLink } from '../ui/WhatsAppLink';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';
import { CheckCircle, FileText, Handshake, Search } from 'lucide-react';
import { industries } from '../../data/industries';

export const HeroSection: React.FC = () => {
  return (
    <section className="relative min-h-[88vh] flex items-center overflow-hidden">
      <Image
        src="/images/people/blog/geo-analytics-dashboard-laptop.jpg"
        alt=""
        fill
        priority
        fetchPriority="high"
        sizes="100vw"
        className="object-cover object-center hero-kenburns"
        quality={80}
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-[rgba(11,15,25,0.94)] via-[rgba(15,23,42,0.85)] to-[rgba(15,23,42,0.55)]"
        aria-hidden="true"
      />
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="aurora-blob -left-32 top-1/4 h-[420px] w-[420px] bg-[rgba(37,99,235,0.35)]" />
        <div className="aurora-blob aurora-blob-delay left-1/3 -bottom-40 h-[360px] w-[360px] bg-[rgba(52,211,153,0.18)]" />
      </div>

      <div className="max-w-container-max mx-auto px-gutter w-full relative z-10 pt-28 pb-16 lg:pt-32 lg:pb-20">
        {/* Two balanced columns on desktop (owner, 1 Dec 2026: the old single column left the right half empty
            and stacked too many link lines). Left = pitch + CTAs, right = three quick paths. Stacks on mobile. */}
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-14 xl:gap-20">
          <div className="flex flex-col items-start text-left min-w-0">
            <span className="inline-flex items-center gap-2 bg-white/10 border border-white/20 px-3 py-1 rounded-full text-xs font-bold text-blue-200 uppercase tracking-wider mb-6 backdrop-blur-sm">
              E-commerce &amp; D2C growth agency
            </span>

            <h1 className="text-[34px] sm:text-[46px] lg:text-[54px] xl:text-[58px] font-extrabold tracking-[-0.02em] leading-[1.08] text-white mb-6 font-sans">
              More orders from your online store,{' '}
              <span className="text-emerald-400 hero-underline">at a cost you can track</span>
            </h1>

            <p className="text-[16px] md:text-[18px] text-white/80 leading-relaxed max-w-[620px] mb-6">
              Veloxis Global runs <Link href="/services/paid-ads" className="text-white underline decoration-white/40 hover:decoration-emerald-400 hover:text-emerald-400 transition-colors">Meta &amp; Google ads</Link>, builds{' '}
              <Link href="/services/high-converting-landing-pages" className="text-white underline decoration-white/40 hover:decoration-emerald-400 hover:text-emerald-400 transition-colors">websites and landing pages</Link>, improves SEO and sets up{' '}
              <Link href="/services/ai-automation" className="text-white underline decoration-white/40 hover:decoration-emerald-400 hover:text-emerald-400 transition-colors">WhatsApp automation</Link> for
              online stores and D2C brands. We work as your outsourced growth team and report on orders and cost per order, not clicks.
            </p>

            {/* Industries, e-commerce first */}
            <ul className="flex flex-wrap gap-2 mb-8" aria-label="Industries we work with">
              {industries.map((ind) => (
                <li key={ind.key}>
                  <Link
                    href={ind.href}
                    className="inline-flex items-center min-h-[36px] px-3.5 rounded-full text-[13px] font-semibold text-white/90 bg-white/10 border border-white/15 hover:bg-white/20 hover:border-white/30 transition-colors"
                  >
                    {ind.title}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="hero-fade-in flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 w-full sm:w-auto mb-8" style={{ animationDelay: '0.2s' }}>
              <Button
                id="hero-free-audit-btn"
                variant="primary"
                size="lg"
                href="/free-audit"
                className="text-center shadow-lg shadow-blue-600/25"
              >
                Get a free audit →
              </Button>
              <WhatsAppLink
                id="hero-whatsapp-btn"
                placement="hero"
                className="inline-flex items-center justify-center gap-2 text-[15px] font-bold text-white px-5 py-3.5 border border-white/25 rounded-xl hover:bg-white/10 hover:border-white/40 transition-all backdrop-blur-sm"
              >
                <WhatsAppIcon className="w-5 h-5 shrink-0" />
                Chat on WhatsApp
              </WhatsAppLink>
            </div>

            <div className="hero-fade-in flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-white/70" style={{ animationDelay: '0.35s' }}>
              {['Real results, with screenshots', 'Your ad accounts, your data', 'Month-to-month, no lock-in'].map((t) => (
                <div key={t} className="flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>{t}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick paths card */}
          <div className="hero-fade-in min-w-0 rounded-2xl border border-white/15 bg-slate-900/60 p-5 sm:p-6 backdrop-blur-md shadow-2xl shadow-black/30" style={{ animationDelay: '0.3s' }}>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-200 mb-4">Not ready to talk yet?</p>
            <ul className="flex flex-col gap-3">
              <li>
                <Link href="/tools/website-audit" data-cta="hero_audit_tool" className="group flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/10 hover:border-white/25 transition-colors">
                  <Search className="w-5 h-5 mt-0.5 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span><span className="block font-bold text-white group-hover:text-emerald-400 transition-colors">Run the free website audit tool</span>
                  <span className="block text-sm text-white/65">Check your own site in a minute.</span></span>
                </Link>
              </li>
              <li>
                <Link href="/case-studies" data-cta="hero_case_studies" className="group flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/10 hover:border-white/25 transition-colors">
                  <FileText className="w-5 h-5 mt-0.5 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span><span className="block font-bold text-white group-hover:text-emerald-400 transition-colors">Read our case studies</span>
                  <span className="block text-sm text-white/65">Real accounts, with screenshots.</span></span>
                </Link>
              </li>
              <li>
                <Link href="/partners/agencies" data-cta="hero_agency_partner" className="group flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/10 hover:border-white/25 transition-colors">
                  <Handshake className="w-5 h-5 mt-0.5 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span><span className="block font-bold text-white group-hover:text-emerald-400 transition-colors">Run a marketing agency?</span>
                  <span className="block text-sm text-white/65">We run your clients' ads. Your name stays on the work.</span></span>
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
