'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Building2, ListChecks, Loader2, Globe, Lock, Sparkles, Download, Mail, ArrowRight, ShieldAlert, Copy, Tags, Info } from 'lucide-react';
import { trackEvent } from '../../../lib/analytics';
import { FixKit, CopyButton } from '../../../components/tools/FixKit';
import { Turnstile } from '../../../components/tools/Turnstile';
import { BUSINESS_TYPES, type BusinessProfile } from '../../../lib/tools/businessProfile';
import {
  allText, buildFixKit, buildMorePrompt, buildResult, charCount, toCsv, DESC_LIMIT, FRONT_TIP, LANGS, MAX_AREAS, MAX_SERVICES, MAX_SPOKEN, SRC,
  type DescInputs, type DescProfile, type Lang, type Variant,
} from '../../../lib/tools/gbp-description';

const CAL = 'https://cal.com/veloxisglobal/free-marketing-audit-call';
const input = 'w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-royal-blue focus:ring-2 focus:ring-blue-100 outline-none';
const label = 'text-sm font-semibold text-slate-800';
const EMPTY: DescProfile = { businessName: '', businessType: '', about: '', city: '', website: '' };
const lines = (s: string) => s.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);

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
function downloadTxt(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function GbpDescriptionTool() {
  const [profile, setProfile] = useState<DescProfile>(EMPTY);
  const [read, setRead] = useState<BusinessProfile | null>(null);
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);

  const [servicesText, setServicesText] = useState('');
  const [areasText, setAreasText] = useState('');
  const [years, setYears] = useState('');
  const [different, setDifferent] = useState('');
  const [spokenText, setSpokenText] = useState('');
  const [lang, setLang] = useState<Lang>('en');
  const [current, setCurrent] = useState('');
  const [noneYet, setNoneYet] = useState(false);
  const [inputs, setInputs] = useState<DescInputs | null>(null);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const resultRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof DescProfile>(k: K, v: DescProfile[K]) => setProfile((p) => ({ ...p, [k]: v }));

  async function readWebsite() {
    if (!profile.website.trim()) {
      setReadError('Enter your website address first, or fill in the details below.');
      return;
    }
    setReading(true);
    setReadError('');
    try {
      const res = await fetch('/api/tools/gbp-description-writer/profile', {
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
    } catch (e) {
      setReadError((e as Error).message);
    } finally {
      setReading(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  function write() {
    const next: DescInputs = {
      services: lines(servicesText).slice(0, MAX_SERVICES),
      areas: lines(areasText).slice(0, MAX_AREAS),
      years,
      different,
      spoken: lines(spokenText).slice(0, MAX_SPOKEN),
      lang,
      current,
      noneYet,
    };
    setEdits({});
    setInputs(next);
    trackEvent('gbp_description_run', { lang, services: next.services.length, pasted: current.trim() ? 'yes' : 'no', business_type: profile.businessType || 'unknown' });
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  const result = useMemo(() => (inputs ? buildResult(profile, inputs) : null), [inputs, profile]);
  const date = useMemo(() => new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }), []);
  const fixes = useMemo(() => (result && inputs ? buildFixKit(result, profile, inputs, date) : []), [result, inputs, profile, date]);
  const edited = useMemo(() => (result ? { ...result, variants: result.variants.map((v) => { const t = edits[v.id] ?? v.text; return { ...v, text: t, chars: charCount(t) }; }) } : null), [result, edits]);

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Building2 className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 1: Your business</h2>
        <p className="mt-1 text-sm text-slate-600">So the description uses your business name, fits your kind of business and names your city.</p>

        <div className="mt-4 flex flex-col gap-2">
          <label htmlFor="gdw-site" className={label}>Your website (optional)</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input id="gdw-site" type="text" inputMode="url" autoComplete="url" value={profile.website} onChange={(e) => set('website', e.target.value)} placeholder="yourbusiness.in" maxLength={300} className={`${input} flex-1`} />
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
            <span>Clinic mode: never promise results or mention patients, and follow your medical council&rsquo;s rules on advertising.</span>
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><ListChecks className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 2: What should the description say?</h2>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
          <Lock className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>The description is written inside your browser. Nothing you type is sent anywhere unless you choose &ldquo;Email me my description kit&rdquo;.</span>
        </p>

        <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label htmlFor="gdw-services" className={label}>Main services or products (one per line, up to {MAX_SERVICES})</label>
            <textarea id="gdw-services" value={servicesText} onChange={(e) => setServicesText(e.target.value)} rows={5} maxLength={1200} placeholder={'Teeth whitening\nRoot canal treatment\nKids dental check-up'} className={`${input} mt-2 text-sm`} />
          </div>
          <div>
            <label htmlFor="gdw-areas" className={label}>Areas you serve (one per line, up to {MAX_AREAS})</label>
            <textarea id="gdw-areas" value={areasText} onChange={(e) => setAreasText(e.target.value)} rows={5} maxLength={600} placeholder={'Sector 62, Noida\nIndirapuram\nGhaziabad'} className={`${input} mt-2 text-sm`} />
          </div>
          <label className="flex flex-col gap-1">
            <span className={label}>Years in business (optional)</span>
            <input inputMode="numeric" value={years} onChange={(e) => setYears(e.target.value.replace(/\D/g, '').slice(0, 3))} placeholder="Only if you know it, e.g. 8" className={input} />
            <span className="text-xs text-slate-500">Leave empty and we do not mention it. We never guess.</span>
          </label>
          <label className="flex flex-col gap-1">
            <span className={label}>Languages your team speaks (optional)</span>
            <input value={spokenText} onChange={(e) => setSpokenText(e.target.value)} placeholder="English, Hindi, Punjabi" maxLength={150} className={input} />
          </label>
          <label className="flex flex-col gap-1 lg:col-span-2">
            <span className={label}>What makes you different? (optional, one true sentence)</span>
            <input value={different} onChange={(e) => setDifferent(e.target.value)} placeholder="e.g. Appointments are on time and we explain every step before we start" maxLength={160} className={input} />
            <span className="text-xs text-slate-500">Facts, not promotions: Google asks for details about your business instead of prices, offers or sales.</span>
          </label>
        </div>

        <fieldset className="mt-4">
          <legend className={label}>Language of the description</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {LANGS.map((l) => (
              <button key={l.value} type="button" onClick={() => setLang(l.value)} aria-pressed={lang === l.value} className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${lang === l.value ? 'border-royal-blue bg-royal-blue text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>{l.label}</button>
            ))}
          </div>
        </fieldset>

        <div className="mt-4">
          <label htmlFor="gdw-current" className={label}>Your current description (optional: paste it and we check it)</label>
          <textarea id="gdw-current" value={current} onChange={(e) => setCurrent(e.target.value)} rows={4} maxLength={3000} placeholder="Paste what is in Edit profile > Business information > Description now" className={`${input} mt-2 text-sm`} />
          <p className="mt-1 text-xs text-slate-500">{charCount(current)} characters{charCount(current) > DESC_LIMIT ? ' · over Google’s limit' : ''}</p>
          <label className="mt-2 flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={noneYet} onChange={(e) => setNoneYet(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
            My profile has no description yet
          </label>
        </div>

        <div className="mt-5">
          <button type="button" onClick={write} className="inline-flex items-center gap-2 rounded-xl bg-royal-blue px-6 py-3 font-bold text-white hover:bg-blue-700">
            <Sparkles className="w-5 h-5" aria-hidden="true" /> Write my description
          </button>
        </div>
      </section>

      {result && edited && inputs && (
        <div ref={resultRef} className="flex flex-col gap-8 scroll-mt-24">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-xl font-extrabold text-slate-900">3 descriptions, ready to review</h2>
            <p className="mt-1 text-sm text-slate-600">
              Google&rsquo;s description box accepts up to {DESC_LIMIT} characters. Edit any version; the counter updates. Read it and make sure every word is true for your business before you paste it.
            </p>
            {result.warnings.length > 0 && (
              <ul className="mt-3 flex flex-col gap-1 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3 list-disc pl-6">
                {result.warnings.map((w) => <li key={w}>{w}</li>)}
              </ul>
            )}
            {result.hits.some((h) => h.what === 'phone' || h.what === 'email' || h.what === 'link') && (
              <p className="mt-3 flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>We removed a phone number, e-mail or link from what you typed. Google says not to put URLs in the description.</span>
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              <CopyButton text={allText(edited)} label="Copy everything" event={{ tool: 'gbp-description-writer', check: 'copy-all' }} className="!px-4 !py-2.5 !text-sm" />
              <button type="button" onClick={() => { download('google-business-profile-description-kit.csv', toCsv(edited)); trackEvent('gbp_description_download', { kind: 'csv' }); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">
                <Download className="w-4 h-4" aria-hidden="true" /> Download CSV
              </button>
              <button type="button" onClick={() => { downloadTxt('google-business-profile-description-kit.txt', allText(edited)); trackEvent('gbp_description_download', { kind: 'txt' }); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">
                <Download className="w-4 h-4" aria-hidden="true" /> Download text
              </button>
            </div>
          </section>

          <ol className="flex flex-col gap-4">
            {edited.variants.map((v) => (
              <VariantCard key={v.id} v={v} profile={profile} inputs={inputs} onEdit={(t) => setEdits((e) => ({ ...e, [v.id]: t }))} />
            ))}
          </ol>

          {result.issues.length > 0 && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
              <h2 className="text-lg font-extrabold text-slate-900">Check of your current description</h2>
              <ul className="mt-2 flex flex-col gap-1.5 text-sm text-slate-800 list-disc pl-5">
                {result.issues.map((i) => <li key={i.id}><strong>{i.status === 'fail' ? 'Fix:' : 'Check:'}</strong> {i.found}.</li>)}
              </ul>
            </section>
          )}
          {current.trim() && result.issues.length === 0 && (
            <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">We found no problems in your current description against the rules and tips above. You can still compare it with the drafts.</p>
          )}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><ListChecks className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Services list</h2>
            <p className="mt-1 text-sm text-slate-600">
              Add these under Edit profile &gt; Services (see Google&rsquo;s{' '}
              <a href={SRC.services.url} target="_blank" rel="noopener noreferrer" className="text-royal-blue font-semibold underline">services help</a>). Keep each description short, and edit it so it says what is really included. No prices in the text unless Google&rsquo;s price field is used.
            </p>
            {edited.services.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">Add your services in Step 2 and we write a short description for each.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {edited.services.map((s) => (
                  <li key={s.name} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1"><p className="font-bold text-slate-900">{s.name}</p><p className="mt-0.5 text-sm text-slate-700">{s.description}</p></div>
                    <CopyButton text={`${s.name}\n${s.description}`} label="Copy" event={{ tool: 'gbp-description-writer', check: 'service' }} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Tags className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Category ideas</h2>
            <p className="mt-1 text-sm font-semibold text-amber-800">Check the exact category name in Google&rsquo;s list. These are words to search for in the category box, not names we know exist.</p>
            <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3"><dt className="font-bold text-slate-900">Primary category idea</dt><dd className="mt-0.5 text-slate-700">{edited.categories.primary}</dd></div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3"><dt className="font-bold text-slate-900">Additional ideas</dt><dd className="mt-0.5 text-slate-700">{edited.categories.more.join(', ') || 'Add any that truly describe a main part of your business.'}</dd></div>
            </dl>
            {edited.categories.guessed && <p className="mt-2 text-xs text-slate-500">We could not match your services to a category idea, so this is a general starting point for your business type.</p>}
            <ul className="mt-3 flex flex-col gap-1.5 text-sm text-slate-700 list-disc pl-5">
              <li>Edit profile &gt; Business information &gt; Business category: type a word and pick from the list Google shows.</li>
              <li>The primary category should say what the business mainly is. Google says all locations of a business share a primary category.</li>
              <li>Google lets you add more categories (its help page says up to 9 more), but do not use categories only as keywords or to describe features of your business (<a href={SRC.category.url} target="_blank" rel="noopener noreferrer" className="text-royal-blue font-semibold underline">category help</a>).</li>
            </ul>
          </section>

          <RulesBox />

          {fixes.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-slate-900">Fix Kit: {fixes.length} thing{fixes.length > 1 ? 's' : ''} to handle</h2>
              <p className="mt-1 text-sm text-slate-600">
                Each one: what is wrong and why (with Google&rsquo;s own help pages), click-by-click steps in Google Search, Maps or your Business Profile app, and an AI prompt filled with your business.
              </p>
              <div className="mt-4"><FixKit items={fixes} tool="gbp-description-writer" /></div>
            </section>
          )}

          <ReportForm inputs={inputs} profile={profile} />

          <section className="rounded-2xl bg-slate-900 p-6 text-white">
            <h2 className="text-xl font-extrabold">Want your whole Google profile handled every month?</h2>
            <p className="mt-2 text-slate-300 text-sm">Our team can look at your Google Business Profile on a free call and show you what to fix first. No obligation.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={CAL} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('tool_cta_click', { tool: 'gbp-description-writer', cta: 'book_call' })} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-900 hover:bg-emerald-300">
                Book a free call <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <Link href="/tools/gbp-checklist" onClick={() => trackEvent('tool_cta_click', { tool: 'gbp-description-writer', cta: 'gbp_checklist' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">Check your Business Profile</Link>
              <Link href="/tools/gbp-post-writer" onClick={() => trackEvent('tool_cta_click', { tool: 'gbp-description-writer', cta: 'gbp_post_writer' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">Write your posts</Link>
              <Link href="/tools/google-review-link" onClick={() => trackEvent('tool_cta_click', { tool: 'gbp-description-writer', cta: 'google_review_link' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">Get your review link</Link>
              <Link href="/tools/review-reply-writer" onClick={() => trackEvent('tool_cta_click', { tool: 'gbp-description-writer', cta: 'review_reply_writer' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">Write review replies</Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function VariantCard({ v, profile, inputs, onEdit }: { v: Variant; profile: DescProfile; inputs: DescInputs; onEdit: (text: string) => void }) {
  const [showPrompt, setShowPrompt] = useState(false);
  const prompt = useMemo(() => (showPrompt ? buildMorePrompt(profile, inputs, v) : ''), [showPrompt, profile, inputs, v]);
  const over = v.chars > DESC_LIMIT;
  const front = [...v.text].slice(0, FRONT_TIP).join('');
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-extrabold text-slate-900">{v.label}</span>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{v.notes[0]}</span>
      </div>
      <textarea aria-label={`Text of the ${v.label} description`} value={v.text} onChange={(e) => onEdit(e.target.value)} rows={7} className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800" />
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <span className={`text-xs ${over ? 'text-red-700 font-bold' : 'text-slate-500'}`} aria-live="polite">
          {v.chars} / {DESC_LIMIT} characters{over ? ' · too long for Google' : ''}
        </span>
        <CopyButton text={v.text} label="Copy" event={{ tool: 'gbp-description-writer', check: `variant-${v.id}` }} />
      </div>
      <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-600">
        <Info className="w-4 h-4 mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
        <span>Readability tip (not a Google rule): the first {FRONT_TIP} characters matter most. Yours begins: &ldquo;{front}{v.chars > FRONT_TIP ? '…' : ''}&rdquo;{v.notes[1] ? ` ${v.notes[1]}` : ''}</span>
      </p>
      <div className="mt-3">
        <button type="button" onClick={() => setShowPrompt(!showPrompt)} aria-expanded={showPrompt} className="inline-flex items-center gap-1.5 text-sm font-semibold text-royal-blue hover:underline">
          <Copy className="w-4 h-4" aria-hidden="true" /> {showPrompt ? 'Hide' : 'Get more versions with ChatGPT, Claude or Gemini'}
        </button>
        {showPrompt && (
          <div className="mt-2">
            <div className="flex justify-end"><CopyButton text={prompt} event={{ tool: 'gbp-description-writer', check: 'more-versions' }} /></div>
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
      <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><ListChecks className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Before you paste: Google&rsquo;s rules</h2>
      <ul className="mt-3 flex flex-col gap-2 text-sm text-slate-700 list-disc pl-5">
        <li>Up to {DESC_LIMIT} characters; Google says not to go over it (<a href={SRC.edit.url} target="_blank" rel="noopener noreferrer" className={a}>Edit your Business Profile</a>).</li>
        <li>No URLs or HTML code in the description (same page).</li>
        <li>Focus on details about your business, not promotions, prices or sales. Put real offers in Offer posts instead (same page).</li>
        <li>Google suggests saying what you offer, what makes you special and how long you have been in business (same page). Only mention years if it is true.</li>
        <li>Our tips, not Google rules: the first {FRONT_TIP} characters matter most; no phone numbers, ALL CAPS or repeated keywords.</li>
        <li>No fake or misleading claims: see the <a href={SRC.maps.url} target="_blank" rel="noopener noreferrer" className={a}>Maps content policy</a>. The drafts are written by rules, not by a person who knows your business, so read every word.</li>
      </ul>
    </section>
  );
}

function ReportForm({ inputs, profile }: { inputs: DescInputs; profile: DescProfile }) {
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
      const res = await fetch('/api/tools/gbp-description-writer/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // The settings and lists you typed; the descriptions and the Fix Kit are rebuilt on the server.
        body: JSON.stringify({
          lang: inputs.lang,
          services: inputs.services,
          areas: inputs.areas,
          spoken: inputs.spoken,
          years: inputs.years,
          different: inputs.different,
          current: inputs.current,
          noneYet: inputs.noneYet,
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
      trackEvent('generate_lead', { form_name: 'tool_report', tool: 'gbp-description-writer' });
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
        <p className="font-bold text-emerald-800">Sent. Check your inbox (and the spam folder) for your description kit.</p>
      </section>
    );
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Mail className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Email me my description kit</h2>
      <p className="mt-1 text-sm text-slate-600">
        The three descriptions, the services list, category ideas and the Fix Kit in one email. To do this, the business details and lists you typed (including a pasted description) are sent to our server to build the email; the email is built fresh, so edits you made on this page are not included. Optional.
      </p>
      <form onSubmit={send} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input aria-label="Your name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className={input} />
        <input aria-label="Email" required type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={input} />
        <input aria-label="Mobile (optional)" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile (optional, 10 digits)" maxLength={16} autoComplete="tel" className={input} />
        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} aria-hidden="true" className="absolute -left-[9999px] w-px h-px opacity-0" />
        <div className="sm:col-span-3"><Turnstile onToken={setCaptcha} resetKey={captchaReset} /></div>
        <button type="submit" disabled={state === 'sending'} className="sm:col-span-3 rounded-xl bg-royal-blue px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
          {state === 'sending' ? 'Sending…' : 'Email me my description kit'}
        </button>
        {state === 'error' && <p role="alert" className="sm:col-span-3 text-sm text-red-700">{msg}</p>}
        <p className="sm:col-span-3 text-xs text-slate-500">
          We&rsquo;ll email your kit and our team may follow up once. No spam. See our <Link href="/privacy-policy" className="underline">privacy policy</Link>.
        </p>
      </form>
    </section>
  );
}
