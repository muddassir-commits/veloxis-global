import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { constructMetadata, SITE_URL } from '../../../lib/seo-config';
import { Breadcrumb } from '../../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../../components/sections/FaqAccordion';
import { ORG_ID } from '../../../lib/schema';
import ReviewLinkTool from './ReviewLinkTool';

// Kept here (not in lib/seo-config pageMeta) so this tool's files stay self-contained.
const META = {
  title: 'Free Google Review Link and QR Code Generator',
  description:
    'Free Google review link and QR code tool: check your review link, download the QR in print sizes, print a scan-to-review card and copy WhatsApp, SMS and email requests.',
  path: '/tools/google-review-link',
};

export const metadata: Metadata = constructMetadata(META);

const a = 'text-royal-blue font-semibold underline';

const features = [
  { title: 'Checks your link', desc: 'Only official Google links pass: the g.page/r/… link from “Get more reviews”, a writereview link with your Place ID, or a Google Maps link. It tells you if a link opens your listing instead of the review box.' },
  { title: 'QR code in print sizes', desc: 'PNG files sized for a bill, a table tent and a counter card, plus an SVG that stays sharp at any size for your printer.' },
  { title: 'A5 “Scan to review us” card', desc: 'A clean card with your business name, ready to print. No fake stars or ratings, with an optional Hindi line.' },
  { title: 'Messages in 3 languages', desc: 'WhatsApp, SMS, email and a counter script in English, Hinglish and Hindi, with your business name and link filled in.' },
  { title: 'Google’s rules built in', desc: 'Every message asks everyone the same way, offers nothing in return and never asks for a star rating.' },
  { title: 'Fix Kit with AI prompts', desc: 'No link yet, an unverified profile or a risky plan? Each problem gets Google’s own help page, click-by-click steps and a detailed AI prompt.' },
];

const faqs = [
  { question: 'How do I find my Google review link?', answer: 'On a computer, sign in to the Google account that manages your Business Profile, go to business.google.com, select Read reviews, then Get more reviews, and click Copy. Google documents this in its help page “Create a Google link or QR code to request reviews”. Paste the link into this tool to check it and make the QR code.' },
  { question: 'Is this tool connected to my Google account?', answer: 'No. It never signs in to Google and never asks for your password. You copy the link from your own Business Profile and paste it here. The check runs in your browser; nothing is opened or fetched from your link.' },
  { question: 'What is a Place ID and when should I use it?', answer: 'A Place ID is the unique ID Google gives a place on its maps. You can look yours up with Google’s official Place ID Finder. The tool then builds a link of the form search.google.com/local/writereview?placeid=…, which is widely used but is not in Google’s current help pages, so test it on your phone. The link from “Get more reviews” is the safest one to print.' },
  { question: 'What size should my review QR code be?', answer: 'The tool gives a small file for bills, a medium one for table tents and a large one for counter cards and A5 posters, plus an SVG that can be printed at any size. Whatever size you choose, print one test copy and scan it with two different phones from where customers will stand.' },
  { question: 'Can I offer a discount for a Google review?', answer: 'No. Google’s fake engagement policy prohibits offering payment, discounts, free goods or services in exchange for a review, or for changing or removing a negative one. Ask every customer for an honest review and offer nothing in return.' },
  { question: 'Can I send the review link only to happy customers?', answer: 'No. That is called review gating, and Google’s policy says merchants may not selectively solicit positive reviews. Send the same message and link to every customer. You can still add a private way to raise a problem in the same message, next to the Google link.' },
  { question: 'Why does my link open my listing instead of the review box?', answer: 'Share links from Google Maps (maps.app.goo.gl/…) or Google Search (g.co/kgs/…) open your business listing, and the customer then has to find “Write a review” themselves. The link from Read reviews > Get more reviews opens the review box directly. The tool tells you which kind you pasted.' },
  { question: 'Is the tool free? What do you store?', answer: 'Yes, free with no sign-up. Nothing is saved when you build your kit. If you choose “Email me my review kit”, we save your name, email, phone (if given), website (if given) and your review link, so our team can send the kit and follow up once.' },
];

export default function GoogleReviewLinkPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/tools/google-review-link#app`,
    name: 'Google Review Link and QR',
    alternateName: 'Free Google review link checker and QR code generator',
    url: `${SITE_URL}/tools/google-review-link`,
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
          <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }, { name: 'Google Review Link and QR', href: '/tools/google-review-link' }]} />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-container-max mx-auto px-gutter max-w-4xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free tool · No sign-up · No Google login
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">
            Google Review Link and QR: ask for reviews the right way
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Paste the review link from your Google Business Profile (or your Place ID). Get a checked, clean link, a QR code in print sizes,
            a printable “Scan to review us” card and ready messages for WhatsApp, SMS, email and your counter, in English, Hinglish and
            Hindi. Every message follows Google’s review rules.
          </p>
          <div className="mt-8">
            <ReviewLinkTool />
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">What you get</h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-bold text-slate-900">{f.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>

          <article className="mt-16 flex flex-col gap-5 text-slate-700 leading-relaxed">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">How to set up Google review requests, step by step</h2>
            <p>
              Most happy customers never leave a review because nobody asked, or because finding the review button takes too many taps. A
              direct link, a QR code where people pay and one honest message sent to everyone fix both problems.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 1: Copy your review link from Google</h3>
            <p>
              On a computer, go to business.google.com, select <strong>Read reviews</strong>, then <strong>Get more reviews</strong>, and copy the link.
              Google explains this in{' '}
              <a href="https://support.google.com/business/answer/16816815" target="_blank" rel="noopener noreferrer" className={a}>Create a Google link or QR code to request reviews</a>.
              If the option is missing, your profile may not be verified yet: see{' '}
              <a href="https://support.google.com/business/answer/7107242" target="_blank" rel="noopener noreferrer" className={a}>Verify your business on Google</a>.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 2: No link? Use your Place ID</h3>
            <p>
              Look up your business in Google’s official{' '}
              <a href="https://developers.google.com/maps/documentation/places/web-service/place-id" target="_blank" rel="noopener noreferrer" className={a}>Place ID Finder</a>{' '}
              and paste the ID. The tool builds a link of the form search.google.com/local/writereview?placeid=…. This format came from an
              older Google help article and is not in Google’s current pages, so open it on your phone before you print anything.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 3: Put the QR code where people pay</h3>
            <p>
              Download the size you need: a small one for bills and receipts, a medium one for table tents, a large one or the A5 card for your
              counter or reception. Google’s help page itself suggests receipts, thank-you emails, the end of a chat and a printed QR code
              in your store.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 4: Send the same message to every customer</h3>
            <p>
              Pick one moment, such as right after the visit or when the job is done, and send every customer the same request on WhatsApp,
              SMS or email. Asking only happy customers is review gating, which Google’s{' '}
              <a href="https://support.google.com/contributionpolicy/answer/7400114" target="_blank" rel="noopener noreferrer" className={a}>fake engagement policy</a>{' '}
              does not allow. Neither are rewards for reviews, asking for 5 stars, reviews from staff or family, or pressure to review on the spot.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 5: Reply to every review</h3>
            <p>
              Thank people for good reviews and answer bad ones calmly, without private details. Google’s help page{' '}
              <a href="https://support.google.com/business/answer/3474050" target="_blank" rel="noopener noreferrer" className={a}>Read and reply to reviews</a>{' '}
              covers the basics, and our free <Link href="/tools/review-reply-writer" className={a}>Review Reply Writer</Link> drafts replies for you. Check the rest
              of your profile with the <Link href="/tools/gbp-checklist" className={a}>Google Business Profile Checklist</Link>.
            </p>

            <p>
              For the full picture, browse our{' '}
              <Link href="/blog/industry/local-business" className={a}>local business guides</Link>, see how we work with{' '}
              <Link href="/industries/local-business" className={a}>local businesses and clinics</Link>, read about{' '}
              <Link href="/services/seo" className={a}>SEO and Google Business Profile</Link> work, or find more free tools on the{' '}
              <Link href="/tools" className={a}>Free Tools page</Link>.
            </p>
          </article>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About the Google Review Link and QR tool" badgeText="FAQ" description="How the link check, the QR code and the messages work." />
    </>
  );
}
