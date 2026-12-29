import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { constructMetadata, pageMeta, SITE_URL } from '../../../lib/seo-config';
import { Breadcrumb } from '../../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../../components/sections/FaqAccordion';
import { ORG_ID } from '../../../lib/schema';
import LeadLeakTool from './LeadLeakTool';

export const metadata: Metadata = constructMetadata(pageMeta.leadLeakChecker);

const a = 'text-royal-blue font-semibold underline';

const checksList = [
  { title: 'Tracking tags', desc: 'Google Analytics 4, Google Tag Manager, Meta Pixel and the Google Ads tag. We also read your published Tag Manager container, so tags added inside GTM are found too.' },
  { title: 'Lead events', desc: 'Whether a Lead, Contact, Purchase or generate_lead event is set up, so Google and Meta know which visits became enquiries.' },
  { title: 'Meta Conversions API', desc: 'Signs of a server-side setup (Shopify app, server-side Tag Manager, Conversions API Gateway, plugins, event IDs for deduplication).' },
  { title: 'Forms and spam', desc: 'Whether there is a form, whether it has a captcha or honeypot, whether the phone field checks for a real 10-digit number, and whether there is a thank-you step.' },
  { title: 'WhatsApp and calls', desc: 'wa.me chat links, tel: click-to-call links and whether clicks on them are tracked.' },
  { title: 'Basics', desc: 'HTTPS, the mobile viewport tag and a cookie consent banner with Google consent mode.' },
];

const faqs = [
  { question: 'Why am I getting leads that are not genuine?', answer: 'The common technical causes are a form with no spam protection (bots fill it), a phone field that accepts any number, and a lead event that fires on the button click instead of after a real submission. When fake submissions are counted as conversions, Google and Meta ads learn from them. The Lead Leak Checker tests for all three.' },
  { question: 'How do I check if my Meta Pixel and GA4 are working?', answer: 'Enter your page in the tool above. It finds your GA4 measurement ID, Meta Pixel ID, Tag Manager container and Google Ads tag, and lists the events it can see. To confirm events actually arrive, use Meta Events Manager > Test events and Google Tag Manager Preview mode; the Fix Kit links to both official guides.' },
  { question: 'Can this tool see my Meta Conversions API?', answer: 'Only partly. The Conversions API runs on a server, so it cannot be fully seen from outside. The tool looks for signs such as the Shopify Facebook app, a server-side Tag Manager URL or Pixel events that carry an event ID. The sure check is Events Manager: your dataset should show "Browser • Server" as the connection method.' },
  { question: 'Does it work for Shopify, WordPress and Wix sites?', answer: 'Yes. It detects Shopify, WordPress, WooCommerce, Wix, Squarespace and Webflow, and the fix steps change to match your platform, for example the Shopify app to install or the WordPress plugin setting to change.' },
  { question: 'Why does it ask about my business first?', answer: 'A clinic, a real estate project and an online store need different conversions and different fixes. The tool reads your website to work out your business type, city and what you sell, shows you what it understood, and lets you correct it. The fix steps and AI prompts then use those details.' },
  { question: 'What is the AI prompt for?', answer: 'For every problem, the Fix Kit gives a detailed prompt already filled with your website, platform, business type, city and exactly what the checker found. Paste it into ChatGPT, Claude or Gemini to get step-by-step help for your own setup. It tells the AI to ask you questions first instead of guessing.' },
  { question: 'Why does it say a tag is missing when I installed it?', answer: 'The tool reads the public page code. Tags that load only after a visitor accepts cookies, or that a plugin adds later by script, may not be visible to it. Check with Google Tag Assistant or the Meta Pixel Helper to be sure.' },
  { question: 'Is it really free? Do you store my data?', answer: 'Yes, it is free with no sign-up. The check result is shown only to you and is not saved. If you choose "Email me the full report", we save your name, email, phone (if given), the website and the score, so our team can send the report and follow up once.' },
];

export default function LeadLeakCheckerPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/tools/lead-leak-checker#app`,
    name: 'Lead Leak Checker',
    alternateName: 'Free website tracking checker: Meta Pixel, GA4 and lead form check',
    url: `${SITE_URL}/tools/lead-leak-checker`,
    description: pageMeta.leadLeakChecker.description,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any (web browser)',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    provider: { '@id': ORG_ID },
    inLanguage: 'en-IN',
    featureList: checksList.map((c) => c.title),
  };

  return (
    <>
      <SchemaMarkup schema={schema} />
      <section className="bg-slate-50 pt-16 lg:pt-[72px] border-b border-slate-100">
        <div className="max-w-container-max mx-auto px-gutter">
          <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }, { name: 'Lead Leak Checker', href: '/tools/lead-leak-checker' }]} />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free tool · No sign-up
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">
            Lead Leak Checker: why leads are not coming, or not genuine
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            A free website tracking checker. Enter your website or landing page and in about 20 seconds see whether your Meta Pixel, GA4,
            Google Tag Manager and Google Ads tags are set up, whether your lead events fire, and whether your forms let fake leads in.
            Every problem comes with the fix, the official Google or Meta guide, and an AI prompt filled with your details.
          </p>
          <div className="mt-8">
            <LeadLeakTool />
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">What the Lead Leak Checker looks at</h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {checksList.map((c) => (
              <div key={c.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-bold text-slate-900">{c.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{c.desc}</p>
              </div>
            ))}
          </div>

          <article className="mt-16 flex flex-col gap-5 text-slate-700 leading-relaxed">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">How to find and fix lead leaks on your website</h2>
            <p>
              Many business owners in India say the same two things about their marketing: leads are not coming, and the leads that come are
              not genuine. Before changing your ads or your agency, check the pipes. A lead &ldquo;leaks&rdquo; when a real buyer visits but
              cannot easily reach you, or reaches you without anyone recording where they came from. A fake lead gets in when nothing on the
              form stops bots or wrong numbers. Both problems usually live on the website, not in the ad account.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 1: Check the page your ads and Google listing send people to</h3>
            <p>
              Do not test only the homepage. Enter the landing page of your Meta or Google ads, or the page your Google Business Profile links
              to. The tool also opens the contact page it finds and your Google Tag Manager container, because that is where most forms and
              tags live.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 2: Confirm the tool understood your business</h3>
            <p>
              The checker reads your site first and shows the business name, type, city and what you sell. If it got something wrong, press
              &ldquo;Not right? Edit&rdquo; and re-check. A clinic in Lucknow and a D2C skincare brand need different conversions: the clinic
              cares about calls and WhatsApp chats, the store cares about purchases. The fixes and AI prompts change to match.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 3: Fix tracking before you spend more on ads</h3>
            <p>
              If GA4 or the Meta Pixel is missing, you cannot see which source brings enquiries, and the ad platforms cannot learn who your
              buyers are. Next, make sure one main conversion fires only after a real submission: a thank-you page or a success message is the
              cleanest place. Then add the{' '}
              <a href="https://www.facebook.com/business/help/2041148702652965" target="_blank" rel="noopener noreferrer" className={a}>Meta Conversions API</a>{' '}
              next to the Pixel, as Meta recommends, so fewer events are lost to ad blockers and browser privacy settings. Our guide to{' '}
              <Link href="/blog/server-side-tracking-google-tag-manager" className={a}>server-side tracking with Google Tag Manager</Link> explains the setup, and
              store owners can follow{' '}
              <Link href="/blog/google-ads-conversion-tracking-shopify" className={a}>Google Ads conversion tracking on Shopify</Link>.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 4: Stop fake leads at the form</h3>
            <p>
              Three small changes block most junk. Add a captcha such as{' '}
              <a href="https://developers.cloudflare.com/turnstile/" target="_blank" rel="noopener noreferrer" className={a}>Cloudflare Turnstile</a> or{' '}
              <a href="https://developers.google.com/recaptcha/docs/v3" target="_blank" rel="noopener noreferrer" className={a}>Google reCAPTCHA</a>, add a hidden
              honeypot field that only bots fill, and make the phone field accept only a 10-digit Indian mobile number starting with 6, 7, 8 or 9.
              Most WordPress form plugins and Shopify have these as settings, no code needed. Then make sure your Lead event fires only for
              submissions that pass, so your ads stop learning from junk.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 5: Track WhatsApp and call taps</h3>
            <p>
              In India many buyers would rather tap WhatsApp than fill a form. Add a{' '}
              <a href="https://faq.whatsapp.com/5913398998672934" target="_blank" rel="noopener noreferrer" className={a}>wa.me click-to-chat link</a> and a tel: link,
              and track both as events in Google Tag Manager. Without this, your reports under-count the leads you actually get, and you may
              switch off an ad that was working. If you want replies to go out instantly, see our{' '}
              <Link href="/blog/whatsapp-ai-chatbot-for-business" className={a}>WhatsApp chatbot guide</Link>.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 6: Use the Fix Kit, then re-check</h3>
            <p>
              Each Warning or Fail opens into three parts: what is wrong and why it matters, with the official source; click-by-click steps for
              your platform; and an AI prompt you can copy into ChatGPT, Claude or Gemini. The prompt already contains your website, platform,
              business type, city and the exact values the checker found, and it tells the AI to ask you questions instead of guessing. After
              each fix, run the checker again and confirm with Meta Events Manager or Tag Manager Preview.
            </p>

            <h3 className="text-xl font-bold text-slate-900">What the score means</h3>
            <p>
              The score out of 100 shows how complete your lead tracking and lead capture basics are. Fails count as zero, warnings as half.
              It is not a sales prediction: a site can score well and still get few leads if the offer, ads or follow-up are weak. For the wider
              picture, run the <Link href="/tools/website-audit" className={a}>free Website Audit</Link> for SEO and speed, and read how we work with{' '}
              <Link href="/industries/ecommerce" className={a}>e-commerce brands</Link>,{' '}
              <Link href="/industries/local-business" className={a}>local businesses and clinics</Link> and{' '}
              <Link href="/industries/real-estate" className={a}>real estate</Link>. Lead follow-up matters as much as capture: see{' '}
              <Link href="/blog/real-estate-crm-india" className={a}>choosing a real estate CRM</Link>. More free tools are on the{' '}
              <Link href="/tools" className={a}>Free Tools page</Link>.
            </p>
          </article>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About the Lead Leak Checker" badgeText="FAQ" description="How the checker works and what to do with the result." />
    </>
  );
}
