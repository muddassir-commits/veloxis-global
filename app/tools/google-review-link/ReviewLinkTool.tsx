'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import {
  Building2, Link2, Loader2, Globe, QrCode, Download, Printer, MessageCircle, Mail, ArrowRight, ExternalLink, ShieldCheck, AlertTriangle, CheckCircle2,
} from 'lucide-react';
import { trackEvent } from '../../../lib/analytics';
import { FixKit, CopyButton } from '../../../components/tools/FixKit';
import { Turnstile } from '../../../components/tools/Turnstile';
import { BUSINESS_TYPES, type BusinessProfile } from '../../../lib/tools/businessProfile';
import {
  ASK_PLANS, buildFixKit, buildMessages, findIssues, KIND_LABEL, LANGS, linkFromPlaceId, OFFICIAL, OPENS_REVIEW_BOX, parseReviewLink, QR_SIZES, waShareUrl,
  type AskPlan, type Lang, type LinkState, type ReviewProfile, type Verified,
} from '../../../lib/tools/review-link';

const input = 'w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-royal-blue focus:ring-2 focus:ring-blue-100 outline-none';
const label = 'text-sm font-semibold text-slate-800';
const a = 'text-royal-blue font-semibold underline';
const TOOL = 'google-review-link';

type Mode = 'link' | 'placeid' | 'none';
const EMPTY: ReviewProfile = { businessName: '', businessType: '', city: '', about: '', website: '', verified: 'yes', askPlan: 'everyone' };
const QR_OPTS = { errorCorrectionLevel: 'M' as const, margin: 4, color: { dark: '#000000', light: '#ffffff' } };

function saveFile(name: string, href: string) {
  const el = document.createElement('a');
  el.href = href;
  el.download = name;
  document.body.appendChild(el);
  el.click();
  el.remove();
}

export default function ReviewLinkTool() {
  const [profile, setProfile] = useState<ReviewProfile>(EMPTY);
  const [read, setRead] = useState<BusinessProfile | null>(null);
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);

  const [mode, setMode] = useState<Mode>('link');
  const [linkInput, setLinkInput] = useState('');
  const [placeInput, setPlaceInput] = useState('');
  const [result, setResult] = useState<{ link: LinkState; profile: ReviewProfile } | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof ReviewProfile>(k: K, v: ReviewProfile[K]) => setProfile((p) => ({ ...p, [k]: v }));

  async function readWebsite() {
    if (!profile.website.trim()) {
      setReadError('Enter your website address first, or type your business name below.');
      return;
    }
    setReading(true);
    setReadError('');
    try {
      const res = await fetch('/api/tools/google-review-link/profile', {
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
    } catch (e) {
      setReadError((e as Error).message);
    } finally {
      setReading(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  function build() {
    let link: LinkState;
    if (mode === 'none') link = { mode: 'none' };
    else {
      const raw = mode === 'link' ? linkInput : placeInput;
      const p = mode === 'link' ? parseReviewLink(raw) : linkFromPlaceId(raw);
      link = p.ok ? { mode: 'ok', parsed: p } : { mode: 'invalid', input: raw.slice(0, 200), error: p.error };
    }
    setResult({ link, profile: { ...profile } });
    trackEvent('review_kit_built', {
      tool: TOOL,
      link_mode: mode,
      link_state: link.mode,
      link_kind: link.mode === 'ok' ? link.parsed.kind : 'none',
      verified: profile.verified,
      ask_plan: profile.askPlan,
      business_type: profile.businessType || 'unknown',
    });
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  const date = useMemo(() => new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }), []);
  const fixes = useMemo(() => (result ? buildFixKit(findIssues(result.link, result.profile), result.link, result.profile, date) : []), [result, date]);
  const okLink = result?.link.mode === 'ok' ? result.link.parsed : null;

  return (
    <div className="flex flex-col gap-8">
      {/* Step 1: the business */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Building2 className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 1: Your business</h2>
        <p className="mt-1 text-sm text-slate-600">Your business name goes on the QR card and into every message. Add your website and we fill it in for you; correct anything.</p>

        <div className="mt-4 flex flex-col gap-2">
          <label htmlFor="grl-site" className={label}>Your website (optional)</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input id="grl-site" type="text" inputMode="url" autoComplete="url" value={profile.website} onChange={(e) => set('website', e.target.value)} placeholder="yourbusiness.in" maxLength={300} className={`${input} flex-1`} />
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
          <input aria-label="Business name (as on your Google profile)" value={profile.businessName} onChange={(e) => set('businessName', e.target.value)} placeholder="Business name, as on your Google profile" maxLength={100} className={input} />
          <select aria-label="Business type" value={profile.businessType} onChange={(e) => set('businessType', e.target.value)} className={input}>
            <option value="">Business type</option>
            {BUSINESS_TYPES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
          </select>
          <input aria-label="Your city" value={profile.city} onChange={(e) => set('city', e.target.value)} placeholder="Your city, e.g. Lucknow" maxLength={60} className={input} />
          <select aria-label="Is your Google Business Profile verified?" value={profile.verified} onChange={(e) => set('verified', e.target.value as Verified)} className={input}>
            <option value="yes">My Google profile is verified</option>
            <option value="no">My Google profile is not verified</option>
            <option value="not-sure">Not sure if it is verified</option>
          </select>
        </div>
      </section>

      {/* Step 2: the link */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Link2 className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 2: Your Google review link</h2>
        <p className="mt-1 text-sm text-slate-600">Google gives every Business Profile its own review link. Paste it here; we check that it is an official Google link and turn it into a QR code, a printable card and messages.</p>

        <div role="tablist" aria-label="How you will give the link" className="mt-4 flex flex-wrap gap-2">
          {([['link', 'I have the link'], ['placeid', 'I have a Place ID'], ['none', 'I don’t have it yet']] as [Mode, string][]).map(([m, l]) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`rounded-full border px-4 py-2 text-sm font-bold ${mode === m ? 'border-royal-blue bg-royal-blue text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
              {l}
            </button>
          ))}
        </div>

        {mode === 'link' && (
          <div className="mt-4 flex flex-col gap-2">
            <label htmlFor="grl-link" className={label}>Paste your review link</label>
            <input id="grl-link" type="text" inputMode="url" value={linkInput} onChange={(e) => setLinkInput(e.target.value)} placeholder="https://g.page/r/XXXXXXXXXXXX/review" maxLength={600} className={`${input} font-mono text-sm`} />
            <p className="text-xs text-slate-500">Accepted: links from “Get more reviews” (g.page/r/…), search.google.com/local/writereview?placeid=…, or a Google Maps link. Nothing is opened or fetched from it: the check happens in your browser.</p>
          </div>
        )}
        {mode === 'placeid' && (
          <div className="mt-4 flex flex-col gap-2">
            <label htmlFor="grl-pid" className={label}>Paste your Place ID</label>
            <input id="grl-pid" type="text" value={placeInput} onChange={(e) => setPlaceInput(e.target.value)} placeholder="ChIJ…" maxLength={300} className={`${input} font-mono text-sm`} />
            <ol className="text-sm text-slate-600 list-decimal pl-5 flex flex-col gap-1">
              <li>Open Google’s official <a href={OFFICIAL.placeIdFinder} target="_blank" rel="noopener noreferrer" className={a}>Place IDs page</a> and scroll to the Place ID Finder map.</li>
              <li>Type your business name exactly as it shows on Google and pick your business (check the address).</li>
              <li>Copy the Place ID shown (it usually starts with “ChIJ”) and paste it here.</li>
            </ol>
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">
              We build the link as search.google.com/local/writereview?placeid=… This format is widely used but is not in Google’s current help pages (it was in an older one), so test it on your phone. The link from “Get more reviews” is the safest one to print.
            </p>
          </div>
        )}
        <GetLinkSteps open={mode === 'none'} />

        <fieldset className="mt-5">
          <legend className={label}>Who will you ask for a review?</legend>
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ASK_PLANS.map((p) => (
              <label key={p.value} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm cursor-pointer ${profile.askPlan === p.value ? 'border-royal-blue bg-blue-50/60' : 'border-slate-200'}`}>
                <input type="radio" name="grl-plan" value={p.value} checked={profile.askPlan === p.value} onChange={() => set('askPlan', p.value as AskPlan)} />
                {p.label}
              </label>
            ))}
          </div>
        </fieldset>

        <button type="button" onClick={build} className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-royal-blue px-6 py-3 font-bold text-white hover:bg-blue-700">
          <QrCode className="w-5 h-5" aria-hidden="true" /> Build my review kit
        </button>
      </section>

      {result && (
        <div ref={resultRef} className="flex flex-col gap-8 scroll-mt-24">
          {result.link.mode === 'invalid' && (
            <section role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5">
              <p className="font-bold text-red-800">We could not use that link.</p>
              <p className="mt-1 text-sm text-red-700">{result.link.error}</p>
            </section>
          )}
          {result.link.mode !== 'ok' && <GetLinkSteps open />}

          {okLink && (
            <>
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
                  {OPENS_REVIEW_BOX[okLink.kind] ? <CheckCircle2 className="w-5 h-5 text-emerald-600" aria-hidden="true" /> : <AlertTriangle className="w-5 h-5 text-amber-500" aria-hidden="true" />}
                  Your review link
                </h2>
                <p className="mt-1 text-sm text-slate-600">{KIND_LABEL[okLink.kind]}</p>
                <p className="mt-3 break-all rounded-xl bg-slate-50 border border-slate-200 p-3 font-mono text-sm text-slate-900">{okLink.url}</p>
                {okLink.notes.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm text-amber-700">{okLink.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
                <div className="mt-3 flex flex-wrap gap-3">
                  <CopyButton text={okLink.url} label="Copy link" className="!px-4 !py-2.5 !text-sm" />
                  <a href={okLink.url} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('review_link_tested', { tool: TOOL })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50">
                    Test it <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
                <p className="mt-2 text-xs text-slate-500">Test it on a phone signed in to a different Google account than the business one: the “write a review” box for your business should open.</p>
              </section>

              <QrAndCard url={okLink.url} name={result.profile.businessName} />
              <Messages url={okLink.url} name={result.profile.businessName} />
            </>
          )}

          <PolicyBox />

          {fixes.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-slate-900">Fix Kit: {fixes.length} thing{fixes.length > 1 ? 's' : ''} to fix</h2>
              <p className="mt-1 text-sm text-slate-600">Each one: what is wrong and why (with Google’s own page), click-by-click steps, and an AI prompt filled with your business.</p>
              <div className="mt-4"><FixKit items={fixes} tool={TOOL} /></div>
            </section>
          )}

          {okLink && <ReportForm link={okLink.url} profile={result.profile} />}

          <section className="rounded-2xl bg-slate-900 p-6 text-white">
            <h2 className="text-xl font-extrabold">Want this done for you every month?</h2>
            <p className="mt-2 text-slate-300 text-sm">Our team can set up your review requests, reply to reviews and keep your Google profile up to date. Talk to us on a free call first. No obligation.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href="https://cal.com/veloxisglobal/free-marketing-audit-call" target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('tool_cta_click', { tool: TOOL, cta: 'book_call' })} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-900 hover:bg-emerald-300">
                Book a free call <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <Link href="/tools/review-reply-writer" onClick={() => trackEvent('tool_cta_click', { tool: TOOL, cta: 'review_reply_writer' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">
                Reply to reviews with the Review Reply Writer
              </Link>
              <Link href="/tools/gbp-checklist" onClick={() => trackEvent('tool_cta_click', { tool: TOOL, cta: 'gbp_checklist' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">
                Check your profile with the GBP Checklist
              </Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function GetLinkSteps({ open }: { open: boolean }) {
  return (
    <details open={open} className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
      <summary className="cursor-pointer font-bold text-slate-900">How to get your review link from Google (2 minutes)</summary>
      <div className="mt-3 flex flex-col gap-3">
        <div>
          <p className="font-semibold text-slate-900">On a computer (Google’s official way)</p>
          <ol className="mt-1 list-decimal pl-5 flex flex-col gap-1">
            <li>Sign in to the Google account that manages your Business Profile and go to <strong>business.google.com</strong>.</li>
            <li>Click <strong>Read reviews</strong>, then <strong>Get more reviews</strong>.</li>
            <li>Click <strong>Copy</strong> and paste the link in Step 2 above. (Google also shows a QR code there; this tool makes one in more sizes.)</li>
          </ol>
        </div>
        <div>
          <p className="font-semibold text-slate-900">In Google Search</p>
          <p className="mt-1">While signed in, search your business name on Google. Your profile’s management panel shows above the results: open <strong>Read reviews</strong> and then <strong>Get more reviews</strong> (on some screens: <strong>Ask for reviews</strong>), and copy the link.</p>
        </div>
        <div>
          <p className="font-semibold text-slate-900">On your phone</p>
          <p className="mt-1">Google’s separate Business Profile app was retired, so you manage the profile in Google Search or the Google Maps app. Open your profile while signed in and look for <strong>Ask for reviews</strong> or <strong>Get more reviews</strong>, then share or copy the link. Menu names on phones change often; if you cannot find it, use a computer.</p>
        </div>
        <p>
          Google’s help page: <a href={OFFICIAL.getReviews} target="_blank" rel="noopener noreferrer" className={a}>Create a Google link or QR code to request reviews</a>.
          No “Get more reviews” button? Your profile may not be verified yet: <a href={OFFICIAL.verify} target="_blank" rel="noopener noreferrer" className={a}>Verify your business on Google</a>.
        </p>
      </div>
    </details>
  );
}

function QrAndCard({ url, name }: { url: string; name: string }) {
  const [preview, setPreview] = useState('');
  const [big, setBig] = useState('');
  const [hindi, setHindi] = useState(false);
  const slug = (name || 'business').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'business';

  useEffect(() => {
    let live = true;
    Promise.all([QRCode.toDataURL(url, { ...QR_OPTS, width: 480 }), QRCode.toDataURL(url, { ...QR_OPTS, width: 1200 })]).then(([p, b]) => {
      if (live) {
        setPreview(p);
        setBig(b);
      }
    });
    return () => {
      live = false;
    };
  }, [url]);

  async function png(px: number, id: string) {
    const data = await QRCode.toDataURL(url, { ...QR_OPTS, width: px });
    saveFile(`google-review-qr-${slug}-${id}-${px}px.png`, data);
    trackEvent('review_qr_download', { tool: TOOL, format: 'png', size: id });
  }
  async function svg() {
    const text = await QRCode.toString(url, { ...QR_OPTS, type: 'svg' });
    const href = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }));
    saveFile(`google-review-qr-${slug}.svg`, href);
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    trackEvent('review_qr_download', { tool: TOOL, format: 'svg', size: 'any' });
  }
  function print() {
    trackEvent('review_card_print', { tool: TOOL, hindi: hindi ? 'yes' : 'no' });
    window.print();
  }

  return (
    <>
      <style>{`@media print {
        @page { size: A5 portrait; margin: 0; }
        html, body { height: 210mm !important; overflow: hidden !important; }
        body * { visibility: hidden !important; }
        #grl-card, #grl-card * { visibility: visible !important; }
        #grl-card { position: fixed !important; left: 0; top: 0; width: 148mm !important; height: 210mm !important; max-width: none !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; padding: 14mm !important; }
        #grl-card img { width: 90mm !important; height: 90mm !important; }
      }`}</style>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><QrCode className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Your QR code</h2>
        <div className="mt-4 flex flex-col sm:flex-row gap-6 items-start">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview ? <img src={preview} alt={`QR code that opens the Google review link of ${name || 'your business'}`} width={200} height={200} className="w-48 h-48 rounded-xl border border-slate-200" /> : <div className="w-48 h-48 rounded-xl bg-slate-100 animate-pulse" />}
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
            <p className="text-xs text-slate-500">Black on white with a clear border works best. Print one test copy and scan it with two different phones before printing many.</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Printer className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Printable A5 card: “Scan to review us”</h2>
        <p className="mt-1 text-sm text-slate-600">For your counter, reception or billing desk. Print on A5 (half an A4 sheet), or on A4 and cut. No stars or ratings on it: just an honest request.</p>
        <label className="mt-3 inline-flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={hindi} onChange={(e) => setHindi(e.target.checked)} /> Add a Hindi line
        </label>
        <div className="mt-4 flex justify-center bg-slate-100 rounded-2xl p-4">
          <div id="grl-card" className="w-full max-w-[340px] aspect-[148/210] bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col items-center justify-between text-center">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">{name || 'Your business name'}</p>
              <p className="mt-3 text-2xl font-extrabold leading-tight text-slate-900">How did we do?</p>
              <p className="mt-1 text-base font-bold text-slate-800">Scan to review us on Google</p>
              {hindi && <p className="mt-1 text-sm font-semibold text-slate-700">स्कैन करें और Google पर अपना रिव्यू दें</p>}
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {big ? <img src={big} alt="QR code for Google reviews" width={180} height={180} className="w-44 h-44" /> : <div className="w-44 h-44 bg-slate-100" />}
            <div>
              <p className="text-xs text-slate-600">Point your phone camera at the code.</p>
              <p className="mt-1 text-xs text-slate-600">Honest reviews, good or bad, help us improve and help others choose.</p>
              {hindi && <p className="mt-1 text-xs text-slate-600">आपका सच्चा रिव्यू हमें बेहतर बनाता है।</p>}
            </div>
          </div>
        </div>
        <button type="button" onClick={print} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-700">
          <Printer className="w-5 h-5" aria-hidden="true" /> Print the card
        </button>
        <p className="mt-2 text-xs text-slate-500">In the print window choose paper size A5 (or A4), scale 100%, and turn off headers and footers.</p>
      </section>
    </>
  );
}

function Messages({ url, name }: { url: string; name: string }) {
  const [lang, setLang] = useState<Lang>('en');
  const m = useMemo(() => buildMessages(name, url, lang), [name, url, lang]);
  const blocks: { key: string; title: string; text: string; note?: string }[] = [
    { key: 'whatsapp', title: 'WhatsApp', text: m.whatsapp, note: 'Send from the number your customers already chat with. Save it as a WhatsApp Business quick reply.' },
    { key: 'sms', title: 'SMS', text: m.sms, note: 'From your own phone it is a normal message. Bulk SMS providers in India will ask you to register the template on DLT first.' },
    { key: 'email', title: 'Email', text: `Subject: ${m.emailSubject}\n\n${m.emailBody}` },
    { key: 'counter', title: 'What to say at the counter', text: m.counter, note: 'Say it to every customer, the same way. Never stand over them while they write.' },
  ];
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><MessageCircle className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Ready review-request messages</h2>
      <p className="mt-1 text-sm text-slate-600">Replace {'{customer}'} with the first name. Every message asks for an honest review, offers nothing in return and gives a private way to raise a problem next to the link.</p>
      <div role="tablist" aria-label="Language" className="mt-3 flex flex-wrap gap-2">
        {LANGS.map((l) => (
          <button key={l.value} type="button" role="tab" aria-selected={lang === l.value} onClick={() => setLang(l.value)} className={`rounded-full border px-4 py-1.5 text-sm font-bold ${lang === l.value ? 'border-royal-blue bg-royal-blue text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
            {l.label}
          </button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4">
        {blocks.map((b) => (
          <div key={b.key} className="rounded-xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-slate-900">{b.title}</h3>
              <div className="flex flex-wrap gap-2">
                {b.key === 'whatsapp' && (
                  <a href={waShareUrl(m.whatsapp)} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('review_message_share', { tool: TOOL, channel: 'whatsapp', lang })} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" /> Share on WhatsApp
                  </a>
                )}
                <CopyButton text={b.text} label="Copy" />
              </div>
            </div>
            <pre className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 font-sans text-sm text-slate-800">{b.text}</pre>
            {b.note && <p className="mt-2 text-xs text-slate-500">{b.note}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

function PolicyBox() {
  const rules = [
    ['Ask every customer', 'Send the same request to everyone. Asking only happy customers (“review gating”) is not allowed.'],
    ['No rewards', 'No discount, gift, cashback, lucky draw or free service for a review, or for changing or removing one.'],
    ['Don’t steer the rating', 'Never ask for 5 stars or tell people what to write.'],
    ['No insiders', 'No reviews from you, your staff or your family, and no review targets for staff.'],
    ['No pressure on the spot', 'Do not require or pressure customers to write the review while they are at your premises.'],
  ];
  return (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><ShieldCheck className="w-5 h-5 text-emerald-700" aria-hidden="true" /> Google’s review rules, in plain words</h2>
      <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {rules.map(([t, d]) => (
          <li key={t} className="rounded-xl bg-white border border-emerald-100 p-3 text-sm">
            <strong className="block text-slate-900">{t}</strong>
            <span className="text-slate-700">{d}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-slate-700">
        Source: Google Maps’ <a href={OFFICIAL.policy} target="_blank" rel="noopener noreferrer" className={a}>fake engagement policy</a> and{' '}
        <a href={OFFICIAL.getReviews} target="_blank" rel="noopener noreferrer" className={a}>Create a Google link or QR code to request reviews</a>. Breaking them can get reviews removed and your profile restricted.
      </p>
    </section>
  );
}

function ReportForm({ link, profile }: { link: string; profile: ReviewProfile }) {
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
      const res = await fetch('/api/tools/google-review-link/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          link,
          ...profile,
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
        <p className="font-bold text-emerald-800">Sent. Check your inbox (and the spam folder) for your review kit.</p>
      </section>
    );
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Mail className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Email me my review kit</h2>
      <p className="mt-1 text-sm text-slate-600">Your link, the QR code (PNG and SVG files), the messages and the fixes in one email, to keep or forward to your printer. Optional.</p>
      <form onSubmit={send} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input aria-label="Your name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className={input} />
        <input aria-label="Email" required type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={input} />
        <input aria-label="Mobile (optional)" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile (optional, 10 digits)" maxLength={16} autoComplete="tel" className={input} />
        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} aria-hidden="true" className="absolute -left-[9999px] w-px h-px opacity-0" />
        <div className="sm:col-span-3"><Turnstile onToken={setCaptcha} resetKey={captchaReset} /></div>
        <button type="submit" disabled={state === 'sending'} className="sm:col-span-3 rounded-xl bg-royal-blue px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
          {state === 'sending' ? 'Sending…' : 'Email me my review kit'}
        </button>
        {state === 'error' && <p role="alert" className="sm:col-span-3 text-sm text-red-700">{msg}</p>}
        <p className="sm:col-span-3 text-xs text-slate-500">
          We&rsquo;ll email the kit and our team may follow up once. No spam. See our <Link href="/privacy-policy" className="underline">privacy policy</Link>.
        </p>
      </form>
    </section>
  );
}
