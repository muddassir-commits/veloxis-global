import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { constructMetadata, SITE_URL } from '../../../lib/seo-config';
import { Breadcrumb } from '../../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../../components/sections/FaqAccordion';
import { ORG_ID } from '../../../lib/schema';
import ReviewReplyTool from './ReviewReplyTool';

const META = {
  title: 'Free Google Review Reply Generator: Replies for Good and Bad Reviews',
  description:
    'Free review reply writer: paste your Google reviews and get 3 personal replies for each, in English, Hindi or Hinglish. Safe for clinics. No sign-up.',
  path: '/tools/review-reply-writer',
};

export const metadata: Metadata = constructMetadata(META);

const a = 'text-royal-blue font-semibold underline';

const features = [
  { title: 'Specific, not generic', desc: 'Each reply thanks the reviewer by first name and mentions what they wrote about: staff, waiting time, price, cleanliness, delivery, booking, food, classes and more.' },
  { title: 'Safe for bad reviews', desc: '1-3 star reviews get a calm reply that says sorry for how they feel without admitting fault, and moves the talk to your phone, WhatsApp or email. No arguing.' },
  { title: 'Safe for clinics', desc: 'For clinics and health details, replies never confirm someone is a patient and never mention a treatment, condition or visit.' },
  { title: 'Risk checks', desc: 'Flags legal threats, personal data, abusive words and reviews that look like spam, with Google’s official steps to report them.' },
  { title: 'Three tones, three languages', desc: 'Warm, professional or short. English, Hindi or Hinglish. Phrases rotate, so replies to different reviews do not read the same.' },
  { title: 'Copy, CSV or email', desc: 'Copy one reply, copy all, download a CSV for your team, or email everything to yourself with an AI prompt for more versions.' },
];

const faqs = [
  { question: 'How do I reply to a Google review?', answer: 'Sign in with the Google account that manages your Business Profile, search for your business name on Google (or open Google Maps > your profile picture > Your Business Profile), select Read reviews, then Reply next to the review. Paste your reply and post it. Your business must be verified, and Google checks replies before they show.' },
  { question: 'What should I write in reply to a negative review?', answer: 'Thank the person, say you are sorry they had a bad experience without admitting fault, mention the specific issue they raised, and give a phone, WhatsApp or email where you can sort it out privately. Keep it short, never argue and never offer anything in return for changing the review.' },
  { question: 'Should I reply to positive reviews too?', answer: 'Yes. Google’s tips ask owners to reply to reviews, keep replies short and avoid sending the same “thank you” to everyone. A reply that mentions what the customer liked shows future customers that a real person reads every review.' },
  { question: 'Is this tool using AI?', answer: 'No paid AI. Replies are built by rules from our own phrase lists: the tool reads the review for stars, topics and risks, then puts together three drafts. For more versions, each review has a ready-made prompt you can paste into ChatGPT, Claude or Gemini.' },
  { question: 'Are my reviews uploaded or saved?', answer: 'The replies are written inside your browser. Your website address is sent only if you press “Read my website”. Only if you choose “Email me my replies” are the pasted reviews sent to our server to build the email; we keep only the counts, not the review text.' },
  { question: 'How should a clinic or doctor reply to reviews?', answer: 'Never confirm that the reviewer is a patient and never mention a treatment, condition, test or visit, even if the reviewer did. Thank them, say you would like to hear more, and give the clinic’s phone or email. Turn on the clinic business type and the tool writes replies this way.' },
  { question: 'Can I get a fake or abusive Google review removed?', answer: 'You cannot delete a review yourself. You can report it from your Business Profile (three dots > Report review) or the Reviews Management Tool if it breaks Google’s policies, for example spam, conflict of interest, profanity, harassment or personal information. Google says evaluation usually takes several days, and you can appeal once.' },
  { question: 'Can I reply in Hindi or Hinglish?', answer: 'Yes. Pick Hindi or Hinglish and every draft is written in that language. It often helps to reply in the language the reviewer used.' },
];

export default function ReviewReplyWriterPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/tools/review-reply-writer#app`,
    name: 'Review Reply Writer',
    alternateName: 'Free Google review reply generator',
    url: `${SITE_URL}/tools/review-reply-writer`,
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
          <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }, { name: 'Review Reply Writer', href: '/tools/review-reply-writer' }]} />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-container-max mx-auto px-gutter max-w-5xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free tool · No sign-up · Written in your browser
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">
            Review Reply Writer: personal replies to your Google reviews
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Paste one review or a whole page of them from Google. For each review you get three ready-to-post replies that thank the
            person by name, mention what they said and, for bad reviews, move the conversation to your phone or WhatsApp without arguing
            or admitting fault. In English, Hindi or Hinglish.
          </p>
          <div className="mt-8">
            <ReviewReplyTool />
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">What the writer does</h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-bold text-slate-900">{f.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>

          <article className="mt-16 flex flex-col gap-5 text-slate-700 leading-relaxed">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">How to reply to Google reviews, step by step</h2>
            <p>
              A reply is read by the reviewer once, and by every future customer who opens your profile. That second audience is the one
              that matters: they want to see that a real person reads the reviews and deals with problems calmly.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 1: Tell the tool about your business</h3>
            <p>
              Add your website and we read your business name, type and city, or type them in. Add the phone, WhatsApp or email you want
              unhappy customers to use. If you run a clinic, choose Clinic / healthcare so replies stay privacy-safe.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 2: Paste your reviews</h3>
            <p>
              On Google Maps or Google Search, open your reviews, select the text of the reviews you want to answer, copy and paste it here.
              The tool finds each reviewer&rsquo;s name, the review and any reply you already posted. You can also type one review per line.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 3: Check the stars and pick a tone</h3>
            <p>
              The star rating usually does not come through when you copy reviews, so the tool guesses it from the words. Correct any guess and the replies change
              at once. Choose warm, professional or short, and the language.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 4: Edit, copy and post</h3>
            <p>
              Read each draft and make it true: never promise something you have not checked. Then follow Google&rsquo;s steps to{' '}
              <a href="https://support.google.com/business/answer/3474050" target="_blank" rel="noopener noreferrer" className={a}>read and reply to reviews</a>.
              Google checks replies before they appear.
            </p>

            <h3 className="text-xl font-bold text-slate-900">The rules every reply follows</h3>
            <p>
              Google&rsquo;s{' '}
              <a href="https://support.google.com/business/answer/3474122" target="_blank" rel="noopener noreferrer" className={a}>tips for replying to reviews</a>{' '}
              ask owners to be professional and polite, keep replies short and conversational, apologise when appropriate, avoid sending the
              same &ldquo;thank you&rdquo; to everyone and never share a reviewer&rsquo;s private information. Google&rsquo;s{' '}
              <a href="https://support.google.com/contributionpolicy/answer/7400114" target="_blank" rel="noopener noreferrer" className={a}>Maps content policy</a>{' '}
              does not allow offering discounts, free goods or anything else in exchange for posting, changing or removing a review. Every
              draft from this tool follows these rules. Reviews that break the policy can be{' '}
              <a href="https://support.google.com/business/answer/4596773" target="_blank" rel="noopener noreferrer" className={a}>reported to Google</a>; the
              Fix Kit shows how.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Replying is half the job</h3>
            <p>
              Replies work best on a profile that is complete and that gets new reviews every week. Get your direct review link and QR code
              with our free <Link href="/tools/google-review-link" className={a}>Google review link tool</Link>, check your profile with our free{' '}
              <Link href="/tools/gbp-checklist" className={a}>Google Business Profile checklist</Link>, see how we work with{' '}
              <Link href="/industries/local-business" className={a}>local businesses and clinics</Link>, or find more free tools on the{' '}
              <Link href="/tools" className={a}>Free Tools page</Link>.
            </p>
          </article>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About the Review Reply Writer" badgeText="FAQ" description="How the replies are written and what happens to your reviews." />
    </>
  );
}
