'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Loader2, Sparkles, ArrowRight, Mail, Building2, ChevronDown, ExternalLink, Pencil, CalendarCheck, Info } from 'lucide-react';
import { trackEvent } from '../../../lib/analytics';
import { CopyButton } from '../../../components/tools/FixKit';
import { Turnstile } from '../../../components/tools/Turnstile';
import { BUSINESS_TYPES } from '../../../lib/tools/businessProfile';
import { GOALS, PLAN_COUNTRIES, countryOf } from '../../../lib/tools/lead-plan-data';
import type { AdCopy, PlanChannel, PlanResult } from '../../../lib/tools/lead-plan';

const CAL = 'https://cal.com/veloxisglobal/free-marketing-audit-call';
const input = 'w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-royal-blue focus:ring-2 focus:ring-blue-100 outline-none';

interface Form {
  url: string;
  businessType: string;
  businessName: string;
  about: string;
  offer: string;
  city: string;
  country: string;
  budget: string;
  goal: string;
}

export default function LeadPlanTool() {
  const [f, setF] = useState<Form>({ url: '', businessType: '', businessName: '', about: '', offer: '', city: '', country: 'in', budget: '', goal: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [needs, setNeeds] = useState<string[]>([]);
  const [result, setResult] = useState<PlanResult | null>(null);
  const [editing, setEditing] = useState(false);
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);
  const resultRef = useRef<HTMLDivElement>(null);
  const cur = countryOf(f.country);
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  // Shared links (?type=clinic&city=Pune&goal=whatsapp) only pre-fill the form.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const t = setTimeout(() => {
      setF((x) => ({
        ...x,
        businessType: BUSINESS_TYPES.some((b) => b.value === p.get('type')) ? String(p.get('type')) : x.businessType,
        city: (p.get('city') ?? x.city).slice(0, 60),
        goal: GOALS.some((g) => g.value === p.get('goal')) ? String(p.get('goal')) : x.goal,
      }));
    }, 0);
    return () => clearTimeout(t);
  }, []);

  async function run(e?: React.FormEvent) {
    e?.preventDefault();
    setLoading(true);
    setError('');
    setNeeds([]);
    try {
      const res = await fetch('/api/tools/lead-generation-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, budget: f.budget || '0', captcha }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.needs) setNeeds(data.needs);
        throw new Error(data.error || 'Something went wrong.');
      }
      const r = data as PlanResult;
      setResult(r);
      setEditing(false);
      // Keep what we read, so "Edit" and the emailed plan use the same business.
      setF((x) => ({
        ...x,
        businessName: r.profile.fromWebsite || x.businessName ? r.profile.name : x.businessName,
        about: r.profile.about || x.about,
        businessType: r.profile.type || x.businessType,
        city: r.profile.city || x.city,
      }));
      trackEvent('lead_plan_built', { goal: r.goal, tier: r.tier, country: r.country, business_type: r.profile.type || 'unknown', site_read: r.siteRead ? 'yes' : 'no' });
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    } catch (err) {
      setResult(null);
      setError((err as Error).message);
    } finally {
      setLoading(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  return (
    <div>
      <form onSubmit={run} className="flex flex-col gap-3" aria-label="Lead generation plan builder">
        <div>
          <label htmlFor="lp-url" className="text-sm font-semibold text-slate-800">Your website <span className="font-normal text-slate-500">(optional, we read it to understand your business)</span></label>
          <input id="lp-url" inputMode="url" value={f.url} onChange={set('url')} placeholder="e.g. yourbusiness.com" maxLength={300} className={`${input} mt-1`} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="lp-type" className="text-sm font-semibold text-slate-800">Business type</label>
            <select id="lp-type" value={f.businessType} onChange={set('businessType')} required={!f.url.trim()} className={`${input} mt-1 ${needs.includes('businessType') ? 'border-red-400' : ''}`}>
              <option value="">{f.url.trim() ? 'Detect from my website' : 'Choose your business type'}</option>
              {BUSINESS_TYPES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="lp-offer" className="text-sm font-semibold text-slate-800">Main product or service to promote</label>
            <input id="lp-offer" value={f.offer} onChange={set('offer')} placeholder="e.g. dental implants, home loans, kurtas" maxLength={60} className={`${input} mt-1`} />
          </div>
          <div>
            <label htmlFor="lp-city" className="text-sm font-semibold text-slate-800">City or area</label>
            <input id="lp-city" value={f.city} onChange={set('city')} required={!f.url.trim()} minLength={2} maxLength={60} placeholder={f.url.trim() ? 'Detect from my website, or type it' : 'e.g. Noida'} className={`${input} mt-1 ${needs.includes('city') ? 'border-red-400' : ''}`} />
          </div>
          <div>
            <label htmlFor="lp-country" className="text-sm font-semibold text-slate-800">Country</label>
            <select id="lp-country" value={f.country} onChange={set('country')} className={`${input} mt-1`}>
              {PLAN_COUNTRIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="lp-budget" className="text-sm font-semibold text-slate-800">Monthly ad budget ({cur.currency})</label>
            <input id="lp-budget" inputMode="numeric" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value.replace(/[^\d]/g, '').slice(0, 9) })} placeholder={`${cur.symbol}0 = free methods only`} className={`${input} mt-1`} />
            <label className="mt-1 inline-flex items-center gap-2 text-xs text-slate-600">
              <input type="checkbox" checked={f.budget === '0'} onChange={(e) => setF({ ...f, budget: e.target.checked ? '0' : '' })} />
              {cur.symbol}0: free methods only
            </label>
          </div>
          <div>
            <label htmlFor="lp-goal" className="text-sm font-semibold text-slate-800">Main goal</label>
            <select id="lp-goal" required value={f.goal} onChange={set('goal')} className={`${input} mt-1`}>
              <option value="">What do you want more of?</option>
              {GOALS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </div>
        </div>
        <details className="text-sm text-slate-600">
          <summary className="cursor-pointer font-semibold text-slate-700">Optional: business name and what you sell (if you have no website)</summary>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input aria-label="Business name" value={f.businessName} onChange={set('businessName')} placeholder="Business name" maxLength={100} className={input} />
            <input aria-label="What you sell" value={f.about} onChange={set('about')} placeholder="What you sell, in one line" maxLength={200} className={input} />
          </div>
        </details>
        <Turnstile onToken={setCaptcha} resetKey={captchaReset} />
        <button type="submit" disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-royal-blue px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
          {loading ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <Sparkles className="w-5 h-5" aria-hidden="true" />}
          {loading ? (f.url.trim() ? 'Reading your website…' : 'Building your plan…') : 'Build my plan'}
        </button>
        <p className="text-xs text-slate-500">Free, no sign-up. Rule-based plan with official sources; no guesses about your results.</p>
      </form>

      {error && (
        <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          <p className="font-semibold">{error}</p>
        </div>
      )}

      {result && (
        <div ref={resultRef} className="mt-10 flex flex-col gap-8 scroll-mt-24">
          {/* 1. The business, as we read it (owner rule: understand the business first) */}
          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <Building2 className="w-6 h-6 text-royal-blue shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Your business, as we understood it</p>
                <p className="mt-1 text-lg font-bold text-slate-900 break-words">{result.profile.name}</p>
                <p className="text-sm text-slate-700">
                  {result.profile.typeLabel}
                  {result.profile.typeSource === 'detected' ? ' (detected)' : ''} · {result.profile.city}, {result.countryLabel}
                </p>
                {result.profile.about && <p className="mt-2 text-sm text-slate-600 break-words">{result.profile.about}</p>}
                <p className="mt-2 text-sm text-slate-700"><strong>Promoting first:</strong> {result.offer} · <strong>Goal:</strong> more {result.goalShort} · <strong>Budget:</strong> {result.budgetLabel}</p>
                <p className="mt-2 text-xs text-slate-500">{result.siteNote}</p>
              </div>
              <button type="button" onClick={() => setEditing(!editing)} className="inline-flex items-center gap-1 text-sm font-semibold text-royal-blue hover:underline shrink-0">
                <Pencil className="w-4 h-4" aria-hidden="true" /> {editing ? 'Close' : 'Not right? Edit'}
              </button>
            </div>
            {editing && (
              <form className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3" onSubmit={run}>
                <input aria-label="Business name" value={f.businessName} onChange={set('businessName')} placeholder="Business name" maxLength={100} className={input} />
                <select aria-label="Business type" value={f.businessType} onChange={set('businessType')} className={input}>
                  <option value="">Business type</option>
                  {BUSINESS_TYPES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
                <input aria-label="City" value={f.city} onChange={set('city')} placeholder="City" maxLength={60} className={input} />
                <input aria-label="Main product or service" value={f.offer} onChange={set('offer')} placeholder="Main product or service" maxLength={60} className={input} />
                <input aria-label="What you sell" value={f.about} onChange={set('about')} placeholder="What you sell, in one line" maxLength={200} className={`${input} sm:col-span-2`} />
                <button type="submit" disabled={loading} className="sm:col-span-2 rounded-xl bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-700 disabled:opacity-60">
                  {loading ? 'Updating…' : 'Update my plan'}
                </button>
              </form>
            )}
          </section>

          {/* 2. Channel order */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-xl font-extrabold text-slate-900">Your channels, in order</h2>
            <p className="mt-1 text-sm text-slate-600">{result.tierLabel}. Free basics first, so every enquiry the ads bring gets a fast answer.</p>
            <ol className="mt-4 flex flex-col gap-2">
              {result.channels.map((c) => (
                <li key={c.id} className="flex items-start gap-3">
                  <span className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${c.paid ? 'bg-royal-blue text-white' : 'bg-emerald-100 text-emerald-800'}`}>{c.order}</span>
                  <span className="text-sm text-slate-800"><strong>{c.title.split(':')[0]}</strong>{c.paid ? ` · ${c.budget} a month` : ' · free'}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* 3. Budget split: our suggestion, never a benchmark */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-xl font-extrabold text-slate-900">Suggested starting budget split</h2>
            {result.split.length ? (
              <>
                <p className="mt-1 flex items-start gap-2 text-sm text-slate-600"><Info className="w-4 h-4 mt-0.5 shrink-0 text-amber-500" aria-hidden="true" />This is our starting suggestion for your budget, not an industry benchmark. After 2-3 weeks, move money to the channel that brings genuine leads at a lower cost, by your own numbers.</p>
                <ul className="mt-4 flex flex-col gap-3">
                  {result.split.map((s) => (
                    <li key={s.label}>
                      <div className="flex items-baseline justify-between gap-3 text-sm"><strong className="text-slate-900">{s.label}</strong><span className="font-bold text-slate-900 whitespace-nowrap">{s.percent}% · {s.amount}</span></div>
                      <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-royal-blue" style={{ width: `${s.percent}%` }} /></div>
                      <p className="mt-1 text-xs text-slate-500">{s.note}</p>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-slate-500">Ad spend is paid by you directly to Meta or Google. Each platform also has its own minimum budgets; check them in the official links below.</p>
              </>
            ) : (
              <p className="mt-1 text-sm text-slate-600">No ad budget, so your plan uses free channels only. When they bring enquiries you can answer, add a small paid test on one channel; the ad copy drafts below are ready for it.</p>
            )}
          </section>

          {/* 4. 30-day plan */}
          <section>
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><CalendarCheck className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Your 30-day plan</h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {result.weeks.map((wk) => (
                <div key={wk.week} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="font-bold text-slate-900">{wk.title}</h3>
                  <ul className="mt-2 flex flex-col gap-1.5 list-disc pl-5 text-sm text-slate-700">{wk.actions.map((a) => <li key={a}>{a}</li>)}</ul>
                </div>
              ))}
            </div>
          </section>

          {/* 5. Ad copy */}
          <section>
            <h2 className="text-xl font-extrabold text-slate-900">Ad copy drafts</h2>
            <p className="mt-1 text-sm text-slate-600">Built from your details. Replace anything in [brackets] with real facts, and never add a claim you cannot prove.</p>
            <div className="mt-4 flex flex-col gap-4">{result.adCopy.map((a) => <AdCopyBlock key={a.channel} a={a} />)}</div>
          </section>

          {/* 6. Email me the plan = CRM lead */}
          <ReportForm f={f} result={result} />

          {/* 7. Fix Kit per channel */}
          <section>
            <h2 className="text-xl font-extrabold text-slate-900">Set-up kit: each channel, step by step</h2>
            <p className="mt-1 text-sm text-slate-600">For every channel: what it is and why (with official sources), click-by-click steps, and an AI prompt already filled with your business, city, budget and goal.</p>
            <ul className="mt-4 flex flex-col gap-3">
              {result.channels.map((c, i) => <ChannelRow key={c.id} c={c} defaultOpen={i === 0} />)}
            </ul>
          </section>

          {/* 8. Soft CTA */}
          <section className="rounded-2xl bg-slate-900 p-6 text-white">
            <h2 className="text-xl font-extrabold">Want our team to set this up with you?</h2>
            <p className="mt-2 text-slate-300 text-sm">We set up Google, Meta ads, landing pages and WhatsApp follow-up for businesses like yours. Month-to-month, and you own your ad accounts. We start with a free look at your marketing.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={CAL} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('tool_cta_click', { tool: 'lead-generation-plan', cta: 'book_call' })} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-900 hover:bg-emerald-300">
                Book a free audit call <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <Link href="/free-audit" onClick={() => trackEvent('tool_cta_click', { tool: 'lead-generation-plan', cta: 'free_audit' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">
                Get a free audit
              </Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function AdCopyBlock({ a }: { a: AdCopy }) {
  const all = a.kind === 'meta'
    ? a.drafts.map((d, i) => `Draft ${i + 1}\nPrimary text: ${d.primaryText}\nHeadline: ${d.headline}\nButton: ${d.cta}`).join('\n\n')
    : `Headlines:\n${a.headlines.join('\n')}\n\nDescriptions:\n${a.descriptions.join('\n')}\n\nKeywords:\n${a.keywords.join('\n')}`;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-bold text-slate-900">{a.title}</h3>
        <CopyButton text={all} label="Copy all" event={{ tool: 'lead-generation-plan', item: `adcopy-${a.channel}` }} />
      </div>
      {a.kind === 'meta' ? (
        <div className="mt-3 grid grid-cols-1 gap-3">
          {a.drafts.map((d, i) => (
            <div key={i} className="rounded-xl bg-slate-50 p-4 text-sm">
              <p className="text-slate-800 break-words">{d.primaryText}</p>
              <p className="mt-2 font-bold text-slate-900 break-words">{d.headline}</p>
              <p className="mt-1 inline-block rounded-md bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">{d.cta}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Headlines (max 30 characters)</p>
            <ul className="mt-1 flex flex-col gap-1">{a.headlines.map((h) => <li key={h} className="flex justify-between gap-2"><span>{h}</span><span className="text-xs text-slate-400">{h.length}</span></li>)}</ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Descriptions (max 90 characters)</p>
            <ul className="mt-1 flex flex-col gap-2">{a.descriptions.map((d) => <li key={d}>{d} <span className="text-xs text-slate-400">({d.length})</span></li>)}</ul>
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-slate-500">Starting keywords (phrase match)</p>
            <p className="mt-1 text-slate-700 break-words">{a.keywords.join(', ')}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function ChannelRow({ c, defaultOpen }: { c: PlanChannel; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = `channel-${c.id}`;
  return (
    <li className={`rounded-2xl border bg-white ${c.paid ? 'border-blue-200' : 'border-emerald-200'}`}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="w-full flex items-center gap-3 text-left p-4 sm:p-5">
        <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${c.paid ? 'bg-royal-blue text-white' : 'bg-emerald-100 text-emerald-800'}`}>{c.order}</span>
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-slate-900">{c.title}</span>
          <span className="block text-sm text-slate-600 mt-0.5">{c.paid ? `Paid · ${c.budget} a month` : 'Free'}</span>
        </span>
        <ChevronDown className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div id={id} className="px-4 sm:px-5 pb-5 flex flex-col gap-5 border-t border-slate-100 pt-4">
          <section>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">1. What it is and why</h4>
            <p className="mt-2 text-sm text-slate-800 leading-relaxed">{c.what}</p>
            <p className="mt-2 text-sm text-slate-700 leading-relaxed">{c.why}</p>
            <ul className="mt-2 flex flex-col gap-1">
              {c.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-royal-blue font-semibold hover:underline">
                    {s.label} <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">2. How to set it up</h4>
            <ol className="mt-2 flex flex-col gap-2 list-decimal pl-5 text-sm text-slate-800 leading-relaxed">
              {c.steps.map((s, i) => <li key={i} className="break-words">{s}</li>)}
            </ol>
          </section>
          <section>
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">3. AI prompt (works in ChatGPT, Claude, Gemini)</h4>
              <CopyButton text={c.prompt} event={{ tool: 'lead-generation-plan', check: c.id }} />
            </div>
            <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-900 text-slate-100 text-xs leading-relaxed p-4">{c.prompt}</pre>
            <p className="mt-2 text-xs text-slate-500">Pre-filled with your business, city, budget and goal. Paste it into any AI chat and answer its questions first.</p>
          </section>
        </div>
      )}
    </li>
  );
}

function ReportForm({ f, result }: { f: Form; result: PlanResult }) {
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
      const res = await fetch('/api/tools/lead-generation-plan/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...f,
          budget: f.budget || '0',
          name,
          email,
          phone: phone.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''),
          captcha,
          company_website: honey,
          _elapsed: Date.now() - opened.current,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not send the plan.');
      setState('sent');
      trackEvent('generate_lead', { form_name: 'tool_report', tool: 'lead-generation-plan', goal: result.goal, tier: result.tier });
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
        <p className="font-bold text-emerald-800">Sent. Check your inbox (and the spam folder) for your plan as a PDF.</p>
      </section>
    );
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Mail className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Email me the full plan (PDF)</h2>
      <p className="mt-1 text-sm text-slate-600">Channel order, budget split, the 30-day plan, ad copy drafts, every set-up step with its official source and all AI prompts, in one file to print or share.</p>
      <form onSubmit={send} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input aria-label="Your name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className={input} />
        <input aria-label="Email" required type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={input} />
        <input aria-label="Mobile (optional)" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile (optional, 10 digits)" maxLength={16} autoComplete="tel" className={input} />
        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} aria-hidden="true" className="absolute -left-[9999px] w-px h-px opacity-0" />
        <div className="sm:col-span-3"><Turnstile onToken={setCaptcha} resetKey={captchaReset} /></div>
        <button type="submit" disabled={state === 'sending'} className="sm:col-span-3 rounded-xl bg-royal-blue px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
          {state === 'sending' ? 'Preparing your plan…' : 'Email me the full plan'}
        </button>
        {state === 'error' && <p role="alert" className="sm:col-span-3 text-sm text-red-700">{msg}</p>}
        <p className="sm:col-span-3 text-xs text-slate-500">
          We’ll email the plan and our team may follow up once. No spam. See our <Link href="/privacy-policy" className="underline">privacy policy</Link>.
        </p>
      </form>
    </section>
  );
}
