'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import {
  Building2, Phone, Loader2, Globe, QrCode, Download, Printer, Mail, ArrowRight, ExternalLink, ShieldCheck, Code2, Bookmark, Trash2, CheckCircle2,
} from 'lucide-react';
import { trackEvent } from '../../../lib/analytics';
import { FixKit, CopyButton } from '../../../components/tools/FixKit';
import { Turnstile } from '../../../components/tools/Turnstile';
import { BUSINESS_TYPES, type BusinessProfile } from '../../../lib/tools/businessProfile';
import {
  buildFixKit, buildLink, buildSnippets, download, findIssues, MESSAGE_SOFT_LIMIT, normaliseNumber, savedToCsv, USAGES, WA_TYPES,
  type Greeting, type NumberCheck, type SavedLink, type Usage, type WaProfile, type WaType,
} from '../../../lib/tools/wa-link';
import { buildPrefill, COUNTRIES, GOALS, LANGS, OFFICIAL, QR_SIZES, type Goal, type Lang } from '../../../lib/tools/wa-link-data';

const input = 'w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-royal-blue focus:ring-2 focus:ring-blue-100 outline-none';
const label = 'text-sm font-semibold text-slate-800';
const a = 'text-royal-blue font-semibold underline';
const TOOL = 'whatsapp-link-qr';
const STORE = 'veloxis-wa-links-v1';

const EMPTY: WaProfile = { businessName: '', businessType: '', city: '', about: '', website: '', waType: 'business', greeting: 'not-sure', usage: 'inbound' };
const QR_OPTS = { errorCorrectionLevel: 'M' as const, margin: 4, color: { dark: '#000000', light: '#ffffff' } };

function saveFile(name: string, href: string) {
  const el = document.createElement('a');
  el.href = href;
  el.download = name;
  document.body.appendChild(el);
  el.click();
  el.remove();
}

interface Built {
  num: NumberCheck;
  link: string;
  message: string;
  profile: WaProfile;
  country: string;
  rawNumber: string;
}

export default function WhatsAppLinkTool() {
  const [profile, setProfile] = useState<WaProfile>(EMPTY);
  const [read, setRead] = useState<BusinessProfile | null>(null);
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);

  const [country, setCountry] = useState('IN');
  const [number, setNumber] = useState('');
  const [goal, setGoal] = useState<Goal>('quote');
  const [lang, setLang] = useState<Lang>('en');
  const [message, setMessage] = useState('');
  const [edited, setEdited] = useState(false);
  const [built, setBuilt] = useState<Built | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof WaProfile>(k: K, v: WaProfile[K]) => setProfile((p) => ({ ...p, [k]: v }));

  // Keep the suggested message in step with goal, language and business until the visitor edits it by hand.
  const suggested = useMemo(() => buildPrefill(goal, lang, profile.businessType || 'other', profile.businessName), [goal, lang, profile.businessType, profile.businessName]);
  useEffect(() => {
    if (!edited) {
      const t = setTimeout(() => setMessage(suggested), 0);
      return () => clearTimeout(t);
    }
  }, [suggested, edited]);

  async function readWebsite() {
    if (!profile.website.trim()) {
      setReadError('Enter your website address first, or type your business name below.');
      return;
    }
    setReading(true);
    setReadError('');
    try {
      const res = await fetch('/api/tools/whatsapp-link-qr/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: profile.website, captcha }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not read that website.');
      const p: BusinessProfile = data.profile;
      setRead(p);
      if (!p.fromWebsite) setReadError('We could not read that website. Please type your details below.');
      setProfile((old) => ({
        ...old,
        businessName: old.businessName || (p.fromWebsite ? p.name : ''),
        businessType: old.businessType || p.type,
        about: old.about || p.about,
        city: old.city || p.city,
      }));
      // Offer a phone found on the site only if the box is still empty (the visitor confirms it before building).
      if (!number && p.phones?.[0]) {
        const digits = p.phones[0].replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
        if (/^[6-9]\d{9}$/.test(digits)) setNumber(digits);
      }
    } catch (e) {
      setReadError((e as Error).message);
    } finally {
      setReading(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  function build() {
    const num = normaliseNumber(country, number);
    const link = num.ok ? buildLink(num.number, message) : '';
    setBuilt({ num, link, message, profile: { ...profile }, country, rawNumber: number });
    trackEvent('wa_link_built', {
      tool: TOOL,
      country,
      number_ok: num.ok ? 'yes' : 'no',
      goal,
      lang,
      edited: edited ? 'yes' : 'no',
      wa_type: profile.waType,
      business_type: profile.businessType || 'unknown',
    });
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  const date = useMemo(() => new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }), []);
  const fixes = useMemo(() => (built ? buildFixKit(findIssues(built.num, built.message, built.profile), built.num, built.link, built.message, built.profile, date) : []), [built, date]);
  const ok = built?.num.ok ? built.num : null;

  // ---- saved links (this browser only)
  const [saved, setSaved] = useState<SavedLink[]>([]);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORE);
        if (raw) setSaved(JSON.parse(raw));
      } catch {
        /* private mode or broken data: start empty */
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);
  function persist(next: SavedLink[]) {
    setSaved(next);
    try {
      window.localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      /* storage full or blocked: the list still works until the page closes */
    }
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Step 1: the business */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Building2 className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 1: Your business</h2>
        <p className="mt-1 text-sm text-slate-600">Your business name goes on the QR card and into the message. Add your website and we fill it in for you; correct anything.</p>

        <div className="mt-4 flex flex-col gap-2">
          <label htmlFor="wal-site" className={label}>Your website (optional)</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input id="wal-site" type="text" inputMode="url" autoComplete="url" value={profile.website} onChange={(e) => set('website', e.target.value)} placeholder="yourbusiness.in" maxLength={300} className={`${input} flex-1`} />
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
          <input aria-label="Business name" value={profile.businessName} onChange={(e) => set('businessName', e.target.value)} placeholder="Business name" maxLength={100} className={input} />
          <select aria-label="Business type" value={profile.businessType} onChange={(e) => set('businessType', e.target.value)} className={input}>
            <option value="">Business type</option>
            {BUSINESS_TYPES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
          </select>
          <input aria-label="Your city" value={profile.city} onChange={(e) => set('city', e.target.value)} placeholder="Your city, e.g. Lucknow" maxLength={60} className={input} />
          <select aria-label="Which WhatsApp will customers reach?" value={profile.waType} onChange={(e) => set('waType', e.target.value as WaType)} className={input}>
            {WA_TYPES.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}
          </select>
          <select aria-label="Greeting and away message" value={profile.greeting} onChange={(e) => set('greeting', e.target.value as Greeting)} className={input}>
            <option value="not-sure">Greeting / away message: not sure</option>
            <option value="yes">I have set a greeting and away message</option>
            <option value="no">I have not set them</option>
          </select>
          <select aria-label="How will you use the link?" value={profile.usage} onChange={(e) => set('usage', e.target.value as Usage)} className={input}>
            {USAGES.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
          </select>
        </div>
      </section>

      {/* Step 2: number and message */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Phone className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 2: Your WhatsApp number and first message</h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="wal-country" className={label}>Country</label>
            <select id="wal-country" value={country} onChange={(e) => setCountry(e.target.value)} className={input}>
              {COUNTRIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label htmlFor="wal-number" className={label}>{country === 'OTHER' ? 'Full number with country code' : 'WhatsApp number'}</label>
            <input id="wal-number" type="tel" inputMode="tel" autoComplete="tel" value={number} onChange={(e) => setNumber(e.target.value)} placeholder={country === 'IN' ? '98765 43210' : 'Number'} maxLength={30} className={input} />
            <p className="text-xs text-slate-500">Spaces, + and a leading 0 are fine: we clean them. India: 10 digits starting with 6, 7, 8 or 9.</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="wal-goal" className={label}>What should the customer do?</label>
            <select id="wal-goal" value={goal} onChange={(e) => { setGoal(e.target.value as Goal); setEdited(false); }} className={input}>
              {GOALS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <span className={label}>Message language</span>
            <div role="tablist" aria-label="Language" className="flex flex-wrap gap-2 pt-1">
              {LANGS.map((l) => (
                <button key={l.value} type="button" role="tab" aria-selected={lang === l.value} onClick={() => { setLang(l.value); setEdited(false); }} className={`rounded-full border px-4 py-2 text-sm font-bold ${lang === l.value ? 'border-royal-blue bg-royal-blue text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-1">
          <label htmlFor="wal-msg" className={label}>Pre-filled message (the customer sees this and presses send; edit it as you like)</label>
          <textarea id="wal-msg" rows={3} maxLength={1000} value={message} onChange={(e) => { setMessage(e.target.value); setEdited(true); }} className={input} />
          <p className={`text-xs ${message.trim().length > MESSAGE_SOFT_LIMIT ? 'text-amber-700' : 'text-slate-500'}`}>
            {message.trim().length} characters. Short is better: one or two sentences. Never put personal details in it. Leave it empty for a link that just opens the chat.
          </p>
        </div>

        <button type="button" onClick={build} className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-royal-blue px-6 py-3 font-bold text-white hover:bg-blue-700">
          <QrCode className="w-5 h-5" aria-hidden="true" /> Build my link and QR
        </button>
      </section>

      {built && (
        <div ref={resultRef} className="flex flex-col gap-8 scroll-mt-24">
          {!built.num.ok && (
            <section role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5">
              <p className="font-bold text-red-800">We could not use that number.</p>
              <p className="mt-1 text-sm text-red-700">{built.num.error}</p>
            </section>
          )}

          {ok && (
            <>
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><CheckCircle2 className="w-5 h-5 text-emerald-600" aria-hidden="true" /> Your WhatsApp link</h2>
                <p className="mt-1 text-sm text-slate-600">Number: <strong className="text-slate-900">{ok.display}</strong>. This is WhatsApp’s official click-to-chat format: <code className="text-xs">https://wa.me/&lt;number with country code&gt;?text=&lt;your message&gt;</code>.</p>
                <p className="mt-3 break-all rounded-xl bg-slate-50 border border-slate-200 p-3 font-mono text-sm text-slate-900">{built.link}</p>
                {ok.notes.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm text-amber-700">{ok.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
                <div className="mt-3 flex flex-wrap gap-3">
                  <CopyButton text={built.link} label="Copy link" className="!px-4 !py-2.5 !text-sm" />
                  <a href={built.link} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('wa_link_tested', { tool: TOOL })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50">
                    Test it <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Test it from a phone that is not your business phone: a chat with your business should open with the message in the box.
                  Source: WhatsApp’s <a href={OFFICIAL.clickToChat} target="_blank" rel="noopener noreferrer" className={a}>How to use click to chat</a>.
                </p>
                <p className="mt-3 text-sm text-slate-600 rounded-xl bg-slate-50 border border-slate-200 p-3">
                  Putting this link on a website button or in an ad? Add tracking so GA4 shows which one brought the chat: use our free{' '}
                  <Link href="/tools/utm-builder" className={a}>UTM Builder</Link>{' '}
                  for the page that holds the button. (The wa.me link itself opens WhatsApp, so the tracking goes on your page links, not on the wa.me link.)
                </p>
                <SaveLink built={built} num={ok} saved={saved} persist={persist} />
              </section>

              <QrAndCard link={built.link} name={built.profile.businessName} display={ok.display} />
              <Snippets link={built.link} name={built.profile.businessName} />
            </>
          )}

          <SavedList saved={saved} persist={persist} />
          <PolicyBox />

          {fixes.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-slate-900">Fix Kit: {fixes.length} thing{fixes.length > 1 ? 's' : ''} to fix</h2>
              <p className="mt-1 text-sm text-slate-600">Each one: what is wrong and why (with WhatsApp’s own page), click-by-click steps, and an AI prompt filled with your business.</p>
              <div className="mt-4"><FixKit items={fixes} tool={TOOL} /></div>
            </section>
          )}

          {ok && <ReportForm built={built} />}

          <section className="rounded-2xl bg-slate-900 p-6 text-white">
            <h2 className="text-xl font-extrabold">Want a WhatsApp assistant that replies, follows up and books calls for you?</h2>
            <p className="mt-2 text-slate-300 text-sm">Our team can set up a WhatsApp assistant for your business so no enquiry waits. Talk to us on a free call first. No obligation.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href="https://cal.com/veloxisglobal/free-marketing-audit-call" target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('tool_cta_click', { tool: TOOL, cta: 'book_call' })} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-900 hover:bg-emerald-300">
                Book a free call <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <Link href="/tools/google-review-link" onClick={() => trackEvent('tool_cta_click', { tool: TOOL, cta: 'google_review_link' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">
                Google Review Link and QR
              </Link>
              <Link href="/tools/utm-builder" onClick={() => trackEvent('tool_cta_click', { tool: TOOL, cta: 'utm_builder' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">
                UTM Builder
              </Link>
              <Link href="/tools/gbp-checklist" onClick={() => trackEvent('tool_cta_click', { tool: TOOL, cta: 'gbp_checklist' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">
                Google Business Profile Checklist
              </Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function SaveLink({ built, num, saved, persist }: { built: Built; num: { number: string }; saved: SavedLink[]; persist: (n: SavedLink[]) => void }) {
  const [name, setName] = useState('');
  const [done, setDone] = useState(false);
  function save() {
    const item: SavedLink = {
      id: `${Date.now()}`,
      label: (name.trim() || built.profile.businessName || 'My link').slice(0, 60),
      number: num.number,
      message: built.message,
      link: built.link,
      savedAt: new Date().toISOString().slice(0, 10),
    };
    persist([item, ...saved].slice(0, 50));
    setDone(true);
    trackEvent('wa_link_saved', { tool: TOOL });
    setTimeout(() => setDone(false), 2000);
  }
  return (
    <div className="mt-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
      <div className="flex-1 flex flex-col gap-1">
        <label htmlFor="wal-label" className={label}>Save this link in this browser (one per product, branch or campaign)</label>
        <input id="wal-label" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Hauz Khas branch, or Summer sale" maxLength={60} className={input} />
      </div>
      <button type="button" onClick={save} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-3 font-bold text-slate-800 hover:bg-slate-50">
        <Bookmark className="w-4 h-4" aria-hidden="true" /> {done ? 'Saved' : 'Save link'}
      </button>
    </div>
  );
}

function SavedList({ saved, persist }: { saved: SavedLink[]; persist: (n: SavedLink[]) => void }) {
  if (!saved.length) return null;
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Bookmark className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Your saved links ({saved.length})</h2>
        <button type="button" onClick={() => { download('my-whatsapp-links.csv', savedToCsv(saved)); trackEvent('wa_links_csv', { tool: TOOL, rows: saved.length }); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <Download className="w-3.5 h-3.5" aria-hidden="true" /> Links CSV
        </button>
      </div>
      <p className="mt-1 text-xs text-slate-500">Saved only in this browser on this device. Clearing your browser data removes them: download the CSV to keep a copy.</p>
      <ul className="mt-3 flex flex-col gap-2">
        {saved.map((s) => (
          <li key={s.id} className="rounded-xl border border-slate-200 p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-slate-900">{s.label}</strong>
              <div className="flex gap-2">
                <CopyButton text={s.link} label="Copy" />
                <button type="button" aria-label={`Delete ${s.label}`} onClick={() => persist(saved.filter((x) => x.id !== s.id))} className="inline-flex items-center rounded-lg border border-slate-300 px-2 py-1.5 text-slate-600 hover:bg-slate-50">
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <p className="mt-1 break-all font-mono text-xs text-slate-600">{s.link}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

type CardSize = 'a5' | 'a6';

function QrAndCard({ link, name, display }: { link: string; name: string; display: string }) {
  const [preview, setPreview] = useState('');
  const [big, setBig] = useState('');
  const [hindi, setHindi] = useState(false);
  const [size, setSize] = useState<CardSize>('a5');
  const slug = (name || 'business').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'business';

  useEffect(() => {
    let live = true;
    Promise.all([QRCode.toDataURL(link, { ...QR_OPTS, width: 480 }), QRCode.toDataURL(link, { ...QR_OPTS, width: 1200 })]).then(([p, b]) => {
      if (live) {
        setPreview(p);
        setBig(b);
      }
    });
    return () => {
      live = false;
    };
  }, [link]);

  async function png(px: number, id: string) {
    const data = await QRCode.toDataURL(link, { ...QR_OPTS, width: px });
    saveFile(`whatsapp-qr-${slug}-${id}-${px}px.png`, data);
    trackEvent('wa_qr_download', { tool: TOOL, format: 'png', size: id });
  }
  async function svg() {
    const text = await QRCode.toString(link, { ...QR_OPTS, type: 'svg' });
    const href = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }));
    saveFile(`whatsapp-qr-${slug}.svg`, href);
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    trackEvent('wa_qr_download', { tool: TOOL, format: 'svg', size: 'any' });
  }
  function print() {
    trackEvent('wa_card_print', { tool: TOOL, size, hindi: hindi ? 'yes' : 'no' });
    window.print();
  }

  const w = size === 'a5' ? 148 : 105;
  const h = size === 'a5' ? 210 : 148;
  const qr = size === 'a5' ? 90 : 62;

  return (
    <>
      <style>{`@media print {
        @page { size: ${size.toUpperCase()} portrait; margin: 0; }
        html, body { height: ${h}mm !important; overflow: hidden !important; }
        body * { visibility: hidden !important; }
        #wal-card, #wal-card * { visibility: visible !important; }
        #wal-card { position: fixed !important; left: 0; top: 0; width: ${w}mm !important; height: ${h}mm !important; max-width: none !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; padding: ${size === 'a5' ? 14 : 8}mm !important; }
        #wal-card img { width: ${qr}mm !important; height: ${qr}mm !important; }
      }`}</style>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><QrCode className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Your QR code</h2>
        <div className="mt-4 flex flex-col sm:flex-row gap-6 items-start">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview ? <img src={preview} alt={`QR code that opens a WhatsApp chat with ${name || 'your business'}`} width={200} height={200} className="w-48 h-48 rounded-xl border border-slate-200" /> : <div className="w-48 h-48 rounded-xl bg-slate-100 animate-pulse" />}
          <div className="flex-1 flex flex-col gap-2">
            {QR_SIZES.map((s) => (
              <button key={s.id} type="button" onClick={() => png(s.px, s.id)} className="inline-flex items-center justify-between gap-3 rounded-xl border border-slate-300 px-4 py-2.5 text-left text-sm hover:bg-slate-50">
                <span><strong className="text-slate-900">{s.label}</strong> <span className="text-slate-500">· {s.note}</span></span>
                <span className="inline-flex items-center gap-1 font-bold text-royal-blue"><Download className="w-4 h-4" aria-hidden="true" /> PNG {s.px}px</span>
              </button>
            ))}
            <button type="button" onClick={svg} className="inline-flex items-center justify-between gap-3 rounded-xl border border-slate-300 px-4 py-2.5 text-left text-sm hover:bg-slate-50">
              <span><strong className="text-slate-900">Any size (for your printer or designer)</strong> <span className="text-slate-500">· stays sharp when enlarged</span></span>
              <span className="inline-flex items-center gap-1 font-bold text-royal-blue"><Download className="w-4 h-4" aria-hidden="true" /> SVG</span>
            </button>
            <p className="text-xs text-slate-500">Black on white with a clear border scans best. Print one test copy and scan it with two different phones before printing many. The QR code holds your whole link, so a long message makes a denser code: keep the message short.</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Printer className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Printable card: “Chat with us on WhatsApp”</h2>
        <p className="mt-1 text-sm text-slate-600">For your counter, door, bill folder or visiting-card holder. Plain text only: we do not use the WhatsApp logo, because WhatsApp’s <a href={OFFICIAL.brand} target="_blank" rel="noopener noreferrer" className={a}>brand guidelines</a> allow only the official logo files, unchanged. If you want the logo, download it from WhatsApp’s brand page and add it yourself.</p>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-700">
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={hindi} onChange={(e) => setHindi(e.target.checked)} /> Add a Hindi line</label>
          <span role="group" aria-label="Card size" className="inline-flex gap-2">
            {(['a5', 'a6'] as CardSize[]).map((s) => (
              <button key={s} type="button" aria-pressed={size === s} onClick={() => setSize(s)} className={`rounded-full border px-4 py-1.5 font-bold ${size === s ? 'border-royal-blue bg-royal-blue text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                {s.toUpperCase()}
              </button>
            ))}
          </span>
        </div>
        <div className="mt-4 flex justify-center bg-slate-100 rounded-2xl p-4">
          <div id="wal-card" className={`w-full ${size === 'a5' ? 'max-w-[340px] aspect-[148/210]' : 'max-w-[260px] aspect-[105/148]'} bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col items-center justify-between text-center`}>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">{name || 'Your business name'}</p>
              <p className="mt-3 text-2xl font-extrabold leading-tight text-slate-900">Chat with us on WhatsApp</p>
              <p className="mt-1 text-base font-bold text-slate-800">Scan to message us</p>
              {hindi && <p className="mt-1 text-sm font-semibold text-slate-700">स्कैन करें और WhatsApp पर हमसे बात करें</p>}
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {big ? <img src={big} alt="QR code to chat on WhatsApp" width={180} height={180} className={size === 'a5' ? 'w-44 h-44' : 'w-32 h-32'} /> : <div className="w-40 h-40 bg-slate-100" />}
            <div>
              <p className="text-xs text-slate-600">Point your phone camera at the code.</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">{display}</p>
              {hindi && <p className="mt-1 text-xs text-slate-600">अपने फ़ोन का कैमरा कोड पर रखें।</p>}
            </div>
          </div>
        </div>
        <button type="button" onClick={print} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-700">
          <Printer className="w-5 h-5" aria-hidden="true" /> Print the card
        </button>
        <p className="mt-2 text-xs text-slate-500">In the print window choose paper size {size.toUpperCase()} (or A4 and cut), scale 100%, and turn off headers and footers.</p>
      </section>
    </>
  );
}

function Snippets({ link, name }: { link: string; name: string }) {
  const s = useMemo(() => buildSnippets(link, name), [link, name]);
  const blocks = [
    { key: 'html', title: 'HTML button for your website', text: s.html, note: 'Paste it where the button should appear (Shopify, WordPress, Wix and others have a “custom HTML” block).' },
    { key: 'instagram', title: 'Instagram bio line', text: s.instagram, note: 'Paste it in Edit profile, in your bio or link field.' },
    { key: 'gbp', title: 'Google Business Profile tip', text: s.gbp },
    { key: 'email', title: 'Email signature line', text: s.email },
  ];
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Code2 className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Ready to paste</h2>
      <div className="mt-4 grid grid-cols-1 gap-4">
        {blocks.map((b) => (
          <div key={b.key} className="rounded-xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-slate-900">{b.title}</h3>
              <CopyButton text={b.text} label="Copy" event={{ tool: TOOL, snippet: b.key }} />
            </div>
            <pre className="mt-2 whitespace-pre-wrap break-all rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-800">{b.text}</pre>
            {b.note && <p className="mt-2 text-xs text-slate-500">{b.note}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

function PolicyBox() {
  const rules = [
    ['People start the chat', 'Use the link and QR where customers choose to tap or scan: website, bio, ads, shop, bill.'],
    ['No bulk cold messages', 'WhatsApp’s policy only allows messages to people who contacted you or agreed to hear from you.'],
    ['Respect “stop”', 'If someone asks you to stop, or blocks you, stop messaging them.'],
    ['Keep details out of the link', 'No OTPs, passwords, card or Aadhaar numbers in a message or on WhatsApp, ever.'],
    ['Plain brand use', 'Write “WhatsApp” as plain text. Use only the official logo files, unchanged, or no logo at all.'],
  ];
  return (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><ShieldCheck className="w-5 h-5 text-emerald-700" aria-hidden="true" /> Using WhatsApp the right way</h2>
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
        <a href={OFFICIAL.clickToChat} target="_blank" rel="noopener noreferrer" className={a}>How to use click to chat</a> and the{' '}
        <a href={OFFICIAL.brand} target="_blank" rel="noopener noreferrer" className={a}>WhatsApp brand guidelines</a>. Breaking the policy can limit or remove your access to WhatsApp.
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
  useEffect(() => {
    opened.current = Date.now();
  }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    setMsg('');
    try {
      const res = await fetch('/api/tools/whatsapp-link-qr/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          country: built.country,
          number: built.rawNumber,
          message: built.message,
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
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not send the kit.');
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
        <p className="font-bold text-emerald-800">Sent. Check your inbox (and the spam folder) for your WhatsApp kit.</p>
      </section>
    );
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Mail className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Email me my WhatsApp kit</h2>
      <p className="mt-1 text-sm text-slate-600">Your link, the QR code (PNG and SVG files), the website button, bio line and the fixes in one email, to keep or forward to your printer. Optional.</p>
      <form onSubmit={send} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input aria-label="Your name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className={input} />
        <input aria-label="Email" required type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={input} />
        <input aria-label="Mobile (optional)" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile (optional, 10 digits)" maxLength={16} autoComplete="tel" className={input} />
        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} aria-hidden="true" className="absolute -left-[9999px] w-px h-px opacity-0" />
        <div className="sm:col-span-3"><Turnstile onToken={setCaptcha} resetKey={captchaReset} /></div>
        <button type="submit" disabled={state === 'sending'} className="sm:col-span-3 rounded-xl bg-royal-blue px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
          {state === 'sending' ? 'Sending…' : 'Email me my WhatsApp kit'}
        </button>
        {state === 'error' && <p role="alert" className="sm:col-span-3 text-sm text-red-700">{msg}</p>}
        <p className="sm:col-span-3 text-xs text-slate-500">
          We&rsquo;ll email the kit and our team may follow up once. No spam. See our <Link href="/privacy-policy" className="underline">privacy policy</Link>.
        </p>
      </form>
    </section>
  );
}
