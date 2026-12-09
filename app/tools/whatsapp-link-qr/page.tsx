import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { constructMetadata, SITE_URL } from '../../../lib/seo-config';
import { Breadcrumb } from '../../../components/ui/Breadcrumb';
import { SchemaMarkup } from '../../../components/ui/SchemaMarkup';
import { FaqAccordion } from '../../../components/sections/FaqAccordion';
import { ORG_ID } from '../../../lib/schema';
import WhatsAppLinkTool from './WhatsAppLinkTool';

// Kept here (not in lib/seo-config pageMeta) so this tool's files stay self-contained.
const META = {
  title: 'Free WhatsApp Link and QR Code Generator (wa.me)',
  description:
    'Free WhatsApp link and QR code generator: make a wa.me click-to-chat link with a ready message, download the QR code in print sizes, print a chat card and copy a website button.',
  path: '/tools/whatsapp-link-qr',
};

export const metadata: Metadata = constructMetadata(META);

const a = 'text-royal-blue font-semibold underline';

const features = [
  { title: 'The official wa.me link', desc: 'Built in the format WhatsApp documents: your number with country code, digits only, plus your message with spaces and symbols encoded. You see the exact link before you use it.' },
  { title: 'Number check', desc: 'India, UAE, UK, US and more. We remove spaces, the + sign and a leading 0, and tell you if the digits cannot be a mobile number.' },
  { title: 'Ready messages in 3 languages', desc: 'Book an appointment, ask a price, place an order, ask about a product or visit the store, in English, Hinglish and Hindi, worded for your type of business. Edit them freely.' },
  { title: 'QR code in print sizes', desc: 'PNG files sized for a bill, a table tent and a counter card, plus an SVG that stays sharp at any size.' },
  { title: 'Printable A5 or A6 card', desc: '“Chat with us on WhatsApp” with your business name and number. Plain text only, no logo misuse.' },
  { title: 'Paste-ready snippets', desc: 'A website button, an Instagram bio line, a Google Business Profile tip and an email signature line.' },
  { title: 'Many links, one CSV', desc: 'Save a link for each product, branch or campaign in your browser and export them all as a CSV.' },
  { title: 'Fix Kit with AI prompts', desc: 'Wrong number format, number not on WhatsApp Business, long message, personal data, no greeting or a personal number: each gets WhatsApp’s own help page, click-by-click steps and a detailed AI prompt.' },
];

const faqs = [
  { question: 'What is a WhatsApp click-to-chat link?', answer: 'It is a web link that opens a WhatsApp chat with your number. WhatsApp documents the format in its help page “How to use click to chat”: https://wa.me/ followed by the full phone number in international format, and optionally ?text= followed by a URL-encoded message. When a customer taps it, WhatsApp opens with your number and the message ready to send.' },
  { question: 'How do I write my number in a wa.me link?', answer: 'Use the country code and the number, digits only. For India that is 91 followed by the 10-digit mobile number, for example 919876543210. WhatsApp says to leave out zeroes, brackets and dashes in front of the number. This tool does that for you, including removing a leading 0 and a + sign.' },
  { question: 'How do I add a pre-filled message?', answer: 'Add ?text= to the end of the link, followed by your message with spaces and special characters encoded (a space becomes %20). WhatsApp’s own example is https://wa.me/1XXXXXXXXXX?text=I\'m%20interested%20in%20your%20car%20for%20sale. The tool encodes the message for you. The customer can still edit the message before sending.' },
  { question: 'Does the QR code do anything special?', answer: 'No. The QR code simply holds the same wa.me link. When a customer scans it with their phone camera, the chat opens, so a printed QR works the same as a tapped link. WhatsApp’s click-to-chat page does not describe QR codes, so this is our own use of the link.' },
  { question: 'Does the number need WhatsApp Business?', answer: 'The link works with any WhatsApp account, but a business should use the WhatsApp Business app. It adds a business profile, greeting and away messages and quick replies. A normal WhatsApp account on a personal number works for the link, but customers see a bare number and you get none of those tools.' },
  { question: 'Can I send WhatsApp messages to a list of people with this?', answer: 'No, and you should not. WhatsApp’s Business Messaging Policy allows you to message people who gave you their number and agreed to hear from you. Messaging many people who never contacted you can get your access limited or removed. This tool is for links and QR codes that customers choose to tap or scan.' },
  { question: 'Can I use the WhatsApp logo on my QR card?', answer: 'This tool prints plain text only. WhatsApp’s brand guidelines say to use only the official logo files from its Brand Resource Center, unchanged, and not to combine the logo with other marks. If you want the logo, download it from WhatsApp’s brand page and place it yourself without changing it.' },
  { question: 'Is the tool free? What do you store?', answer: 'Yes, free with no sign-up. Your saved links stay in your own browser on your own device and are never sent to us. If you choose “Email me my WhatsApp kit”, we save your name, email, phone (if given), website (if given) and your link details, so our team can send the kit and follow up once.' },
];

export default function WhatsAppLinkPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/tools/whatsapp-link-qr#app`,
    name: 'WhatsApp Link and QR Generator',
    alternateName: 'Free wa.me link and WhatsApp QR code generator',
    url: `${SITE_URL}/tools/whatsapp-link-qr`,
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
          <Breadcrumb items={[{ name: 'Free Tools', href: '/tools' }, { name: 'WhatsApp Link and QR', href: '/tools/whatsapp-link-qr' }]} />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-container-max mx-auto px-gutter max-w-4xl">
          <span className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Free tool · No sign-up · Nothing sent to WhatsApp
          </span>
          <h1 className="mt-4 text-4xl sm:text-headline-lg font-extrabold text-slate-900 tracking-tight">
            WhatsApp Link and QR: let customers start a chat in one tap
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Enter your WhatsApp number and pick a first message. Get the official wa.me link, a QR code in print sizes, a printable
            “Chat with us on WhatsApp” card and ready snippets for your website, Instagram bio and email. Everything is built in your
            browser, and we check the number, the message and your setup.
          </p>
          <div className="mt-8">
            <WhatsAppLinkTool />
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
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">How to make a WhatsApp link and QR code, step by step</h2>
            <p>
              Customers rarely save a number and then open a chat. A link or QR code that opens the chat with a message already typed removes
              those steps, and a ready message tells you what they want from the first line.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 1: Use the right number</h3>
            <p>
              Use a mobile number that has WhatsApp on it, ideally in the{' '}
              <a href="https://faq.whatsapp.com/641572844337957" target="_blank" rel="noopener noreferrer" className={a}>WhatsApp Business app</a>{' '}
              so you get a business profile, a greeting message and an away message. Type the number without the country code, choose the country and
              the tool does the rest.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 2: Write a short first message</h3>
            <p>
              Write from the customer’s side: “Hi, I would like to book an appointment.” One or two sentences is plenty. Keep personal details,
              OTPs and payment information out of it. You can ask for a name or an order number in your first reply.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 3: Test the link, then place it</h3>
            <p>
              Open the link from a different phone. Then put it where customers already are: a button on your website, your Instagram bio, a
              Google Business Profile link, your email signature and a QR code at your counter, on your bill or on your visiting card. WhatsApp
              documents the link format in{' '}
              <a href="https://faq.whatsapp.com/general/chats/how-to-use-click-to-chat/" target="_blank" rel="noopener noreferrer" className={a}>How to use click to chat</a>.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 4: Set a greeting and reply fast</h3>
            <p>
              Turn on a greeting and an away message in the Business app (WhatsApp explains how in{' '}
              <a href="https://faq.whatsapp.com/501866148528310" target="_blank" rel="noopener noreferrer" className={a}>greeting messages</a> and{' '}
              <a href="https://faq.whatsapp.com/2565868990219715" target="_blank" rel="noopener noreferrer" className={a}>away messages</a>),
              so a customer who scans at night still gets an answer about when you will reply.
            </p>

            <h3 className="text-xl font-bold text-slate-900">Step 5: Never send bulk cold messages</h3>
            <p>
              WhatsApp is for people who contact you or have agreed to hear from you. The{' '}
              <a href="https://business.whatsapp.com/policy" target="_blank" rel="noopener noreferrer" className={a}>WhatsApp Business Messaging Policy</a>{' '}
              is clear about this, and breaking it can limit your access.
            </p>

            <p>
              Related free tools: <Link href="/tools/google-review-link" className={a}>Google Review Link and QR</Link>,{' '}
              <Link href="/tools/utm-builder" className={a}>UTM Builder</Link> and the{' '}
              <Link href="/tools/gbp-checklist" className={a}>Google Business Profile Checklist</Link>. For the full picture, browse our{' '}
              <Link href="/blog/industry/local-business" className={a}>local business guides</Link>, see how we work with{' '}
              <Link href="/industries/local-business" className={a}>local businesses and clinics</Link>, or find more on the{' '}
              <Link href="/tools" className={a}>Free Tools page</Link>.
            </p>
          </article>
        </div>
      </section>

      <FaqAccordion customFaqs={faqs} title="About the WhatsApp Link and QR tool" badgeText="FAQ" description="How the link, the QR code and the checks work." />
    </>
  );
}
