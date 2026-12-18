/**
 * CtaBanner — Server Component.
 * Framer Motion removed; CSS section-reveal and animate-grid-shift from globals.css.
 * styled-jsx global block removed — keyframes now in globals.css.
 */
import React from 'react';
import Link from 'next/link';
import { Button } from '../ui/Button';
import { CheckCircle } from 'lucide-react';
import { WhatsAppLink } from '../ui/WhatsAppLink';

export interface CtaBannerProps {
  title?: string;
  description?: string;
  /** Show the "what the audit covers" link (off on the free audit page itself) */
  showAuditLink?: boolean;
  /** Blog post title, so the WhatsApp message can name the topic if the post has no message of its own yet. */
  whatsappTitle?: string;
  /** Show both WhatsApp lines under the buttons (owner, 18 Dec 2026: used on case-study pages) */
  showContactLines?: boolean;
}

export const CtaBanner: React.FC<CtaBannerProps> = ({ title, description, showAuditLink = true, whatsappTitle, showContactLines = false }) => {
  const displayTitle = title || 'Get a free marketing audit';
  const displayDescription =
    description ||
    'Send us your website, store or current campaigns. We’ll review your pages, ads and lead follow-up and tell you what to fix first. No obligation.';

  return (
    <section className="py-12 bg-white overflow-hidden section-reveal">
      <div className="max-w-container-max mx-auto px-gutter">
        <div className="bg-royal-blue rounded-2xl p-8 sm:p-16 relative overflow-hidden text-center text-white shadow-xl flex flex-col items-center">
          {/* Animated subtle grid pattern — keyframe in globals.css */}
          <div
            className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-70 animate-grid-shift -z-10"
            aria-hidden="true"
          />
          {/* Light beam travelling around the border (Magic UI Border Beam, CSS in globals.css) */}
          <span className="border-beam border-beam-light" aria-hidden="true" />
          {/* Radial mask to fade grid edges */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_20%,#2563eb_90%)] -z-10" aria-hidden="true" />

          <h2 className="text-headline-lg-mobile sm:text-headline-lg font-bold tracking-tight mb-4 max-w-2xl leading-tight">
            {displayTitle}
          </h2>

          <p className="text-body-lg text-white max-w-xl leading-relaxed mb-8">
            {displayDescription}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto">
            {/* White bg / Blue text button */}
            <div className="w-full sm:w-auto rounded-full hero-cta-hover">
              <Button id="cta-banner-free-audit-btn" href="/contact" variant="white" className="w-full sm:w-auto text-center shadow-lg">
                Get a free audit →
              </Button>
            </div>
            {/* Ghost white border button */}
            <div className="w-full sm:w-auto rounded-full hero-cta-hover">
              <WhatsAppLink
                id="cta-banner-whatsapp-btn"
                placement="banner"
                title={whatsappTitle}
                button={{ variant: 'outline' }}
                className="w-full sm:w-auto text-center border-white text-white hover:bg-white/10 hover:text-white"
              >
                Chat on WhatsApp
              </WhatsAppLink>
            </div>
          </div>

          {showAuditLink && (
            <Link href="/free-audit" className="group inline-flex items-center gap-1 mt-6 py-1 text-sm font-semibold text-white/85 hover:text-white underline-offset-4 hover:underline">
              See what the free audit covers
              <span className="transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
            </Link>
          )}

          {showContactLines && (
            <p className="mt-6 text-sm text-white/90 leading-relaxed">
              <span className="block sm:inline">WhatsApp: <a href="https://wa.me/919194020727" className="font-semibold underline-offset-4 hover:underline">+91 91940 20727</a></span>
              <span className="hidden sm:inline" aria-hidden="true"> · </span>
              <span className="block sm:inline">AI assistant &amp; bookings: <a href="https://wa.me/918115512895" className="font-semibold underline-offset-4 hover:underline">+91 81155 12895</a></span>
            </p>
          )}

          <div className="flex flex-wrap justify-center items-center gap-6 mt-10 text-xs font-bold uppercase tracking-wider text-white">
            <div className="flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-teal-accent" aria-hidden="true" />
              <span>Real results, with screenshots</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-teal-accent" aria-hidden="true" />
              <span>Month-to-month</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-teal-accent" aria-hidden="true" />
              <span>No obligation</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
