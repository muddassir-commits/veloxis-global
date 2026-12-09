'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Building2, ListChecks, Loader2, Globe, Lock, Sparkles, Download, Mail, ArrowRight, ShieldAlert, Copy, Info, Search } from 'lucide-react';
import { trackEvent } from '../../../lib/analytics';
import { FixKit, CopyButton } from '../../../components/tools/FixKit';
import { Turnstile } from '../../../components/tools/Turnstile';
import { BUSINESS_TYPES, type BusinessProfile } from '../../../lib/tools/businessProfile';
import {
  allText, buildFixKit, buildMorePrompt, buildResult, detectKind, kindById, KINDS, LANGS, MAX_AREAS, MAX_SERVICES, MAX_SUBS, NOT_VOLUMES, plainList, SRC, toCsv, USE_LABELS,
  type KeywordGroup, type KwInputs, type KwProfile, type Lang,
} from '../../../lib/tools/local-keywords';

const CAL = 'https://cal.com/veloxisglobal/free-marketing-audit-call';
const input = 'w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-royal-blue focus:ring-2 focus:ring-blue-100 outline-none';
const label = 'text-sm font-semibold text-slate-800';
const EMPTY: KwProfile = { businessName: '', businessType: '', about: '', city: '', website: '' };
const lines = (s: string) => s.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
const SHOW = 40;
const ghost = 'inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50';

function downloadFile(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function LocalKeywordTool() {
  const [profile, setProfile] = useState<KwProfile>(EMPTY);
  const [read, setRead] = useState<BusinessProfile | null>(null);
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);

  const [kind, setKind] = useState('');
  const [servicesText, setServicesText] = useState('');
  const [areasText, setAreasText] = useState('');
  const [subs, setSubs] = useState<string[]>([]);
  const [nearMe, setNearMe] = useState(true);
  const [lang, setLang] = useState<Lang>('en');
  const [inputs, setInputs] = useState<KwInputs | null>(null);
  const [formError, setFormError] = useState('');
  const resultRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof KwProfile>(k: K, v: KwProfile[K]) => setProfile((p) => ({ ...p, [k]: v }));
  const kindData = kindById(kind);

  function pickKind(id: string) {
    setKind(id);
    setSubs([]);
  }

  async function readWebsite() {
    if (!profile.website.trim()) {
      setReadError('Enter your website address first, or fill in the details below.');
      return;
    }
    setReading(true);
    setReadError('');
    try {
      const res = await fetch('/api/tools/local-keyword-generator/profile', {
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
      setKind((k) => k || detectKind(`${p.fromWebsite ? p.name : ''} ${p.about}`, p.type));
    } catch (e) {
      setReadError((e as Error).message);
    } finally {
      setReading(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  function toggleSub(s: string) {
    setSubs((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : cur.length >= MAX_SUBS ? cur : [...cur, s]));
  }

  function generate() {
    const services = lines(servicesText).slice(0, MAX_SERVICES);
    const chosenKind = kind || detectKind(`${servicesText} ${profile.businessName} ${profile.about}`, profile.businessType);
    if (!profile.city.trim()) {
      setFormError('Add your city so we can build service plus city keywords.');
      return;
    }
    if (!services.length && !kindById(chosenKind).main.length) {
      setFormError('Add at least one service, such as “dentist” or “interior designer”.');
      return;
    }
    setFormError('');
    if (!kind && chosenKind) setKind(chosenKind);
    const next: KwInputs = { kind: chosenKind, services, subs, areas: lines(areasText).slice(0, MAX_AREAS), nearMe, lang };
    setInputs(next);
    trackEvent('local_keyword_run', { lang, services: services.length, areas: next.areas.length, near_me: nearMe ? 'yes' : 'no', business_type: profile.businessType || 'unknown' });
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  const result = useMemo(() => (inputs ? buildResult(profile, inputs) : null), [inputs, profile]);
  const date = useMemo(() => new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }), []);
  const fixes = useMemo(() => (result && inputs ? buildFixKit(result, profile, inputs, date) : []), [result, inputs, profile, date]);

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Building2 className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 1: Your business</h2>
        <p className="mt-1 text-sm text-slate-600">So the keywords fit your kind of business and use your city.</p>

        <div className="mt-4 flex flex-col gap-2">
          <label htmlFor="lkg-site" className={label}>Your website (optional)</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input id="lkg-site" type="text" inputMode="url" autoComplete="url" value={profile.website} onChange={(e) => set('website', e.target.value)} placeholder="yourbusiness.in" maxLength={300} className={`${input} flex-1`} />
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
          <input aria-label="Your city" value={profile.city} onChange={(e) => set('city', e.target.value)} placeholder="Your city, e.g. Noida" maxLength={60} className={input} />
          <input aria-label="What you sell" value={profile.about} onChange={(e) => set('about', e.target.value)} placeholder="What you sell, in one line (optional)" maxLength={200} className={input} />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><ListChecks className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 2: Services and areas</h2>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
          <Lock className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>The keywords are built inside your browser. Nothing you type is sent anywhere unless you choose &ldquo;Email me my keyword kit&rdquo;.</span>
        </p>

        <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label htmlFor="lkg-kind" className={label}>Kind of business (for service ideas)</label>
            <select id="lkg-kind" value={kind} onChange={(e) => pickKind(e.target.value)} className={`${input} mt-2`}>
              <option value="">Choose, or we guess from your services</option>
              {KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
              <option value="other">Other (type your own services)</option>
            </select>
            <label htmlFor="lkg-services" className={`${label} mt-4 block`}>Your main services (one per line, up to {MAX_SERVICES})</label>
            <textarea id="lkg-services" value={servicesText} onChange={(e) => setServicesText(e.target.value)} rows={4} maxLength={600} placeholder={'dentist\ndental clinic\nteeth whitening'} className={`${input} mt-2 text-sm`} />
          </div>
          <div>
            <label htmlFor="lkg-areas" className={label}>Areas or localities you serve (optional, one per line, up to {MAX_AREAS})</label>
            <textarea id="lkg-areas" value={areasText} onChange={(e) => setAreasText(e.target.value)} rows={6} maxLength={600} placeholder={'Sector 62\nSector 137\nIndirapuram'} className={`${input} mt-2 text-sm`} />
            <p className="mt-1 text-xs text-slate-500">We never invent localities: area keywords use only what you type here. List only places you really serve.</p>
          </div>
        </div>

        {kindData.subs.length > 0 && (
          <fieldset className="mt-4">
            <legend className={label}>Which of these do you really offer? (tick up to {MAX_SUBS})</legend>
            <p className="mt-1 text-xs text-slate-500">Common services for this kind of business. We only use the ones you tick.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {kindData.subs.map((s) => (
                <button key={s} type="button" onClick={() => toggleSub(s)} aria-pressed={subs.includes(s)} className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${subs.includes(s) ? 'border-royal-blue bg-royal-blue text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>{s}</button>
              ))}
            </div>
          </fieldset>
        )}

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={nearMe} onChange={(e) => setNearMe(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
            Include “near me” ideas
          </label>
          <fieldset>
            <legend className="sr-only">Language of the keywords</legend>
            <div className="flex flex-wrap gap-2">
              {LANGS.map((l) => (
                <button key={l.value} type="button" onClick={() => setLang(l.value)} aria-pressed={lang === l.value} className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${lang === l.value ? 'border-royal-blue bg-royal-blue text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>{l.label}</button>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="mt-5">
          <button type="button" onClick={generate} className="inline-flex items-center gap-2 rounded-xl bg-royal-blue px-6 py-3 font-bold text-white hover:bg-blue-700">
            <Sparkles className="w-5 h-5" aria-hidden="true" /> Generate keyword ideas
          </button>
          {formError && <p role="alert" className="mt-2 text-sm text-red-700">{formError}</p>}
        </div>
      </section>

      {result && inputs && (
        <div ref={resultRef} className="flex flex-col gap-8 scroll-mt-24">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-xl font-extrabold text-slate-900">{result.total} keyword ideas, grouped by what the customer wants</h2>
            <p className="mt-3 flex items-start gap-2 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">
              <Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                <strong>These are ideas, not search volumes.</strong> We have no volume data and show none. Check real interest free in{' '}
                <a href={SRC.planner.url} target="_blank" rel="noopener noreferrer" className="text-royal-blue font-semibold underline">Google Keyword Planner</a>,{' '}
                <a href={SRC.trends.url} target="_blank" rel="noopener noreferrer" className="text-royal-blue font-semibold underline">Google Trends</a> and{' '}
                <a href={SRC.console.url} target="_blank" rel="noopener noreferrer" className="text-royal-blue font-semibold underline">Search Console</a>. Use only keywords that are true for your business.
              </span>
            </p>
            {result.warnings.length > 0 && (
              <ul className="mt-3 flex flex-col gap-1 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3 list-disc pl-6">
                {result.warnings.map((w) => <li key={w}>{w}</li>)}
              </ul>
            )}
            {result.hits.some((h) => h.what === 'phone' || h.what === 'email' || h.what === 'link') && (
              <p className="mt-3 flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>We removed a phone number, e-mail or link from what you typed.</span>
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              <CopyButton text={allText(result)} label="Copy everything" event={{ tool: 'local-keyword-generator', check: 'copy-all' }} className="!px-4 !py-2.5 !text-sm" />
              <CopyButton text={plainList(result)} label="Copy keywords only" event={{ tool: 'local-keyword-generator', check: 'copy-list' }} className="!px-4 !py-2.5 !text-sm" />
              <button type="button" onClick={() => { downloadFile('local-keyword-ideas.csv', toCsv(result), 'text/csv;charset=utf-8'); trackEvent('local_keyword_download', { kind: 'csv' }); }} className={ghost}>
                <Download className="w-4 h-4" aria-hidden="true" /> Download CSV
              </button>
            </div>
          </section>

          {result.groups.filter((g) => g.items.length > 0).map((g) => <GroupCard key={g.id} g={g} />)}

          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Search className="w-5 h-5 text-royal-blue" aria-hidden="true" /> How to use these keywords</h2>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-slate-700 list-disc pl-5">
              <li>Write for people. Google&rsquo;s own guidance is to create helpful content for people, not to repeat keywords (<a href={SRC.helpful.url} target="_blank" rel="noopener noreferrer" className="text-royal-blue font-semibold underline">helpful content</a>).</li>
              <li>Never add keywords to your Business Profile name. Google&rsquo;s guidelines say it must be your real-world name (<a href={SRC.guidelines.url} target="_blank" rel="noopener noreferrer" className="text-royal-blue font-semibold underline">guidelines</a>).</li>
              <li>The description allows 750 characters, no URLs, and details instead of promotions or prices (<a href={SRC.edit.url} target="_blank" rel="noopener noreferrer" className="text-royal-blue font-semibold underline">Edit your profile</a>).</li>
              <li>Google does not say that keywords in posts or descriptions change your ranking, so we do not promise it. They help a person understand what you do and where.</li>
            </ul>
          </section>

          <MorePrompt prompt={buildMorePrompt(result, profile, inputs)} />

          {fixes.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-slate-900">Fix Kit: {fixes.length} things to do with these keywords</h2>
              <p className="mt-1 text-sm text-slate-600">
                Each one: why it matters with Google&rsquo;s own pages, click-by-click steps, and an AI prompt already filled with your business and your keywords.
              </p>
              <div className="mt-4"><FixKit items={fixes} tool="local-keyword-generator" /></div>
            </section>
          )}

          <ReportForm inputs={inputs} profile={profile} />

          <section className="rounded-2xl bg-slate-900 p-6 text-white">
            <h2 className="text-xl font-extrabold">Want your local search handled every month?</h2>
            <p className="mt-2 text-slate-300 text-sm">Our team can look at your website and Google Business Profile on a free call and show you what to fix first. No obligation.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={CAL} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('tool_cta_click', { tool: 'local-keyword-generator', cta: 'book_call' })} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-900 hover:bg-emerald-300">
                Book a free call <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <Link href="/tools/gbp-description-writer" onClick={() => trackEvent('tool_cta_click', { tool: 'local-keyword-generator', cta: 'gbp_description_writer' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">Write your description</Link>
              <Link href="/tools/gbp-post-writer" onClick={() => trackEvent('tool_cta_click', { tool: 'local-keyword-generator', cta: 'gbp_post_writer' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">Write your posts</Link>
              <Link href="/tools/gbp-checklist" onClick={() => trackEvent('tool_cta_click', { tool: 'local-keyword-generator', cta: 'gbp_checklist' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">Check your Business Profile</Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function GroupCard({ g }: { g: KeywordGroup }) {
  const [all, setAll] = useState(false);
  const shown = all ? g.items : g.items.slice(0, SHOW);
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold text-slate-900">{g.title} <span className="text-sm font-semibold text-slate-500">({g.items.length})</span></h2>
          <p className="mt-1 text-sm text-slate-600">{g.intro}</p>
        </div>
        <CopyButton text={g.items.map((k) => k.text).join('\n')} label="Copy this group" event={{ tool: 'local-keyword-generator', check: `group-${g.id}` }} />
      </div>
      <ul className="mt-3 flex flex-col divide-y divide-slate-100">
        {shown.map((k) => (
          <li key={k.text} className="py-2.5 flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-900 break-words">{k.text}</p>
              <p className="mt-1 flex flex-wrap gap-1.5">
                {k.use.map((u) => <span key={u} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{USE_LABELS[u]}</span>)}
              </p>
              {k.note && <p className="mt-1 text-xs text-amber-800">{k.note}</p>}
            </div>
            <CopyButton text={k.text} label="Copy" event={{ tool: 'local-keyword-generator', check: 'keyword' }} />
          </li>
        ))}
      </ul>
      {g.items.length > SHOW && (
        <button type="button" onClick={() => setAll(!all)} className="mt-3 text-sm font-semibold text-royal-blue hover:underline">
          {all ? 'Show fewer' : `Show all ${g.items.length}`}
        </button>
      )}
    </section>
  );
}

function MorePrompt({ prompt }: { prompt: string }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="inline-flex items-center gap-1.5 text-sm font-semibold text-royal-blue hover:underline">
        <Copy className="w-4 h-4" aria-hidden="true" /> {open ? 'Hide' : 'Get 40 more ideas, grouped and sorted, with ChatGPT, Claude or Gemini'}
      </button>
      {open && (
        <div className="mt-2">
          <div className="flex justify-end"><CopyButton text={prompt} event={{ tool: 'local-keyword-generator', check: 'more-ideas' }} /></div>
          <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-900 text-slate-100 text-xs leading-relaxed p-4">{prompt}</pre>
        </div>
      )}
    </section>
  );
}

function ReportForm({ inputs, profile }: { inputs: KwInputs; profile: KwProfile }) {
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
      const res = await fetch('/api/tools/local-keyword-generator/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // The settings and lists you typed; the keywords and the Fix Kit are rebuilt on the server.
        body: JSON.stringify({
          lang: inputs.lang,
          kind: inputs.kind,
          services: inputs.services,
          subs: inputs.subs,
          areas: inputs.areas,
          nearMe: inputs.nearMe,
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
      trackEvent('generate_lead', { form_name: 'tool_report', tool: 'local-keyword-generator' });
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
        <p className="font-bold text-emerald-800">Sent. Check your inbox (and the spam folder) for your keyword kit.</p>
      </section>
    );
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Mail className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Email me my keyword kit</h2>
      <p className="mt-1 text-sm text-slate-600">
        All the keyword ideas, where to use each one, and the Fix Kit in one email. {NOT_VOLUMES} To do this, the business details and lists you typed are sent to our server to build the email. Optional.
      </p>
      <form onSubmit={send} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input aria-label="Your name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className={input} />
        <input aria-label="Email" required type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={input} />
        <input aria-label="Mobile (optional)" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile (optional, 10 digits)" maxLength={16} autoComplete="tel" className={input} />
        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} aria-hidden="true" className="absolute -left-[9999px] w-px h-px opacity-0" />
        <div className="sm:col-span-3"><Turnstile onToken={setCaptcha} resetKey={captchaReset} /></div>
        <button type="submit" disabled={state === 'sending'} className="sm:col-span-3 rounded-xl bg-royal-blue px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
          {state === 'sending' ? 'Sending…' : 'Email me my keyword kit'}
        </button>
        {state === 'error' && <p role="alert" className="sm:col-span-3 text-sm text-red-700">{msg}</p>}
        <p className="sm:col-span-3 text-xs text-slate-500">
          We&rsquo;ll email your kit and our team may follow up once. No spam. See our <Link href="/privacy-policy" className="underline">privacy policy</Link>.
        </p>
      </form>
    </section>
  );
}
