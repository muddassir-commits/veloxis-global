'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Building2, ListChecks, Loader2, Globe, Mail, ArrowRight, CheckCircle2, XCircle, HelpCircle, MinusCircle, Scale, Gauge } from 'lucide-react';
import { trackEvent } from '../../../lib/analytics';
import { FixKit } from '../../../components/tools/FixKit';
import { Turnstile } from '../../../components/tools/Turnstile';
import { BUSINESS_TYPES, type BusinessProfile } from '../../../lib/tools/businessProfile';
import { GROUPS, ITEMS, type Answer, type Answers } from '../../../lib/tools/gbp-score-data';
import { buildFixKit, checkNap, scoreGbp, type GbpProfile, type GbpResult, type NapResult, type ProfileNap } from '../../../lib/tools/gbp-score';

const input = 'w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-royal-blue focus:ring-2 focus:ring-blue-100 outline-none';
const label = 'text-sm font-semibold text-slate-800';
const TOOL = 'gbp-checklist';
const EMPTY: GbpProfile = { businessName: '', businessType: '', about: '', city: '', phone: '', website: '' };

const CHOICES: { v: Answer; text: string; on: string }[] = [
  { v: 'yes', text: 'Yes', on: 'bg-emerald-600 border-emerald-600 text-white' },
  { v: 'no', text: 'No', on: 'bg-red-600 border-red-600 text-white' },
  { v: 'unsure', text: 'Not sure', on: 'bg-amber-500 border-amber-500 text-white' },
];
const STATUS_ICON = {
  pass: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-label="Yes" />,
  fail: <XCircle className="w-4 h-4 text-red-600 shrink-0" aria-label="No" />,
  warn: <HelpCircle className="w-4 h-4 text-amber-500 shrink-0" aria-label="Not sure" />,
  na: <MinusCircle className="w-4 h-4 text-slate-400 shrink-0" aria-label="Does not apply" />,
};

export default function GbpTool() {
  const [profile, setProfile] = useState<GbpProfile>(EMPTY);
  const [read, setRead] = useState<BusinessProfile | null>(null);
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);

  const [answers, setAnswers] = useState<Answers>({});
  const [google, setGoogle] = useState<ProfileNap>({ name: '', phone: '', city: '' });
  const [result, setResult] = useState<GbpResult | null>(null);
  const [runId, setRunId] = useState(0);
  const resultRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof GbpProfile>(k: K, v: GbpProfile[K]) => setProfile((p) => ({ ...p, [k]: v }));
  const answered = ITEMS.filter((i) => answers[i.id]).length;

  async function readWebsite() {
    if (!profile.website.trim()) {
      setReadError('Enter your website address first, or fill in the details below.');
      return;
    }
    setReading(true);
    setReadError('');
    try {
      const res = await fetch('/api/tools/gbp-checklist/profile', {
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
        website: data.website || old.website,
        businessName: old.businessName || (p.fromWebsite ? p.name : ''),
        businessType: old.businessType || p.type,
        about: old.about || p.about,
        city: old.city || p.city,
        phone: old.phone || p.phones[0] || '',
      }));
    } catch (e) {
      setReadError((e as Error).message);
    } finally {
      setReading(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  // NAP check: website (what we read, else what they typed above) vs what they type from Google.
  const site = useMemo(
    () => ({
      name: read?.fromWebsite ? read.name : profile.businessName,
      phones: read?.fromWebsite ? read.phones : profile.phone ? [profile.phone] : [],
      city: read?.fromWebsite && read.city ? read.city : profile.city,
    }),
    [read, profile.businessName, profile.phone, profile.city],
  );
  const napUsed = Boolean(google.name.trim() || google.phone.trim() || google.city.trim());

  function run() {
    const nap: NapResult | null = napUsed ? checkNap(site, google, [profile.city]) : null;
    const r = scoreGbp(answers, nap);
    setResult(r);
    setRunId((n) => n + 1);
    trackEvent('gbp_score_run', { score: r.score, no: r.counts.fail, unsure: r.counts.warn, answered, nap: nap ? 'yes' : 'no', business_type: profile.businessType || 'unknown' });
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  const date = useMemo(() => new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }), []);
  const fixes = useMemo(() => (result ? buildFixKit(result, profile, date) : []), [result, profile, date]);

  return (
    <div className="flex flex-col gap-8">
      {/* Step 1: the business */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Building2 className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 1: Your business</h2>
        <p className="mt-1 text-sm text-slate-600">So the fixes and AI prompts fit you, and so we can compare your website with your profile.</p>

        <div className="mt-4 flex flex-col gap-2">
          <label htmlFor="gbp-site" className={label}>Your website (optional)</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input id="gbp-site" type="text" inputMode="url" autoComplete="url" value={profile.website} onChange={(e) => set('website', e.target.value)} placeholder="yourbusiness.in" maxLength={300} className={`${input} flex-1`} />
            <button type="button" onClick={readWebsite} disabled={reading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-700 disabled:opacity-60">
              {reading ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <Globe className="w-5 h-5" aria-hidden="true" />}
              {reading ? 'Reading…' : 'Read my website'}
            </button>
          </div>
          <Turnstile onToken={setCaptcha} resetKey={captchaReset} />
          {readError && <p role="alert" className="text-sm text-amber-700">{readError}</p>}
          {read?.fromWebsite && (
            <p className="text-sm text-slate-600 rounded-xl bg-slate-50 border border-slate-200 p-3">
              <strong className="text-slate-900">We read:</strong> {read.name} · {read.typeLabel || 'type not clear'} · {read.city || 'city not found'} · {read.phones.length ? `phone ${read.phones.join(', ')}` : 'no mobile number found'}
              {read.typeSource === 'detected' && read.typeReason ? ` (${read.typeReason})` : ''}. Correct anything below.
            </p>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input aria-label="Business name" value={profile.businessName} onChange={(e) => set('businessName', e.target.value)} placeholder="Business name (as on your signboard)" maxLength={100} className={input} />
          <select aria-label="Business type" value={profile.businessType} onChange={(e) => set('businessType', e.target.value)} className={input}>
            <option value="">Business type</option>
            {BUSINESS_TYPES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
          </select>
          <input aria-label="Your city" value={profile.city} onChange={(e) => set('city', e.target.value)} placeholder="Your city, e.g. Pune" maxLength={60} className={input} />
          <input aria-label="Business phone" type="tel" value={profile.phone} onChange={(e) => set('phone', e.target.value)} placeholder="Business phone (optional)" maxLength={16} className={input} />
          <input aria-label="What you sell" value={profile.about} onChange={(e) => set('about', e.target.value)} placeholder="What you offer, in one line (optional)" maxLength={200} className={`${input} sm:col-span-2`} />
        </div>
      </section>

      {/* Step 2: the checklist */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><ListChecks className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 2: Check your profile</h2>
        <p className="mt-1 text-sm text-slate-600">
          Open your profile in another tab (search &ldquo;my business&rdquo; on Google while signed in, or open it in the Google Maps app) and answer each question.
          &ldquo;Not sure&rdquo; is fine: it shows up as something to check. We cannot read your profile ourselves, so the score is only as true as your answers.
        </p>
        <div className="mt-5 flex flex-col gap-6">
          {GROUPS.map((g) => (
            <fieldset key={g.id} className="flex flex-col gap-3">
              <legend className="text-sm font-bold uppercase tracking-wider text-slate-500">{g.label}</legend>
              {ITEMS.filter((i) => i.group === g.id).map((it) => {
                const a = answers[it.id];
                return (
                  <div key={it.id} className="rounded-xl border border-slate-200 p-4">
                    <p className="font-semibold text-slate-900">{it.q} <span className="text-xs font-normal text-slate-500">({it.weight} pts)</span></p>
                    <p className="mt-1 text-xs text-slate-500">{it.how}</p>
                    <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={it.q}>
                      {CHOICES.map((c) => (
                        <button key={c.v} type="button" role="radio" aria-checked={a === c.v} onClick={() => setAnswers((x) => ({ ...x, [it.id]: c.v }))} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${a === c.v ? c.on : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                          {c.text}
                        </button>
                      ))}
                      {it.na && (
                        <button type="button" role="radio" aria-checked={a === 'na'} onClick={() => setAnswers((x) => ({ ...x, [it.id]: 'na' }))} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${a === 'na' ? 'bg-slate-600 border-slate-600 text-white' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
                          {it.na}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </fieldset>
          ))}
        </div>
      </section>

      {/* Step 3: NAP check */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Scale className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 3 (optional): NAP check</h2>
        <p className="mt-1 text-sm text-slate-600">
          Type the name, phone and city exactly as they show on your Google profile. We compare them with {read?.fromWebsite ? 'what we read on your website' : 'the details in Step 1 (read your website first for a real comparison)'}.
        </p>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input aria-label="Name on your Google profile" value={google.name} onChange={(e) => setGoogle({ ...google, name: e.target.value })} placeholder="Name on Google" maxLength={120} className={input} />
          <input aria-label="Phone on your Google profile" type="tel" value={google.phone} onChange={(e) => setGoogle({ ...google, phone: e.target.value })} placeholder="Phone on Google" maxLength={16} className={input} />
          <input aria-label="City on your Google profile" value={google.city} onChange={(e) => setGoogle({ ...google, city: e.target.value })} placeholder="City on Google" maxLength={60} className={input} />
        </div>
      </section>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <button type="button" onClick={run} className="inline-flex items-center justify-center gap-2 rounded-xl bg-royal-blue px-6 py-3 font-bold text-white hover:bg-blue-700">
          <Gauge className="w-5 h-5" aria-hidden="true" /> Get my score
        </button>
        <span className="text-sm text-slate-500">{answered} of {ITEMS.length} answered{answered < ITEMS.length ? '. Unanswered items count as “Not sure”.' : '.'}</span>
      </div>

      {result && (
        <div ref={resultRef} className="flex flex-col gap-8 scroll-mt-24">
          <Results key={runId} result={result} />

          {fixes.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-slate-900">Fix Kit: {fixes.length} item{fixes.length > 1 ? 's' : ''} to fix, biggest first</h2>
              <p className="mt-1 text-sm text-slate-600">
                Each one: what is wrong and why (with Google&rsquo;s own help page), click-by-click steps inside your profile, and a detailed AI prompt filled with your business details.
                For reviews, try our free <Link href="/tools/google-review-link" className="text-royal-blue font-semibold underline">Google Review Link and QR</Link> and <Link href="/tools/review-reply-writer" className="text-royal-blue font-semibold underline">Review Reply Writer</Link>.
              </p>
              <div className="mt-4">
                <FixKit items={fixes} tool={TOOL} />
              </div>
            </section>
          )}

          <ReportForm answers={answers} profile={profile} site={napUsed ? site : null} google={napUsed ? google : null} score={result.score} />

          <section className="rounded-2xl bg-slate-900 p-6 text-white">
            <h2 className="text-xl font-extrabold">Want this done for you every month?</h2>
            <p className="mt-2 text-slate-300 text-sm">Photos, posts, review replies and profile fixes, kept up every month. Our team can look at your profile and website with you on a free call and show you what to fix first. No obligation.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href="https://cal.com/veloxisglobal/free-marketing-audit-call" target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('tool_cta_click', { tool: TOOL, cta: 'book_call' })} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-900 hover:bg-emerald-300">
                Book a free audit call <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <Link href="/free-audit" onClick={() => trackEvent('tool_cta_click', { tool: TOOL, cta: 'free_audit' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">
                Ask for a free audit
              </Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function Results({ result }: { result: GbpResult }) {
  const color = result.score >= 80 ? 'text-emerald-600' : result.score >= 50 ? 'text-amber-600' : 'text-red-600';
  const top = result.fixesOrder.slice(0, 5);
  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-end gap-4">
          <p className={`text-6xl font-extrabold ${color}`}>{result.score}<span className="text-2xl text-slate-400">/100</span></p>
          <p className="text-sm text-slate-600 pb-2">
            {result.counts.pass} yes · {result.counts.fail} no · {result.counts.warn} not sure · {result.counts.na} not applicable
          </p>
        </div>
        <p className="mt-2 text-xs text-slate-500">Our own weighting of Google&rsquo;s guidelines, based on your answers. It is not a Google score and does not predict your ranking.</p>

        {top.length > 0 && (
          <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 p-4">
            <h3 className="font-bold text-slate-900">Fix these first</h3>
            <ol className="mt-2 list-decimal pl-5 text-sm text-slate-700 flex flex-col gap-1">
              {top.map((t) => <li key={t.item.id}>{t.item.q} <span className="text-slate-500">({t.status === 'fail' ? 'No' : 'Not sure'}, {t.item.weight} pts)</span></li>)}
            </ol>
          </div>
        )}

        {result.nap && (
          <div className="mt-5">
            <h3 className="font-bold text-slate-900">NAP check: website vs Google</h3>
            <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                  <tr><th className="px-3 py-2">Field</th><th className="px-3 py-2">Website</th><th className="px-3 py-2">Google</th><th className="px-3 py-2">Result</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.nap.rows.map((r) => (
                    <tr key={r.field} className="align-top">
                      <td className="px-3 py-2 font-semibold text-slate-900">{r.field}</td>
                      <td className="px-3 py-2 text-slate-700 break-words">{r.site}</td>
                      <td className="px-3 py-2 text-slate-700 break-words">{r.google}</td>
                      <td className="px-3 py-2">
                        <span className={`font-bold ${r.status === 'match' ? 'text-emerald-700' : r.status === 'mismatch' ? 'text-red-700' : 'text-slate-500'}`}>{r.status === 'match' ? 'Match' : r.status === 'mismatch' ? 'Different' : 'Not checked'}</span>
                        <span className="block text-xs text-slate-500">{r.note}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {result.nap.nameWords.length > 0 && (
              <p className="mt-2 text-sm text-red-700">Words in your Google name that look added: {result.nap.nameWords.map((w) => `“${w}”`).join(', ')}. Google&rsquo;s guidelines do not allow extra words in the business name.</p>
            )}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-xl font-extrabold text-slate-900">Your results by group</h2>
        <div className="mt-4 flex flex-col gap-5">
          {result.groups.map((g) => (
            <div key={g.id}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-bold text-slate-900">{g.label}</span>
                <span className="text-slate-600">{g.got}/{g.max} pts</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-slate-100 overflow-hidden" aria-hidden="true">
                <div className="h-full bg-royal-blue" style={{ width: `${g.max ? Math.round((g.got / g.max) * 100) : 100}%` }} />
              </div>
              <ul className="mt-2 flex flex-col gap-1">
                {g.items.map((r) => (
                  <li key={r.item.id} className="flex items-start gap-2 text-sm text-slate-700">
                    {STATUS_ICON[r.status]}
                    <span>{r.item.q}{r.note ? <span className="block text-xs text-red-700">{r.note}</span> : null}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function ReportForm({ answers, profile, site, google, score }: { answers: Answers; profile: GbpProfile; site: { name: string; phones: string[]; city: string } | null; google: ProfileNap | null; score: number }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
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
      const res = await fetch('/api/tools/gbp-checklist/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers,
          ...profile,
          site,
          google,
          name,
          email,
          mobile: mobile.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''),
          captcha,
          company_website: honey,
          _elapsed: Date.now() - opened.current,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not send the report.');
      setState('sent');
      trackEvent('generate_lead', { form_name: 'tool_report', tool: TOOL, score });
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
        <p className="font-bold text-emerald-800">Sent. Check your inbox (and the spam folder) for the PDF report.</p>
      </section>
    );
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Mail className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Email me the report (PDF)</h2>
      <p className="mt-1 text-sm text-slate-600">Your score, every answer, the NAP check and the full Fix Kit with AI prompts in one PDF, to share with your team. Optional.</p>
      <form onSubmit={send} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input aria-label="Your name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className={input} />
        <input aria-label="Email" required type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={input} />
        <input aria-label="Mobile (optional)" type="tel" inputMode="numeric" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Mobile (optional, 10 digits)" maxLength={16} autoComplete="tel" className={input} />
        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} aria-hidden="true" className="absolute -left-[9999px] w-px h-px opacity-0" />
        <div className="sm:col-span-3"><Turnstile onToken={setCaptcha} resetKey={captchaReset} /></div>
        <button type="submit" disabled={state === 'sending'} className="sm:col-span-3 rounded-xl bg-royal-blue px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
          {state === 'sending' ? 'Sending…' : 'Email me the report'}
        </button>
        {state === 'error' && <p role="alert" className="sm:col-span-3 text-sm text-red-700">{msg}</p>}
        <p className="sm:col-span-3 text-xs text-slate-500">
          We&rsquo;ll email the report and our team may follow up once. No spam. See our <Link href="/privacy-policy" className="underline">privacy policy</Link>.
        </p>
      </form>
    </section>
  );
}
