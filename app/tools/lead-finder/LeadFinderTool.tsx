'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Loader2, Search, ArrowRight, Mail, Building2, Phone, Globe, AtSign, MapPin, ChevronDown, ExternalLink, Pencil } from 'lucide-react';
import { trackEvent } from '../../../lib/analytics';
import { CopyButton } from '../../../components/tools/FixKit';
import { Turnstile } from '../../../components/tools/Turnstile';
import { BUSINESS_TYPES } from '../../../lib/tools/businessProfile';
import type { FinderResult, OutreachItem } from '../../../lib/tools/lead-finder';
import { CATEGORIES, COUNTRIES } from '../../../lib/tools/lead-finder-data';

const CATEGORY_OPTIONS = CATEGORIES.map((c) => [c.value, c.label] as const);
const COUNTRY_OPTIONS = COUNTRIES.map((c) => [c.value, c.label] as const);

const input = 'w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-royal-blue focus:ring-2 focus:ring-blue-100 outline-none';

interface Mine {
  website: string;
  businessName: string;
  about: string;
  businessType: string;
  myCity: string;
}

export default function LeadFinderTool() {
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('in');
  const [mine, setMine] = useState<Mine>({ website: '', businessName: '', about: '', businessType: '', myCity: '' });
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<FinderResult | null>(null);
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);
  const resultRef = useRef<HTMLDivElement>(null);

  // Shared links (?type=dentist&city=Pune) only pre-fill the form; the visitor still presses the button.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const t = setTimeout(() => {
      const type = p.get('type');
      if (type && CATEGORY_OPTIONS.some(([v]) => v === type)) setCategory(type);
      const c = p.get('city');
      if (c) setCity(c.slice(0, 80));
    }, 0);
    return () => clearTimeout(t);
  }, []);

  async function run(e?: React.FormEvent) {
    e?.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/tools/lead-finder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, city, country, ...mine, captcha }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      setResult(data);
      setEditing(false);
      if (data.profile) {
        setMine((m) => ({
          ...m,
          businessName: data.profile.name || m.businessName,
          about: data.profile.about || m.about,
          businessType: data.profile.type || m.businessType,
          myCity: data.profile.city || m.myCity,
        }));
      }
      trackEvent('lead_finder_run', { category, country: country || 'any', total: data.total, with_phone: data.counts.phone });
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
      <form onSubmit={run} className="flex flex-col gap-3" aria-label="Lead finder">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="lf-type" className="text-sm font-semibold text-slate-800">Business type to find</label>
            <select id="lf-type" required value={category} onChange={(e) => setCategory(e.target.value)} className={`${input} mt-1`}>
              <option value="">Choose a business type</option>
              {CATEGORY_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="lf-city" className="text-sm font-semibold text-slate-800">City or area</label>
            <input id="lf-city" required minLength={2} maxLength={80} value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Noida or Koramangala, Bengaluru" className={`${input} mt-1`} />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
          <div>
            <label htmlFor="lf-country" className="text-sm font-semibold text-slate-800">Country</label>
            <select id="lf-country" value={country} onChange={(e) => setCountry(e.target.value)} className={`${input} mt-1`}>
              {COUNTRY_OPTIONS.map(([v, l]) => <option key={v || 'any'} value={v}>{l}</option>)}
            </select>
          </div>
          <button type="submit" disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-royal-blue px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
            {loading ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <Search className="w-5 h-5" aria-hidden="true" />}
            {loading ? 'Searching the map…' : 'Find businesses'}
          </button>
        </div>
        <details className="text-sm text-slate-600">
          <summary className="cursor-pointer font-semibold text-slate-700">Optional: tell us about your own business (for better outreach messages)</summary>
          <p className="mt-2">We read your website to understand what you sell, so the Outreach Kit prompts fit your offer. Or just type it.</p>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input aria-label="Your website" inputMode="url" value={mine.website} onChange={(e) => setMine({ ...mine, website: e.target.value })} placeholder="Your website (optional)" maxLength={200} className={input} />
            <input aria-label="What you sell" value={mine.about} onChange={(e) => setMine({ ...mine, about: e.target.value })} placeholder="What you sell, in one line" maxLength={200} className={input} />
          </div>
        </details>
        <Turnstile onToken={setCaptcha} resetKey={captchaReset} />
        <p className="text-xs text-slate-500">Free, no sign-up. Uses open map data from OpenStreetMap. Takes 5-30 seconds.</p>
      </form>

      {error && (
        <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          <p className="font-semibold">{error}</p>
        </div>
      )}

      {result && (
        <div ref={resultRef} className="mt-10 flex flex-col gap-8 scroll-mt-24">
          {/* 1. Your business, as we read it (owner rule: understand the business first) */}
          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <Building2 className="w-6 h-6 text-royal-blue shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Your business, as we read it</p>
                {result.profile ? (
                  <>
                    <p className="mt-1 text-lg font-bold text-slate-900 break-words">{result.profile.name}</p>
                    <p className="text-sm text-slate-700">{result.profile.typeLabel || 'Business type not clear'}{result.profile.city ? ` · ${result.profile.city}` : ''}</p>
                    {result.profile.about && <p className="mt-2 text-sm text-slate-600 break-words">{result.profile.about}</p>}
                  </>
                ) : (
                  <p className="mt-1 text-sm text-slate-700">Not given. Add what you sell so the outreach prompts below fit your offer.</p>
                )}
              </div>
              <button type="button" onClick={() => setEditing(!editing)} className="inline-flex items-center gap-1 text-sm font-semibold text-royal-blue hover:underline shrink-0">
                <Pencil className="w-4 h-4" aria-hidden="true" /> {editing ? 'Close' : result.profile ? 'Not right? Edit' : 'Add'}
              </button>
            </div>
            {editing && (
              <form className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3" onSubmit={run}>
                <input aria-label="Your business name" value={mine.businessName} onChange={(e) => setMine({ ...mine, businessName: e.target.value })} placeholder="Your business name" maxLength={100} className={input} />
                <select aria-label="Your business type" value={mine.businessType} onChange={(e) => setMine({ ...mine, businessType: e.target.value })} className={input}>
                  <option value="">Your business type</option>
                  {BUSINESS_TYPES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
                <input aria-label="Your city" value={mine.myCity} onChange={(e) => setMine({ ...mine, myCity: e.target.value })} placeholder="Your city" maxLength={60} className={input} />
                <input aria-label="What you sell" value={mine.about} onChange={(e) => setMine({ ...mine, about: e.target.value })} placeholder="What you sell, in one line" maxLength={200} className={input} />
                <button type="submit" disabled={loading} className="sm:col-span-2 rounded-xl bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-700 disabled:opacity-60">
                  {loading ? 'Updating…' : 'Update the Outreach Kit'}
                </button>
              </form>
            )}
          </section>

          {/* 2. Counts: exactly what the map has, nothing padded */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-sm text-slate-600">{result.categoryLabel} in <strong className="text-slate-900">{result.place}</strong></p>
            <p className="mt-1 text-5xl font-extrabold text-slate-900">{result.total}<span className="text-xl text-slate-500 font-bold"> businesses found</span></p>
            <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <Stat icon={<Phone className="w-4 h-4" />} label="with phone" n={result.counts.phone} />
              <Stat icon={<Globe className="w-4 h-4" />} label="with website" n={result.counts.website} />
              <Stat icon={<AtSign className="w-4 h-4" />} label="with email" n={result.counts.email} />
              <Stat icon={<MapPin className="w-4 h-4" />} label="no website listed" n={result.counts.noWebsite} />
            </dl>
            {result.total === 0 && <p className="mt-4 text-sm text-amber-700 font-semibold">The map has no {result.categoryLabel.toLowerCase()} listed here yet. Try the nearest bigger city, or a related business type.</p>}
            {result.total > 0 && result.counts.phone < result.total / 3 && (
              <p className="mt-4 text-sm text-slate-600">Many listings have no phone on the map. That is normal for open map data in smaller cities: use the name and map link to find the number on Google Maps.</p>
            )}
            {result.capped && <p className="mt-2 text-sm text-slate-600">The list stops at 500. Search a smaller area (a sector or locality) to see the rest.</p>}
          </section>

          {/* 3. Preview table */}
          {result.total > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-slate-900">
                {result.total > result.preview.length ? `First ${result.preview.length} of ${result.total}` : `All ${result.total}`} (phone and website first)
              </h2>
              <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-slate-600">
                    <tr><th className="p-3 font-semibold">Business</th><th className="p-3 font-semibold">Phone</th><th className="p-3 font-semibold">Website</th><th className="p-3 font-semibold hidden md:table-cell">Address</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.preview.map((b) => (
                      <tr key={b.mapUrl} className="align-top">
                        <td className="p-3">
                          <a href={b.mapUrl} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-slate-900 hover:text-royal-blue break-words">{b.name}</a>
                          {b.email && <p className="text-xs text-slate-500 break-all">{b.email}</p>}
                        </td>
                        <td className="p-3 whitespace-nowrap">{b.phone ? <a href={`tel:${b.phone.replace(/\s/g, '')}`} className="text-royal-blue">{b.phone}</a> : <span className="text-slate-400">-</span>}</td>
                        <td className="p-3 max-w-[180px]">{b.website ? <a href={b.website} target="_blank" rel="noopener noreferrer nofollow" className="text-royal-blue break-all">{b.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</a> : b.social ? <a href={b.social} target="_blank" rel="noopener noreferrer nofollow" className="text-slate-500 underline text-xs">social / listing only</a> : <span className="text-slate-400">none listed</span>}</td>
                        <td className="p-3 text-slate-600 hidden md:table-cell">{b.address || <span className="text-slate-400">-</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">Data © OpenStreetMap contributors</a>, ODbL 1.0. Volunteers keep this map up to date: check each business on Google Maps before you contact it.
              </p>
            </section>
          )}

          {/* 4. Email me the full list = CRM lead */}
          {result.total > 0 && <ReportForm category={category} city={city} country={country} mine={mine} result={result} />}

          {/* 5. Outreach Kit */}
          {result.outreach.length > 0 && result.total > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-slate-900">Outreach Kit: turn this list into conversations</h2>
              <p className="mt-1 text-sm text-slate-600">Each step: what matters and why (with the official rules), click-by-click steps, and an AI prompt already filled with your search and your business.</p>
              <ul className="mt-4 flex flex-col gap-3">
                {result.outreach.map((item, i) => <OutreachRow key={item.id} item={item} defaultOpen={i === 0} />)}
              </ul>
            </section>
          )}

          {/* 6. Soft CTA */}
          <section className="rounded-2xl bg-slate-900 p-6 text-white">
            <h2 className="text-xl font-extrabold">Would rather have customers come to you?</h2>
            <p className="mt-2 text-slate-300 text-sm">We set up Google, Meta ads and WhatsApp follow-up so enquiries come in on their own. We’ll start with a free check of your website and leads.</p>
            <Link href="/free-audit" onClick={() => trackEvent('tool_cta_click', { tool: 'lead-finder', cta: 'free_audit' })} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-900 hover:bg-emerald-300">
              Get a free audit <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </section>
        </div>
      )}
    </div>
  );
}

function Stat({ icon, label, n }: { icon: React.ReactNode; label: string; n: number }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <dt className="flex items-center gap-1.5 text-slate-500" aria-hidden="false"><span aria-hidden="true">{icon}</span>{label}</dt>
      <dd className="text-2xl font-extrabold text-slate-900">{n}</dd>
    </div>
  );
}

function OutreachRow({ item, defaultOpen }: { item: OutreachItem; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = `outreach-${item.id}`;
  return (
    <li className="rounded-2xl border border-slate-200 bg-white">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="w-full flex items-center gap-3 text-left p-4 sm:p-5">
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-slate-900">{item.title}</span>
          <span className="block text-sm text-slate-600 mt-0.5">{item.what}</span>
        </span>
        <ChevronDown className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div id={id} className="border-t border-slate-100 p-4 sm:p-5 flex flex-col gap-5 text-sm">
          {item.sources.length > 0 && (
            <div>
              <p className="font-bold text-slate-900">Official sources</p>
              <ul className="mt-1 flex flex-col gap-1">
                {item.sources.map((s) => (
                  <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-royal-blue hover:underline">{s.label} <ExternalLink className="w-3 h-3" aria-hidden="true" /></a></li>
                ))}
              </ul>
            </div>
          )}
          <div>
            <p className="font-bold text-slate-900">Steps</p>
            <ol className="mt-1 list-decimal pl-5 flex flex-col gap-1 text-slate-700">{item.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </div>
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="font-bold text-slate-900">AI prompt (paste into ChatGPT, Claude or Gemini)</p>
              <CopyButton text={item.prompt} event={{ tool: 'lead-finder', item: item.id }} />
            </div>
            <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-900 p-4 text-xs text-slate-100">{item.prompt}</pre>
          </div>
        </div>
      )}
    </li>
  );
}

function ReportForm({ category, city, country, mine, result }: { category: string; city: string; country: string; mine: Mine; result: FinderResult }) {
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
      const res = await fetch('/api/tools/lead-finder/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category, city, country, ...mine,
          name, email,
          phone: phone.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''),
          captcha,
          company_website: honey,
          _elapsed: Date.now() - opened.current,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not send the list.');
      setState('sent');
      trackEvent('generate_lead', { form_name: 'tool_report', tool: 'lead-finder', total: result.total });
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
        <p className="font-bold text-emerald-800">Sent. Check your inbox (and the spam folder) for the CSV file.</p>
      </section>
    );
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Mail className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Email me all {result.total} as a CSV</h2>
      <p className="mt-1 text-sm text-slate-600">Every business with name, phone, website, social link, email, address, opening hours and map link. Opens in Excel or Google Sheets.</p>
      <form onSubmit={send} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input aria-label="Your name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className={input} />
        <input aria-label="Email" required type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={input} />
        <input aria-label="Mobile (optional)" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile (optional, 10 digits)" maxLength={16} autoComplete="tel" className={input} />
        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} aria-hidden="true" className="absolute -left-[9999px] w-px h-px opacity-0" />
        <div className="sm:col-span-3"><Turnstile onToken={setCaptcha} resetKey={captchaReset} /></div>
        <button type="submit" disabled={state === 'sending'} className="sm:col-span-3 rounded-xl bg-royal-blue px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
          {state === 'sending' ? 'Preparing your list…' : 'Email me the full list'}
        </button>
        {state === 'error' && <p role="alert" className="sm:col-span-3 text-sm text-red-700">{msg}</p>}
        <p className="sm:col-span-3 text-xs text-slate-500">
          We’ll email the list and our team may follow up once. No spam. See our <Link href="/privacy-policy" className="underline">privacy policy</Link>.
        </p>
      </form>
    </section>
  );
}
