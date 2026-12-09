import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { constructMetadata, SITE_URL } from '../../../lib/seo-config';
import { Breadcrumb } from '../../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../../components/sections/FaqAccordion';
import { ORG_ID } from '../../../lib/schema';
import FakeLeadTool from './FakeLeadTool';

const META = {
  title: 'Free Fake Lead Checker: Find Junk Leads in Your Lead List',
  description:
    'Free fake lead checker: upload leads from Meta lead ads, Google or your website and spot fake numbers, junk names, repeats and bots. Runs in your browser.',
  path: '/tools/fake-lead-checker',
};

export const metadata: Metadata = constructMetadata(META);

const a = 'text-royal-blue font-semibold underline';

const checksList = [
  { title: 'Phone numbers', desc: 'Is it a possible number for your country? India: 10 digits starting 6, 7, 8 or 9 (after +91 or 0). Also the UAE, USA and UK. Catches 9999999999, 1234567890 and repeated blocks.' },
  { title: 'Names', desc: '“test”, “asdf”, “abc”, single letters, numbers in the name and keys pressed in a row.' },
  { title: 'Emails', desc: 'Broken addresses, placeholder domains like example.com, throwaway inboxes like Mailinator, and typos like gmial.com.' },
  { title: 'Duplicates', desc: 'The same phone (+91 98… and 098… count as one) or the same email, even with Gmail dots or +tags.' },
  { title: 'Bot patterns', desc: 'Three or more leads that arrived less than 5 seconds apart, when your file has a time column with seconds.' },
  { title: 'Service area', desc: 'Leads from cities you do not serve, and phone numbers from another country.' },
];

const faqs = [
  { question: 'How do I know if my leads are fake?', answer: 'Look for signs that no real person meant to be contacted: a phone number that cannot exist (wrong length or starting digit), all-same or sequential digits, names like “test” or “asdf”, throwaway or misspelt emails, the same person many times, and several leads arriving seconds apart. The Fake Lead Checker tests every lead for all of these and gives the reason for each.' },
  { question: 'Is my lead list uploaded to your server?', answer: 'No. The list is read and checked by your own browser, on your device. Nothing from it is sent to us or saved. Only if you choose “Email me the report” do we receive the counts (for example, how many invalid numbers), never the names, phone numbers or emails of your leads.' },
  { question: 'Why do I get fake leads from Meta (Facebook) lead ads?', answer: 'Instant Forms are pre-filled from the person’s profile, which makes sending very easy, including by accident or by people who only want a freebie. Meta offers a “Higher intent” form type that adds a review step before sending, and you can add a custom question only a real buyer would answer. The Fix Kit shows both, step by step, with Meta’s own help pages.' },
  { question: 'How do I export my leads from Meta or Google Ads?', answer: 'Meta: open Meta Business Suite or Ads Manager, go to the Leads Center or the form in your Page’s Forms library, and download the leads as CSV. Google Ads: open the lead form asset and download the leads CSV. Then upload the file here. The tool reads Meta’s tab-separated download directly.' },
  { question: 'What does “Check” mean compared with “Likely fake”?', answer: '“Likely fake” means the lead cannot be a real contact as given, for example an impossible phone number, a placeholder name or a throwaway email. “Check” means it may be real but needs a look: a duplicate, a typo in the email, a lead from outside your area or one that arrived in a burst. Send “Check” leads a short confirmation message.' },
  { question: 'Which countries’ phone numbers can it check?', answer: 'India, the UAE, the USA and the UK, with simple rules shown on this page. India uses the 10-digit mobile rule, so a landline number will show as invalid. For other countries it only checks that the number has 7 to 15 digits, the international maximum.' },
  { question: 'Can it handle large lists?', answer: 'Yes. It checks thousands of leads in a second or two in a normal browser, shows them 50 at a time and lets you download the cleaned list as a CSV that opens in Excel or Google Sheets.' },
  { question: 'Why does it ask about my business?', answer: 'Because the right answer depends on it: which country’s phone rules to use, which cities you serve, and whether your leads come from Meta, Google or your website. The fix steps and AI prompts use these details. If you add your website, we read it to fill them in, and you can correct anything.' },
];

export default function FakeLeadCheckerPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/tools/fake-lead-checker#app`,
    name: 'Fake Lead Checker',
    alternateName: 'Free lead list checker for fake numbers, junk names and duplicates',
    url: `${SITE_URL}/tools/fake-lead-checker`,
    description: META.description,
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
          <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }, { name: 'Fake Lead Checker', href: '/tools/fake-lead-checker' }]} />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-container-max mx-auto px-gutter max-w-4xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free tool · No sign-up · Your list stays on your device
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">
            Fake Lead Checker: find the junk in your lead list
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Paste your leads or upload the CSV from Meta lead ads, a Google Ads lead form, your website or your CRM. Every lead gets a
            verdict, Good, Check or Likely fake, with the reason. Download a cleaned list for your team, then use the Fix Kit to stop
            fake leads at the form.
          </p>
          <div className="mt-8">
            <FakeLeadTool />
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="max-w-container-max mx-auto px-gutter max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">What the checker looks at</h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {checksList.map((c) => (
              <div key={c.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-bold text-slate-900">{c.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{c.desc}</p>
              </div>
            ))}
          </div>

          <article className="mt-16 flex flex-col gap-5 text-slate-700 leading-relaxed">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">How to check your leads for fakes, step by step</h2>
            <p>
              Calling a wrong number or chasing a “test” lead wastes the same time as a real call that goes nowhere. Worse, if junk leads
              count as conversions, your ads learn to find more people like them. Checking the list takes a minute and tells you where the
              problem starts.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 1: Export your leads</h3>
            <p>
              From Meta, download the leads of your Instant Form as a CSV from the Leads Center or the form library. From Google Ads,
              download the leads of your lead form asset. From a website form or CRM, export to CSV. Excel files: save them as CSV first.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 2: Tell the tool about your business</h3>
            <p>
              Choose the country your customers are in (it sets the phone rules), the cities you serve and where the leads came from. Add
              your website if you like: we read it to fill in your business type and city, and you can correct anything.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 3: Upload, check the columns, run</h3>
            <p>
              The tool finds the name, phone, email, time and city columns by itself. Check the guesses, fix any that are wrong, and press
              Check. A list of a few thousand leads takes about a second.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 4: Read the verdicts</h3>
            <p>
              <strong>Likely fake</strong> leads cannot be a real contact as given: an impossible number, a placeholder name, a throwaway
              email or no contact details at all. <strong>Check</strong> leads may be real: duplicates, email typos, out-of-area leads or
              leads that arrived in a burst. <strong>Good</strong> leads passed every check. Passing does not prove a lead is genuine, it
              only means nothing looked wrong.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 5: Download the cleaned list</h3>
            <p>
              The cleaned list drops Likely fake leads and repeat copies, and keeps Check leads with the reason so your team knows what to
              confirm. The “Check these” file is the short list to review. Both are made in your browser.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 6: Fix the form, not just the list</h3>
            <p>
              The Fix Kit gives the official setting for each problem. On Meta, the{' '}
              <a href="https://www.facebook.com/business/help/252352181957512" target="_blank" rel="noopener noreferrer" className={a}>Higher intent form type</a>{' '}
              adds a review step and{' '}
              <a href="https://www.facebook.com/business/help/774623835981457" target="_blank" rel="noopener noreferrer" className={a}>custom questions</a>{' '}
              filter casual clicks. On Google Ads, a{' '}
              <a href="https://support.google.com/google-ads/answer/16726130" target="_blank" rel="noopener noreferrer" className={a}>“More qualified” lead form</a>{' '}
              and{' '}
              <a href="https://support.google.com/google-ads/answer/16804244" target="_blank" rel="noopener noreferrer" className={a}>phone number verification</a>{' '}
              (Search campaigns) stop many invalid numbers. On your website, a free captcha such as{' '}
              <a href="https://developers.cloudflare.com/turnstile/" target="_blank" rel="noopener noreferrer" className={a}>Cloudflare Turnstile</a>, a hidden
              honeypot field and a strict phone pattern block most bots. Then check whether your form and tracking count only real
              submissions with the free <Link href="/tools/lead-leak-checker" className={a}>Lead Leak Checker</Link>.
            </p>

            <h3 className="text-xl font-bold text-slate-900">The phone rules we use</h3>
            <p>
              We keep the rules simple so every verdict is easy to explain. <strong>India:</strong> after removing +91, 91 or 0, a mobile
              number has 10 digits and starts with 6, 7, 8 or 9 (landlines will show as invalid). <strong>UAE:</strong> after +971 or 0,
              9 digits starting 50, 52, 54, 55, 56 or 58 for mobiles, or 8 digits for landlines. <strong>USA:</strong> after +1, 10 digits
              where the area code and the next part do not start with 0 or 1. <strong>UK:</strong> after +44 or 0, 10 digits starting 7 for
              mobiles, or a number starting 1, 2 or 3 for landlines. <strong>Other countries:</strong> 7 to 15 digits, the maximum length
              in the international{' '}
              <a href="https://www.itu.int/rec/T-REC-E.164" target="_blank" rel="noopener noreferrer" className={a}>E.164 numbering plan</a>.
              No checker can prove a number is switched on; only a call, a WhatsApp reply or a one-time code can.
            </p>

            <p>
              Fewer fake leads is half the job; the other half is replying fast to the real ones. See how we work with{' '}
              <Link href="/industries/local-business" className={a}>local businesses and clinics</Link>,{' '}
              <Link href="/industries/real-estate" className={a}>real estate</Link> and{' '}
              <Link href="/industries/ecommerce" className={a}>e-commerce brands</Link>, read about{' '}
              <Link href="/services/paid-ads" className={a}>Meta and Google ads management</Link>, or find more free tools on the{' '}
              <Link href="/tools" className={a}>Free Tools page</Link>.
            </p>
          </article>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About the Fake Lead Checker" badgeText="FAQ" description="How the checks work and what happens to your list." />
    </>
  );
}
