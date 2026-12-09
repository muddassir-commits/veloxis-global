'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Building2, MessageSquareText, Loader2, Globe, Download, Mail, ArrowRight, ExternalLink, ShieldCheck, Zap, Send,
} from 'lucide-react';
import { trackEvent } from '../../../lib/analytics';
import { FixKit, CopyButton } from '../../../components/tools/FixKit';
import { Turnstile } from '../../../components/tools/Turnstile';
import type { BusinessProfile } from '../../../lib/tools/businessProfile';
import { buildLink, download, normaliseNumber } from '../../../lib/tools/wa-link';
import { COUNTRIES } from '../../../lib/tools/wa-link-data';
import {
  allAsText, buildFixKit, buildMessages, buildQuickReplies, charCount, CONSENTS, findIssues, WA_ACCOUNTS,
  type Consent, type FuInput, type GreetingSet, type Msg, type QuickReply, type WaAccount,
} from '../../../lib/tools/wa-followup';
import { FU_TYPES, NEXT_STEPS, OFFICIAL, SOURCES, TONES, typeById, typeFromBase, type NextStep, type Source, type Tone } from '../../../lib/tools/wa-followup-data';

const input = 'w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-royal-blue focus:ring-2 focus:ring-blue-100 outline-none';
const label = 'text-sm font-semibold text-slate-800';
const a = 'text-royal-blue font-semibold underline';
const TOOL = 'whatsapp-followup-writer';

const EMPTY: FuInput = {
  businessName: '', typeId: '', city: '', about: '', website: '', service: '', source: 'website', tone: 'friendly', staff: '',
  nextStep: 'book', offer: '', waAccount: 'business-app', greeting: 'not-sure', consent: 'contacted',
};

interface Built {
  id: number;
  profile: FuInput;
  msgs: Msg[];
  qrs: QuickReply[];
  country: string;
  customer: string;
}

export default function WhatsAppFollowupTool() {
  const [p, setP] = useState<FuInput>(EMPTY);
  const [read, setRead] = useState<BusinessProfile | null>(null);
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);
  const [country, setCountry] = useState('IN');
  const [customer, setCustomer] = useState('');
  const [built, setBuilt] = useState<Built | null>(null);
  const [needType, setNeedType] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const counter = useRef(0);

  const set = <K extends keyof FuInput>(k: K, v: FuInput[K]) => setP((o) => ({ ...o, [k]: v }));

  async function readWebsite() {
    if (!p.website.trim()) {
      setReadError('Enter your website address first, or type your business name below.');
      return;
    }
    setReading(true);
    setReadError('');
    try {
      const res = await fetch('/api/tools/whatsapp-followup-writer/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: p.website, captcha }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not read that website.');
      const bp: BusinessProfile = data.profile;
      setRead(bp);
      if (!bp.fromWebsite) setReadError('We could not read that website. Please type your details below.');
      setP((old) => ({
        ...old,
        businessName: old.businessName || (bp.fromWebsite ? bp.name : ''),
        typeId: old.typeId || (bp.type ? typeFromBase(bp.type) : ''),
        about: old.about || bp.about,
        city: old.city || bp.city,
      }));
    } catch (e) {
      setReadError((e as Error).message);
    } finally {
      setReading(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  function build() {
    if (!p.typeId || !p.businessName.trim()) {
      setNeedType(true);
      return;
    }
    setNeedType(false);
    const profile = { ...p };
    counter.current += 1;
    setBuilt({ id: counter.current, profile, msgs: buildMessages(profile), qrs: buildQuickReplies(profile), country, customer });
    trackEvent('wa_followup_built', {
      tool: TOOL, business_type: profile.typeId, tone: profile.tone, source: profile.source, next_step: profile.nextStep,
      consent: profile.consent, wa_account: profile.waAccount,
    });
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  const date = useMemo(() => new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }), []);
  const fixes = useMemo(() => (built ? buildFixKit(findIssues(built.profile), built.profile, built.msgs, date) : []), [built, date]);
  const num = built && built.customer.trim() ? normaliseNumber(built.country, built.customer) : null;

  return (
    <div className="flex flex-col gap-8">
      <PolicyBox heading="Before you write: use WhatsApp the right way" />

      {/* Step 1: the business */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Building2 className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 1: Your business</h2>
        <p className="mt-1 text-sm text-slate-600">Add your website and we fill in the name, type and city for you. Correct anything, or type it by hand.</p>

        <div className="mt-4 flex flex-col gap-2">
          <label htmlFor="fu-site" className={label}>Your website (optional)</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input id="fu-site" type="text" inputMode="url" autoComplete="url" value={p.website} onChange={(e) => set('website', e.target.value)} placeholder="yourbusiness.in" maxLength={300} className={`${input} flex-1`} />
            <button type="button" onClick={readWebsite} disabled={reading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-700 disabled:opacity-60">
              {reading ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <Globe className="w-5 h-5" aria-hidden="true" />}
              {reading ? 'Reading…' : 'Read my website'}
            </button>
          </div>
          <Turnstile onToken={setCaptcha} resetKey={captchaReset} />
          {readError && <p role="alert" className="text-sm text-amber-700">{readError}</p>}
          {read?.fromWebsite && (
            <p className="text-sm text-slate-600 rounded-xl bg-slate-50 border border-slate-200 p-3">
              <strong className="text-slate-900">We read:</strong> {read.name} · {read.typeLabel || 'type not clear'} · {read.city || 'city not found'}
              {read.typeSource === 'detected' && read.typeReason ? ` (${read.typeReason})` : ''}. Correct anything below.
            </p>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input aria-label="Business name" value={p.businessName} onChange={(e) => set('businessName', e.target.value)} placeholder="Business name" maxLength={100} className={input} />
          <select aria-label="Business type" value={p.typeId} onChange={(e) => set('typeId', e.target.value)} className={input}>
            <option value="">Business type</option>
            {FU_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
          <input aria-label="Your city" value={p.city} onChange={(e) => set('city', e.target.value)} placeholder="Your city, e.g. Lucknow" maxLength={60} className={input} />
          <select aria-label="Which WhatsApp do you use?" value={p.waAccount} onChange={(e) => set('waAccount', e.target.value as WaAccount)} className={input}>
            {WA_ACCOUNTS.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}
          </select>
          <select aria-label="Greeting and away message" value={p.greeting} onChange={(e) => set('greeting', e.target.value as GreetingSet)} className={input}>
            <option value="not-sure">Greeting / away message: not sure</option>
            <option value="yes">I have set a greeting and away message</option>
            <option value="no">I have not set them</option>
          </select>
          <select aria-label="Who will you follow up?" value={p.consent} onChange={(e) => set('consent', e.target.value as Consent)} className={input}>
            {CONSENTS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>
        {needType && <p role="alert" className="mt-3 text-sm text-red-700">Please add your business name and choose a business type.</p>}
      </section>

      {/* Step 2: the lead */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><MessageSquareText className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 2: The enquiry and your style</h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="fu-service" className={label}>What was the enquiry about?</label>
            <input id="fu-service" value={p.service} onChange={(e) => set('service', e.target.value)} placeholder={p.typeId ? `e.g. ${typeById(p.typeId).service}` : 'e.g. teeth whitening, 2 BHK, bridal makeup'} maxLength={100} className={input} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="fu-source" className={label}>Where did the lead come from?</label>
            <select id="fu-source" value={p.source} onChange={(e) => set('source', e.target.value as Source)} className={input}>
              {SOURCES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="fu-staff" className={label}>Your name or staff name (to sign with)</label>
            <input id="fu-staff" value={p.staff} onChange={(e) => set('staff', e.target.value)} placeholder="e.g. Priya" maxLength={50} className={input} autoComplete="given-name" />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="fu-step" className={label}>Next step you want</label>
            <select id="fu-step" value={p.nextStep} onChange={(e) => set('nextStep', e.target.value as NextStep)} className={input}>
              {NEXT_STEPS.map((n) => <option key={n.value} value={n.value}>{n.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label htmlFor="fu-offer" className={label}>Offer or note to add (optional)</label>
            <input id="fu-offer" value={p.offer} onChange={(e) => set('offer', e.target.value)} placeholder="e.g. first consultation is free this month" maxLength={140} className={input} />
            <p className="text-xs text-slate-500">Only write an offer you really have. We add it to the day 0 message exactly as you type it.</p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-1">
          <span className={label}>Tone</span>
          <div role="tablist" aria-label="Tone" className="flex flex-wrap gap-2 pt-1">
            {TONES.map((t) => (
              <button key={t.value} type="button" role="tab" aria-selected={p.tone === t.value} onClick={() => set('tone', t.value as Tone)} className={`rounded-full border px-4 py-2 text-sm font-bold ${p.tone === t.value ? 'border-royal-blue bg-royal-blue text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl bg-slate-50 border border-slate-200 p-4">
          <p className="sm:col-span-3 text-sm text-slate-700"><strong>Optional:</strong> the lead’s WhatsApp number, so each message gets an “Open in WhatsApp” button that fills the message in for you. Only for a person who contacted you or agreed to hear from you. We do not store it.</p>
          <select aria-label="Lead’s country" value={country} onChange={(e) => setCountry(e.target.value)} className={input}>
            {COUNTRIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <input aria-label="Lead’s WhatsApp number" type="tel" inputMode="tel" value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Lead’s number" maxLength={30} className={`${input} sm:col-span-2`} />
        </div>

        <button type="button" onClick={build} className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-royal-blue px-6 py-3 font-bold text-white hover:bg-blue-700">
          <Zap className="w-5 h-5" aria-hidden="true" /> Write my messages
        </button>
      </section>

      {built && (
        <div ref={resultRef} className="flex flex-col gap-8 scroll-mt-24">
          {built.profile.consent === 'cold-list' && (
            <section role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5">
              <p className="font-bold text-red-800">Do not send these to people who never contacted you.</p>
              <p className="mt-1 text-sm text-red-700">WhatsApp’s policy only allows messages to people who gave you their number and agreed to hear from you. See the Fix Kit below.</p>
            </section>
          )}
          {num && !num.ok && (
            <section role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">We could not use the lead’s number: {num.error} The messages below still work with Copy.</section>
          )}

          <MessageList key={`seq-${built.id}`} title="Your follow-up sequence" intro="Send them in this order. Stop the moment the person replies, says no, or asks you to stop." msgs={built.msgs.filter((m) => m.group === 'sequence')} num={num && num.ok ? num.number : ''} />
          <MessageList key={`var-${built.id}`} title="Replies for common moments" intro="Use these when the situation comes up." msgs={built.msgs.filter((m) => m.group === 'variant')} num={num && num.ok ? num.number : ''} note={<>For the review message, make your direct review link with our free <Link href="/tools/google-review-link" className={a}>Google Review Link and QR</Link> and paste it where it says [paste your Google review link].</>} />
          <QuickRepliesBox key={`qr-${built.id}`} qrs={built.qrs} />

          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => { download('whatsapp-follow-ups.txt', allAsText(built.msgs, built.qrs), 'text/plain'); trackEvent('wa_followup_download', { tool: TOOL }); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 font-bold text-slate-800 hover:bg-slate-50">
              <Download className="w-4 h-4" aria-hidden="true" /> Download all as a text file
            </button>
          </div>

          <PolicyBox heading="Your follow-up rules" />

          {fixes.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-slate-900">Fix Kit: {fixes.length} thing{fixes.length > 1 ? 's' : ''} to set up or fix</h2>
              <p className="mt-1 text-sm text-slate-600">Each one: why it matters (with WhatsApp’s or Meta’s own page), click-by-click steps, and an AI prompt filled with your business and your messages.</p>
              <div className="mt-4"><FixKit items={fixes} tool={TOOL} /></div>
            </section>
          )}

          <ReportForm built={built} />

          <section className="rounded-2xl bg-slate-900 p-6 text-white">
            <h2 className="text-xl font-extrabold">Want a WhatsApp assistant that replies and follows up for you?</h2>
            <p className="mt-2 text-slate-300 text-sm">Our team can set up WhatsApp replies and follow-ups for people who contact your business, so no enquiry waits. Talk to us on a free call first. No obligation.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href="https://cal.com/veloxisglobal/free-marketing-audit-call" target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('tool_cta_click', { tool: TOOL, cta: 'book_call' })} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-900 hover:bg-emerald-300">
                Book a free call <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <Link href="/tools/whatsapp-link-qr" onClick={() => trackEvent('tool_cta_click', { tool: TOOL, cta: 'whatsapp_link_qr' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">
                WhatsApp Link and QR
              </Link>
              <Link href="/tools/google-review-link" onClick={() => trackEvent('tool_cta_click', { tool: TOOL, cta: 'google_review_link' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">
                Google Review Link and QR
              </Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function MessageList({ title, intro, msgs, num, note }: { title: string; intro: string; msgs: Msg[]; num: string; note?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="text-xl font-extrabold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-600">{intro} Change [Name] and anything in [square brackets] before you send.</p>
      <ul className="mt-4 flex flex-col gap-4">
        {msgs.map((m) => <MessageCard key={m.id} msg={m} num={num} />)}
      </ul>
      {note && <p className="mt-4 text-sm text-slate-600 rounded-xl bg-slate-50 border border-slate-200 p-3">{note}</p>}
    </section>
  );
}

function MessageCard({ msg, num }: { msg: Msg; num: string }) {
  const [text, setText] = useState(msg.text);
  const id = `fu-msg-${msg.id}`;
  return (
    <li className="rounded-xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-slate-900">{msg.title}</h3>
        <span className="text-xs text-slate-500">{charCount(text)} characters</span>
      </div>
      <p className="text-xs text-slate-500">{msg.when}</p>
      <label htmlFor={id} className="sr-only">{msg.title}</label>
      <textarea id={id} rows={4} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} className={`${input} mt-2 text-sm`} />
      <div className="mt-2 flex flex-wrap gap-2">
        <CopyButton text={text} label="Copy" event={{ tool: TOOL, message: msg.id }} />
        {num ? (
          <a href={buildLink(num, text)} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('wa_followup_open', { tool: TOOL, message: msg.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50">
            <Send className="w-3.5 h-3.5" aria-hidden="true" /> Open in WhatsApp <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        ) : (
          <span className="text-xs text-slate-500 self-center">Add the lead’s number above for an “Open in WhatsApp” button.</span>
        )}
      </div>
    </li>
  );
}

function QuickRepliesBox({ qrs }: { qrs: QuickReply[] }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Zap className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Quick replies for the WhatsApp Business app</h2>
      <p className="mt-1 text-sm text-slate-600">
        Save each one as a quick reply with its shortcut, then type the shortcut in any chat. Steps: WhatsApp Business app, then Business tools, then Quick replies, then Add.
        See WhatsApp’s <a href={OFFICIAL.aboutBusiness} target="_blank" rel="noopener noreferrer" className={a}>About WhatsApp Business</a> page, and the Fix Kit below for click-by-click steps.
      </p>
      <ul className="mt-4 grid grid-cols-1 gap-3">
        {qrs.map((q) => (
          <li key={q.shortcut} className="rounded-xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-slate-900"><code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm">{q.shortcut}</code> {q.title}</h3>
              <CopyButton text={q.text} label="Copy" event={{ tool: TOOL, quick_reply: q.shortcut }} />
            </div>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-800">{q.text}</p>
            <p className="mt-1 text-xs text-slate-500">{charCount(q.text)} characters</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PolicyBox({ heading }: { heading: string }) {
  const rules = [
    ['Only people who contacted you or agreed', 'Message people who sent an enquiry, wrote to you, called or visited, or gave their number and agreed to hear from you on WhatsApp.'],
    ['No bulk cold messages', 'Never message a bought, copied or scraped list. It can get your WhatsApp access limited or removed.'],
    ['Stop after a “no” or “stop”', 'If someone says no, stop or not interested, or blocks you, stop. Day 7 is the last message, not the first of a new round.'],
    ['The 24-hour window (WhatsApp Business Platform)', 'If you or a tool send through the API, free-form replies work only within 24 hours after the customer’s last message. After that you need an approved template.'],
    ['WhatsApp Business app tools', 'The app has a greeting message, an away message and quick replies. They are free and made for this.'],
    ['No sensitive details', 'Never ask for OTPs, passwords, card numbers, UPI PINs or Aadhaar numbers on WhatsApp.'],
  ];
  return (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><ShieldCheck className="w-5 h-5 text-emerald-700" aria-hidden="true" /> {heading}</h2>
      <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {rules.map(([t, d]) => (
          <li key={t} className="rounded-xl bg-white border border-emerald-100 p-3 text-sm">
            <strong className="block text-slate-900">{t}</strong>
            <span className="text-slate-700">{d}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-slate-700">
        Sources: <a href={OFFICIAL.policy} target="_blank" rel="noopener noreferrer" className={a}>WhatsApp Business Messaging Policy</a>,{' '}
        <a href={OFFICIAL.serviceWindow} target="_blank" rel="noopener noreferrer" className={a}>Meta for Developers: Service messages (24-hour window)</a>,{' '}
        <a href={OFFICIAL.greeting} target="_blank" rel="noopener noreferrer" className={a}>greeting messages</a>,{' '}
        <a href={OFFICIAL.away} target="_blank" rel="noopener noreferrer" className={a}>away messages</a> and{' '}
        <a href={OFFICIAL.aboutBusiness} target="_blank" rel="noopener noreferrer" className={a}>About WhatsApp Business</a>.
      </p>
    </section>
  );
}

function ReportForm({ built }: { built: Built }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [honey, setHoney] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);
  const opened = useRef(0);
  React.useEffect(() => {
    opened.current = Date.now();
  }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    setMsg('');
    try {
      const res = await fetch('/api/tools/whatsapp-followup-writer/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...built.profile,
          name,
          email,
          phone: phone.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''),
          captcha,
          company_website: honey,
          _elapsed: Date.now() - opened.current,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not send the report.');
      setState('sent');
      trackEvent('generate_lead', { form_name: 'tool_report', tool: TOOL });
    } catch (err) {
      setState('error');
      setMsg((err as Error).message);
    } finally {
      setCaptchaReset((n) => n + 1);
    }
  }

  if (state === 'sent') {
    return (
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6" role="status">
        <p className="font-bold text-emerald-800">Sent. Check your inbox (and the spam folder) for your follow-up messages.</p>
      </section>
    );
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Mail className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Email me the full report</h2>
      <p className="mt-1 text-sm text-slate-600">All messages, the quick replies pack and the full Fix Kit (steps and AI prompts) in one email, with a text file you can keep. Optional.</p>
      <form onSubmit={send} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input aria-label="Your name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className={input} />
        <input aria-label="Email" required type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={input} />
        <input aria-label="Mobile (optional)" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile (optional, 10 digits)" maxLength={16} autoComplete="tel" className={input} />
        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} aria-hidden="true" className="absolute -left-[9999px] w-px h-px opacity-0" />
        <div className="sm:col-span-3"><Turnstile onToken={setCaptcha} resetKey={captchaReset} /></div>
        <button type="submit" disabled={state === 'sending'} className="sm:col-span-3 rounded-xl bg-royal-blue px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
          {state === 'sending' ? 'Sending…' : 'Email me the full report'}
        </button>
        {state === 'error' && <p role="alert" className="sm:col-span-3 text-sm text-red-700">{msg}</p>}
        <p className="sm:col-span-3 text-xs text-slate-500">
          We&rsquo;ll email the report and our team may follow up once. No spam. See our <Link href="/privacy-policy" className="underline">privacy policy</Link>.
        </p>
      </form>
    </section>
  );
}
