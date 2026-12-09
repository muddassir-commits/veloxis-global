import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { constructMetadata, SITE_URL } from '../../../lib/seo-config';
import { Breadcrumb } from '../../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../../components/sections/FaqAccordion';
import { ORG_ID } from '../../../lib/schema';
import WhatsAppFollowupTool from './WhatsAppFollowupTool';

// Kept here (not in lib/seo-config pageMeta) so this tool's files stay self-contained.
const META = {
  title: 'Free WhatsApp Follow-up Message Writer for Leads',
  description:
    'Free WhatsApp follow-up message writer: day 0, 1, 3 and 7 messages for new enquiries, price and booking replies, a review request and a quick replies pack, in your tone.',
  path: '/tools/whatsapp-followup-writer',
};

export const metadata: Metadata = constructMetadata(META);

const a = 'text-royal-blue font-semibold underline';

const features = [
  { title: 'Day 0, 1, 3 and 7 sequence', desc: 'A first reply for minutes after the enquiry, a gentle check-in, a “still here” message and a polite last message that closes the loop.' },
  { title: 'Replies for common moments', desc: 'They asked the price, no reply after you quoted, a reminder the day before a booking, and a review request after the visit.' },
  { title: 'Written for your business', desc: 'About 20 business types, your service, where the lead came from, your staff name and your next step (book, free consultation, call or details).' },
  { title: 'Three tones', desc: 'Friendly, professional or short Hinglish. Edit any message in the box before you copy it.' },
  { title: 'Copy and Open in WhatsApp', desc: 'Every message has a copy button and a character count. Add the lead’s number and each message also opens in WhatsApp with the text filled in.' },
  { title: 'Quick replies pack', desc: 'Eight saved replies with shortcuts such as /hello and /price for the WhatsApp Business app, with click-by-click steps to save them.' },
  { title: 'Rules built in', desc: 'Only people who contacted you or agreed, no bulk cold messages, stop after a no, and the 24-hour window for the WhatsApp Business Platform, each with its official source.' },
  { title: 'Fix Kit with AI prompts', desc: 'Greeting and away messages, quick replies, labels, personal number, the 24-hour window and permission: each gets steps and a detailed AI prompt filled with your messages.' },
];

const faqs = [
  { question: 'Can I send these messages to anyone?', answer: 'No. WhatsApp’s Business Messaging Policy only allows messages to people who contacted you or gave you their number and agreed to hear from you. Use these follow-ups for people who sent an enquiry, wrote to you, called or visited. Never use them for a bought or copied list, and stop when someone says no or stop.' },
  { question: 'How many follow-ups should I send?', answer: 'This tool writes four: day 0 (within minutes), day 1, day 3 and a last polite message on day 7. We chose a short sequence so that you stay helpful and never pushy. We do not claim any reply rate for it. Stop at once if the person replies, books or says no.' },
  { question: 'What is the 24-hour customer service window?', answer: 'On the WhatsApp Business Platform (the API that tools and agencies use), a 24-hour window opens each time a customer messages you. Inside it you can send free-form replies. After it closes you need an approved message template. Meta explains it in its “Service messages” documentation. The WhatsApp Business app on your phone works differently: you can message people who have chatted with you, and the policy still applies.' },
  { question: 'How do I save these as quick replies?', answer: 'Open the WhatsApp Business app, go to Business tools, then Quick replies, tap Add, paste the message and give it a shortcut that starts with a slash, such as /hello. In any chat, type / and tap the reply. The Fix Kit in the tool lists every step, and WhatsApp’s About WhatsApp Business page lists the feature.' },
  { question: 'Do I need the WhatsApp Business app?', answer: 'You can copy the messages into any WhatsApp, but the Business app adds quick replies, labels, a greeting message and an away message, which make a follow-up routine far easier. It is free. The same number cannot be on both apps at once.' },
  { question: 'Does the tool use AI?', answer: 'No. The messages are built from plain templates we wrote, filled with the details you type. The Fix Kit gives you detailed AI prompts, pre-filled with your messages, that you can paste into ChatGPT, Claude or Gemini if you want the messages rewritten in your own voice.' },
  { question: 'Should the messages mention a price?', answer: 'Only if you add it yourself. The tool never invents a price. The price replies ask two quick questions before you quote, which keeps the quote accurate. Put your own price where it fits.' },
  { question: 'Is the tool free? What do you store?', answer: 'Yes, free with no sign-up. The messages are built in your browser and the lead’s number is never sent to us. If you choose “Email me the full report”, we save your name, email, phone (if given), website (if given) and your business details, so our team can send the report and follow up once.' },
];

export default function WhatsAppFollowupPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/tools/whatsapp-followup-writer#app`,
    name: 'WhatsApp Follow-up Message Writer',
    alternateName: 'Free WhatsApp follow-up messages for leads',
    url: `${SITE_URL}/tools/whatsapp-followup-writer`,
    description: META.description,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any (web browser)',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    provider: { '@id': ORG_ID },
    inLanguage: 'en-IN',
    featureList: features.map((f) => f.title),
  };
  const howTo = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to follow up a new enquiry on WhatsApp',
    step: [
      { '@type': 'HowToStep', name: 'Reply within minutes', text: 'Send the day 0 message soon after the enquiry, signed with a real name and offering one clear next step.' },
      { '@type': 'HowToStep', name: 'Follow up gently on day 1 and day 3', text: 'If there is no reply, send a short check-in on day 1 and a “still here to help” message on day 3.' },
      { '@type': 'HowToStep', name: 'Close the loop on day 7', text: 'Send one polite last message and then stop, unless the person replies.' },
      { '@type': 'HowToStep', name: 'Stop when asked', text: 'If the person says no or stop, or blocks you, do not message them again.' },
    ],
  };

  return (
    <>
      <SchemaMarkup schema={schema} />
      <SchemaMarkup schema={howTo} />
      <section className="bg-slate-50 pt-16 lg:pt-[72px] border-b border-slate-100">
        <div className="max-w-container-max mx-auto px-gutter">
          <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }, { name: 'WhatsApp Follow-up Writer', href: '/tools/whatsapp-followup-writer' }]} />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-container-max mx-auto px-gutter max-w-4xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free tool · No sign-up · Nothing sent to WhatsApp
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">
            WhatsApp follow-up messages for new enquiries, written in your tone
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Tell us about your business and the enquiry. Get a day 0, day 1, day 3 and day 7 follow-up, replies for price and booking moments, a
            review request and a quick replies pack for the WhatsApp Business app. Made in your browser from plain templates, with the WhatsApp
            rules built in.
          </p>
          <div className="mt-8">
            <WhatsAppFollowupTool />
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
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">How to follow up a WhatsApp enquiry, step by step</h2>
            <p>
              Someone who just sent an enquiry is thinking about you right now. A quick, personal reply and two or three polite follow-ups keep the
              conversation open without pushing. Here is the routine this tool writes for you.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 1: Reply within minutes (day 0)</h3>
            <p>
              Say who you are, thank them for contacting you, name what they asked about and offer one next step. Set a{' '}
              <a href="https://faq.whatsapp.com/501866148528310" target="_blank" rel="noopener noreferrer" className={a}>greeting message</a> and an{' '}
              <a href="https://faq.whatsapp.com/2565868990219715" target="_blank" rel="noopener noreferrer" className={a}>away message</a> in the
              WhatsApp Business app so nobody waits in silence.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 2: Check in on day 1 and day 3</h3>
            <p>
              If there is no reply, send a short check-in and then a “still here to help” message. Each one asks one easy question. Never repeat the
              same text.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 3: Close the loop on day 7, then stop</h3>
            <p>
              The last message says you will not keep messaging, and that they can reply any time. Then stop. Label the chat so you do not message
              again unless they write to you.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 4: Know the rules</h3>
            <p>
              Message only people who contacted you or agreed to hear from you. The{' '}
              <a href="https://business.whatsapp.com/policy" target="_blank" rel="noopener noreferrer" className={a}>WhatsApp Business Messaging Policy</a>{' '}
              is clear about this. If you send through the WhatsApp Business Platform, read Meta’s{' '}
              <a href="https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages" target="_blank" rel="noopener noreferrer" className={a}>service messages</a>{' '}
              page for the 24-hour window and when approved templates are needed.
            </p>

            <p>
              Related free tools: <Link href="/tools/whatsapp-link-qr" className={a}>WhatsApp Link and QR</Link>,{' '}
              <Link href="/tools/google-review-link" className={a}>Google Review Link and QR</Link> and the{' '}
              <Link href="/tools/gbp-checklist" className={a}>Google Business Profile Checklist</Link>. Browse our{' '}
              <Link href="/blog/industry/local-business" className={a}>local business guides</Link>, see how we work with{' '}
              <Link href="/industries/local-business" className={a}>local businesses and clinics</Link>, or find more on the{' '}
              <Link href="/tools" className={a}>Free Tools page</Link>.
            </p>
          </article>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About the WhatsApp Follow-up Message Writer" badgeText="FAQ" description="How the messages, the rules and the quick replies work." />
    </>
  );
}
