'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Building2, CalendarDays, Loader2, Globe, Lock, Sparkles, Download, Mail, ArrowRight, RefreshCw, ShieldAlert, Copy, Printer, Plus, Trash2, Camera, Info } from 'lucide-react';
import { trackEvent } from '../../../lib/analytics';
import { FixKit, CopyButton } from '../../../components/tools/FixKit';
import { Turnstile } from '../../../components/tools/Turnstile';
import { BUSINESS_TYPES, type BusinessProfile } from '../../../lib/tools/businessProfile';
import {
  allPostsText, buildFixKit, buildPlan, buildPostPrompt, calendarHtml, charCount, longDate, toCsv, CTAS, DEFAULT_CTA, LANGS, MAX_EVENTS, MAX_OFFERS, MAX_SERVICES, POST_LIMIT, POST_TARGET,
  type CtaKey, type EventInput, type Lang, type LastPosted, type OfferInput, type PhotosReady, type Plan, type Post, type PostInputs, type PostProfile,
} from '../../../lib/tools/gbp-post';

const CAL = 'https://cal.com/veloxisglobal/free-marketing-audit-call';
const input = 'w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-royal-blue focus:ring-2 focus:ring-blue-100 outline-none';
const small = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-royal-blue outline-none';
const label = 'text-sm font-semibold text-slate-800';
const TYPE_STYLE = {
  update: 'bg-blue-50 text-royal-blue border-blue-200',
  offer: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  event: 'bg-amber-50 text-amber-700 border-amber-200',
};

const EMPTY: PostProfile = { businessName: '', businessType: '', about: '', city: '', website: '' };
const EMPTY_OFFER: OfferInput = { title: '', start: '', end: '', code: '', terms: '' };
const EMPTY_EVENT: EventInput = { title: '', start: '', end: '' };

const todayIst = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function GbpPostTool() {
  const [profile, setProfile] = useState<PostProfile>(EMPTY);
  const [read, setRead] = useState<BusinessProfile | null>(null);
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);

  const [servicesText, setServicesText] = useState('');
  const [offers, setOffers] = useState<OfferInput[]>([]);
  const [events, setEvents] = useState<EventInput[]>([]);
  const [planLen, setPlanLen] = useState<'30' | '12'>('30');
  const [lang, setLang] = useState<Lang>('en');
  const [cta, setCta] = useState<CtaKey>('learn');
  const [ctaTouched, setCtaTouched] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [lastPosted, setLastPosted] = useState<LastPosted>('');
  const [photos, setPhotos] = useState<PhotosReady>('');
  const [inputs, setInputs] = useState<PostInputs | null>(null);
  const [seed, setSeed] = useState(0);
  const [edits, setEdits] = useState<Record<number, string>>({});
  const resultRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof PostProfile>(k: K, v: PostProfile[K]) => {
    setProfile((p) => ({ ...p, [k]: v }));
    if (k === 'businessType' && !ctaTouched) setCta(DEFAULT_CTA[String(v)] ?? 'learn');
  };

  async function readWebsite() {
    if (!profile.website.trim()) {
      setReadError('Enter your website address first, or fill in the details below.');
      return;
    }
    setReading(true);
    setReadError('');
    try {
      const res = await fetch('/api/tools/gbp-post-writer/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: profile.website, captcha }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not read that website.');
      const p: BusinessProfile = data.profile;
      setRead(p);
      if (!p.fromWebsite) setReadError('We could not read that website. Please fill in the details below.');
      setProfile((old) => ({
        ...old,
        businessName: old.businessName || (p.fromWebsite ? p.name : ''),
        businessType: old.businessType || p.type,
        about: old.about || p.about,
        city: old.city || p.city,
      }));
      if (!ctaTouched && p.type) setCta(DEFAULT_CTA[p.type] ?? 'learn');
    } catch (e) {
      setReadError((e as Error).message);
    } finally {
      setReading(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  const services = useMemo(() => servicesText.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, MAX_SERVICES), [servicesText]);

  function write() {
    const next: PostInputs = {
      services,
      offers: offers.filter((o) => o.title.trim()),
      events: events.filter((e) => e.title.trim()),
      startDate: startDate || todayIst(),
      plan: planLen,
      lang,
      cta,
      seed: 0,
      lastPosted,
      photos,
    };
    setSeed(0);
    setEdits({});
    setInputs(next);
    trackEvent('gbp_post_run', { plan: planLen, lang, cta, services: services.length, offers: next.offers.length, events: next.events.length, business_type: profile.businessType || 'unknown' });
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  const live = useMemo<PostInputs | null>(() => (inputs ? { ...inputs, seed } : null), [inputs, seed]);
  const plan = useMemo<Plan | null>(() => (live ? buildPlan(profile, live) : null), [live, profile]);
  const edited = useMemo<Plan | null>(() => (plan ? { ...plan, posts: plan.posts.map((p) => ({ ...p, text: edits[p.n] ?? p.text })) } : null), [plan, edits]);
  const date = useMemo(() => new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }), []);
  const fixes = useMemo(() => (plan && live ? buildFixKit(plan, profile, live, date) : []), [plan, live, profile, date]);

  const otherVersions = () => {
    setEdits({});
    setSeed((s) => s + 1);
    trackEvent('gbp_post_regenerate', { plan: planLen, lang });
  };

  function printCalendar() {
    if (!edited) return;
    const url = URL.createObjectURL(new Blob([calendarHtml(edited, profile)], { type: 'text/html;charset=utf-8' }));
    const w = window.open(url, '_blank');
    if (w) w.addEventListener('load', () => w.print());
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    trackEvent('gbp_post_download', { kind: 'print' });
  }

  const upd = <T,>(set: React.Dispatch<React.SetStateAction<T[]>>, i: number, patch: Partial<T>) => set((all) => all.map((x, k) => (k === i ? { ...x, ...patch } : x)));

  return (
    <div className="flex flex-col gap-8">
      {/* Step 1: the business */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Building2 className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 1: Your business</h2>
        <p className="mt-1 text-sm text-slate-600">So every post uses your business name, fits your kind of business and mentions your area in a natural way.</p>

        <div className="mt-4 flex flex-col gap-2">
          <label htmlFor="gpw-site" className={label}>Your website (optional)</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input id="gpw-site" type="text" inputMode="url" autoComplete="url" value={profile.website} onChange={(e) => set('website', e.target.value)} placeholder="yourbusiness.in" maxLength={300} className={`${input} flex-1`} />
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
              {read.about ? ` · ${read.about.slice(0, 120)}` : ''}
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
          <input aria-label="Your city" value={profile.city} onChange={(e) => set('city', e.target.value)} placeholder="Your city or area, e.g. Pune" maxLength={60} className={input} />
          <input aria-label="What you sell" value={profile.about} onChange={(e) => set('about', e.target.value)} placeholder="What you sell, in one line (optional)" maxLength={200} className={input} />
        </div>
        {profile.businessType === 'clinic' && (
          <p className="mt-3 flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
            <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>Clinic mode: posts never promise results or mention patients. Never post patient names or photos without written consent, and follow your medical council&rsquo;s rules on advertising.</span>
          </p>
        )}
      </section>

      {/* Step 2: what to promote */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><CalendarDays className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 2: What do you want to post about?</h2>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
          <Lock className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>Posts are written inside your browser. Nothing you type is sent anywhere unless you choose &ldquo;Email me my posts&rdquo;.</span>
        </p>

        <label htmlFor="gpw-services" className={`${label} mt-4 block`}>Services or products to promote (one per line, up to {MAX_SERVICES})</label>
        <textarea id="gpw-services" value={servicesText} onChange={(e) => setServicesText(e.target.value)} rows={5} maxLength={1500} placeholder={'Teeth whitening\nRoot canal treatment\nKids dental check-up'} className={`${input} mt-2 text-sm`} />
        <p className="mt-1 text-xs text-slate-500">Leave empty and we use general wording for your business type. Do not type phone numbers or links: Google may reject them in post text.</p>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Offers (optional)</h3>
            <p className="text-xs text-slate-500">Only real offers you will honour. Google needs start and end dates.</p>
            {offers.map((o, i) => (
              <div key={i} className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 grid grid-cols-2 gap-2">
                <input aria-label={`Offer ${i + 1} title`} className={`${small} col-span-2`} placeholder="Offer title, e.g. Free first check-up" maxLength={100} value={o.title} onChange={(e) => upd(setOffers, i, { title: e.target.value })} />
                <label className="text-xs text-slate-600">Starts<input type="date" className={small} value={o.start} onChange={(e) => upd(setOffers, i, { start: e.target.value })} /></label>
                <label className="text-xs text-slate-600">Ends<input type="date" className={small} value={o.end} onChange={(e) => upd(setOffers, i, { end: e.target.value })} /></label>
                <input aria-label={`Offer ${i + 1} coupon code`} className={small} placeholder="Coupon code (optional)" maxLength={40} value={o.code} onChange={(e) => upd(setOffers, i, { code: e.target.value })} />
                <input aria-label={`Offer ${i + 1} terms`} className={small} placeholder="Terms (optional)" maxLength={200} value={o.terms} onChange={(e) => upd(setOffers, i, { terms: e.target.value })} />
                <button type="button" onClick={() => setOffers((a) => a.filter((_, k) => k !== i))} className="col-span-2 inline-flex items-center gap-1 justify-self-start text-xs font-semibold text-red-700 hover:underline"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Remove</button>
              </div>
            ))}
            {offers.length < MAX_OFFERS && (
              <button type="button" onClick={() => setOffers((a) => [...a, { ...EMPTY_OFFER }])} className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-royal-blue hover:underline"><Plus className="w-4 h-4" aria-hidden="true" /> Add an offer</button>
            )}
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Events (optional)</h3>
            <p className="text-xs text-slate-500">A workshop, open day, launch or sale event with a date.</p>
            {events.map((ev, i) => (
              <div key={i} className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 grid grid-cols-2 gap-2">
                <input aria-label={`Event ${i + 1} title`} className={`${small} col-span-2`} placeholder="Event title, e.g. Free dental camp" maxLength={100} value={ev.title} onChange={(e) => upd(setEvents, i, { title: e.target.value })} />
                <label className="text-xs text-slate-600">Starts<input type="date" className={small} value={ev.start} onChange={(e) => upd(setEvents, i, { start: e.target.value })} /></label>
                <label className="text-xs text-slate-600">Ends<input type="date" className={small} value={ev.end} onChange={(e) => upd(setEvents, i, { end: e.target.value })} /></label>
                <button type="button" onClick={() => setEvents((a) => a.filter((_, k) => k !== i))} className="col-span-2 inline-flex items-center gap-1 justify-self-start text-xs font-semibold text-red-700 hover:underline"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Remove</button>
              </div>
            ))}
            {events.length < MAX_EVENTS && (
              <button type="button" onClick={() => setEvents((a) => [...a, { ...EMPTY_EVENT }])} className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-royal-blue hover:underline"><Plus className="w-4 h-4" aria-hidden="true" /> Add an event</button>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <fieldset>
            <legend className={label}>Plan</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {([['30', '30 days, one post a day'], ['12', '12 posts, 3 a week']] as const).map(([v, t]) => (
                <button key={v} type="button" onClick={() => setPlanLen(v)} aria-pressed={planLen === v} className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${planLen === v ? 'border-royal-blue bg-royal-blue text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>{t}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className={label}>Language</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {LANGS.map((l) => (
                <button key={l.value} type="button" onClick={() => setLang(l.value)} aria-pressed={lang === l.value} className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${lang === l.value ? 'border-royal-blue bg-royal-blue text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>{l.label}</button>
              ))}
            </div>
          </fieldset>
          <label className="flex flex-col gap-1">
            <span className={label}>Post button</span>
            <select value={cta} onChange={(e) => { setCta(e.target.value as CtaKey); setCtaTouched(true); }} className={input}>
              {CTAS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
            <span className="text-xs text-slate-500">These are Google&rsquo;s own button names. Offer posts get &ldquo;View offer&rdquo; automatically.</span>
          </label>
          <label className="flex flex-col gap-1">
            <span className={label}>First post date (empty = today)</span>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={input} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={label}>When did you last post on Google? (optional)</span>
            <select value={lastPosted} onChange={(e) => setLastPosted(e.target.value as LastPosted)} className={input}>
              <option value="">Not sure / skip</option>
              <option value="week">In the last 7 days</option>
              <option value="month">8 to 30 days ago</option>
              <option value="older">More than a month ago</option>
              <option value="never">Never</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className={label}>Do you have fresh photos for posts? (optional)</span>
            <select value={photos} onChange={(e) => setPhotos(e.target.value as PhotosReady)} className={input}>
              <option value="">Not sure / skip</option>
              <option value="ready">Yes, plenty</option>
              <option value="some">A few</option>
              <option value="none">No</option>
            </select>
          </label>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={write} className="inline-flex items-center gap-2 rounded-xl bg-royal-blue px-6 py-3 font-bold text-white hover:bg-blue-700">
            <Sparkles className="w-5 h-5" aria-hidden="true" /> Write my posts
          </button>
        </div>
      </section>

      {plan && edited && live && (
        <div ref={resultRef} className="flex flex-col gap-8 scroll-mt-24">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-xl font-extrabold text-slate-900">{plan.posts.length} posts, ready to review</h2>
            <p className="mt-1 text-sm text-slate-600">
              {plan.posts.filter((p) => p.type === 'update').length} updates · {plan.posts.filter((p) => p.type === 'offer').length} offers · {plan.posts.filter((p) => p.type === 'event').length} events, starting {longDate(plan.posts[0]?.date ?? '')}.
              Edit any post below; the counter shows the length against Google&rsquo;s {POST_LIMIT.toLocaleString('en-IN')}-character box.
            </p>
            {plan.warnings.length > 0 && (
              <ul className="mt-3 flex flex-col gap-1 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3 list-disc pl-6">
                {plan.warnings.map((w) => <li key={w}>{w}</li>)}
              </ul>
            )}
            {plan.hits.some((h) => h.what !== 'risky') && (
              <p className="mt-3 flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>We removed a phone number, e-mail or link from what you typed. Google may reject these in post text; use the Call now or Learn more button instead.</span>
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              <CopyButton text={allPostsText(edited)} label="Copy all posts" event={{ tool: 'gbp-post-writer', check: 'copy-all' }} className="!px-4 !py-2.5 !text-sm" />
              <button type="button" onClick={() => { download('google-business-profile-posts.csv', toCsv(edited)); trackEvent('gbp_post_download', { kind: 'csv' }); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">
                <Download className="w-4 h-4" aria-hidden="true" /> Download CSV
              </button>
              <button type="button" onClick={printCalendar} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">
                <Printer className="w-4 h-4" aria-hidden="true" /> Print calendar
              </button>
              <button type="button" onClick={otherVersions} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">
                <RefreshCw className="w-4 h-4" aria-hidden="true" /> Give me other versions
              </button>
            </div>
          </section>

          <ol className="flex flex-col gap-4">
            {edited.posts.map((p) => (
              <PostCard key={p.n} post={p} profile={profile} inputs={live} onEdit={(text) => setEdits((e) => ({ ...e, [p.n]: text }))} />
            ))}
          </ol>

          <RulesBox />

          {fixes.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-slate-900">Fix Kit: {fixes.length} thing{fixes.length > 1 ? 's' : ''} to handle</h2>
              <p className="mt-1 text-sm text-slate-600">
                Each one: what is wrong and why (with Google&rsquo;s own help pages), click-by-click steps in Google Search, Maps or your Business Profile, and an AI prompt filled with your business.
              </p>
              <div className="mt-4">
                <FixKit items={fixes} tool="gbp-post-writer" />
              </div>
            </section>
          )}

          <ReportForm plan={edited} inputs={live} profile={profile} />

          <section className="rounded-2xl bg-slate-900 p-6 text-white">
            <h2 className="text-xl font-extrabold">Want us to post for you every week?</h2>
            <p className="mt-2 text-slate-300 text-sm">Our team can look at your Google Business Profile on a free call and show you what to fix first. No obligation.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={CAL} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('tool_cta_click', { tool: 'gbp-post-writer', cta: 'book_call' })} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-900 hover:bg-emerald-300">
                Book a free call <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <Link href="/tools/gbp-checklist" onClick={() => trackEvent('tool_cta_click', { tool: 'gbp-post-writer', cta: 'gbp_checklist' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">Check your Business Profile</Link>
              <Link href="/tools/google-review-link" onClick={() => trackEvent('tool_cta_click', { tool: 'gbp-post-writer', cta: 'google_review_link' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">Get your review link</Link>
              <Link href="/tools/review-reply-writer" onClick={() => trackEvent('tool_cta_click', { tool: 'gbp-post-writer', cta: 'review_reply_writer' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">Write review replies</Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function PostCard({ post: p, profile, inputs, onEdit }: { post: Post; profile: PostProfile; inputs: PostInputs; onEdit: (text: string) => void }) {
  const [showPrompt, setShowPrompt] = useState(false);
  const prompt = useMemo(() => (showPrompt ? buildPostPrompt(p, profile, inputs) : ''), [showPrompt, p, profile, inputs]);
  const chars = charCount(p.text);
  const over = chars > POST_LIMIT;
  const long = chars > POST_TARGET;
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-extrabold text-slate-900">Post {p.n}</span>
        <span className="text-sm font-semibold text-slate-600">{longDate(p.date)}</span>
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize ${TYPE_STYLE[p.type]}`}>{p.type}</span>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{p.theme}</span>
      </div>
      {p.title && <p className="mt-3 text-sm text-slate-700"><strong className="text-slate-900">Title:</strong> {p.title}</p>}
      <textarea aria-label={`Text of post ${p.n}`} value={p.text} onChange={(e) => onEdit(e.target.value)} rows={4} className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800" />
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <span className={`text-xs ${over ? 'text-red-700 font-bold' : long ? 'text-amber-700 font-semibold' : 'text-slate-500'}`} aria-live="polite">
          {chars} / {POST_LIMIT.toLocaleString('en-IN')} characters{over ? ' · too long for Google' : long ? ` · longer than our ${POST_TARGET} guide; short posts read better on a phone` : ''}
        </span>
        <CopyButton text={p.text} label="Copy" event={{ tool: 'gbp-post-writer', check: `post-${p.n}` }} />
      </div>
      <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
          <dt className="font-bold text-slate-900">Button</dt>
          <dd className="mt-0.5 text-slate-700">{p.button}</dd>
          {p.type === 'offer' && (
            <dd className="mt-1 text-xs text-slate-600">Dates: {p.start || '?'} to {p.end || 'add an end date'}{p.code ? ` · Coupon code: ${p.code}` : ''}{p.terms ? ` · Terms: ${p.terms}` : ''}</dd>
          )}
          {p.type === 'event' && <dd className="mt-1 text-xs text-slate-600">Dates: {p.start} to {p.end}</dd>}
        </div>
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
          <dt className="flex items-center gap-1.5 font-bold text-slate-900"><Camera className="w-4 h-4 text-royal-blue" aria-hidden="true" /> Photo idea</dt>
          <dd className="mt-0.5 text-slate-700">{p.photo}</dd>
        </div>
      </dl>
      <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-600"><Info className="w-4 h-4 mt-0.5 shrink-0 text-slate-400" aria-hidden="true" /> {p.note}</p>
      <div className="mt-3">
        <button type="button" onClick={() => setShowPrompt(!showPrompt)} aria-expanded={showPrompt} className="inline-flex items-center gap-1.5 text-sm font-semibold text-royal-blue hover:underline">
          <Copy className="w-4 h-4" aria-hidden="true" /> {showPrompt ? 'Hide' : 'Get more versions with ChatGPT, Claude or Gemini'}
        </button>
        {showPrompt && (
          <div className="mt-2">
            <div className="flex justify-end"><CopyButton text={prompt} event={{ tool: 'gbp-post-writer', check: 'more-versions' }} /></div>
            <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-900 text-slate-100 text-xs leading-relaxed p-4">{prompt}</pre>
          </div>
        )}
      </div>
    </li>
  );
}

function RulesBox() {
  const a = 'text-royal-blue font-semibold underline';
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><CalendarDays className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Before you post: Google&rsquo;s rules</h2>
      <ul className="mt-3 flex flex-col gap-2 text-sm text-slate-700 list-disc pl-5">
        <li>No phone numbers in post text: Google may remove posts with contact details it cannot verify. Use the Call now button, which uses your verified profile number (<a href="https://support.google.com/business/answer/7213077" target="_blank" rel="noopener noreferrer" className={a}>posts content policy</a>).</li>
        <li>The button must lead to a page where the customer can complete the action, and an Offer post needs a title and start and end dates (<a href="https://support.google.com/business/answer/7662907" target="_blank" rel="noopener noreferrer" className={a}>how to add posts</a>).</li>
        <li>Posts older than 6 months are archived unless a date range is set (<a href="https://support.google.com/business/answer/7342169" target="_blank" rel="noopener noreferrer" className={a}>about posts</a>). Google checks every post, so it may show as Pending first.</li>
        <li>Use real photos of your own business and follow the <a href="https://support.google.com/contributionpolicy/answer/7400114" target="_blank" rel="noopener noreferrer" className={a}>Maps content policy</a>. Never offer anything in exchange for reviews.</li>
        <li>Read every draft and make sure it is true before you post it. The drafts are written by rules, not by a person who knows your business.</li>
      </ul>
    </section>
  );
}

function ReportForm({ plan, inputs, profile }: { plan: Plan; inputs: PostInputs; profile: PostProfile }) {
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
      const res = await fetch('/api/tools/gbp-post-writer/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // The settings and lists you typed; the posts and the Fix Kit are rebuilt on the server.
        body: JSON.stringify({
          plan: inputs.plan,
          lang: inputs.lang,
          cta: inputs.cta,
          seed: inputs.seed,
          startDate: inputs.startDate,
          lastPosted: inputs.lastPosted,
          photos: inputs.photos,
          services: inputs.services,
          offers: inputs.offers,
          events: inputs.events,
          businessName: profile.businessName,
          businessType: profile.businessType,
          about: profile.about,
          city: profile.city,
          website: profile.website,
          name,
          email,
          phone: phone.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''),
          captcha,
          company_website: honey,
          _elapsed: Date.now() - opened.current,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not send the email.');
      setState('sent');
      trackEvent('generate_lead', { form_name: 'tool_report', tool: 'gbp-post-writer', posts: plan.posts.length });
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
        <p className="font-bold text-emerald-800">Sent. Check your inbox (and the spam folder) for your posts.</p>
      </section>
    );
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Mail className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Email me my {plan.posts.length} posts</h2>
      <p className="mt-1 text-sm text-slate-600">
        All posts with button and photo idea, plus the Fix Kit, in one email. To do this, the business details and lists you typed are sent to our server to build the email; the email is built fresh, so edits you made on this page are not included. Optional.
      </p>
      <form onSubmit={send} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input aria-label="Your name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className={input} />
        <input aria-label="Email" required type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={input} />
        <input aria-label="Mobile (optional)" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile (optional, 10 digits)" maxLength={16} autoComplete="tel" className={input} />
        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} aria-hidden="true" className="absolute -left-[9999px] w-px h-px opacity-0" />
        <div className="sm:col-span-3"><Turnstile onToken={setCaptcha} resetKey={captchaReset} /></div>
        <button type="submit" disabled={state === 'sending'} className="sm:col-span-3 rounded-xl bg-royal-blue px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
          {state === 'sending' ? 'Sending…' : 'Email me my posts'}
        </button>
        {state === 'error' && <p role="alert" className="sm:col-span-3 text-sm text-red-700">{msg}</p>}
        <p className="sm:col-span-3 text-xs text-slate-500">
          We&rsquo;ll email your posts and our team may follow up once. No spam. See our <Link href="/privacy-policy" className="underline">privacy policy</Link>.
        </p>
      </form>
    </section>
  );
}
