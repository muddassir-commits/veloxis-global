'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, AlertTriangle, XCircle, Info, Loader2, Search, ArrowRight, Pencil, Mail, Building2 } from 'lucide-react';
import { trackEvent } from '../../../lib/analytics';
import { FixKit } from '../../../components/tools/FixKit';
import { Turnstile } from '../../../components/tools/Turnstile';
import { BUSINESS_TYPES } from '../../../lib/tools/businessProfile';
import type { LeakResult } from '../../../lib/tools/lead-leak';
import type { FixStatus } from '../../../lib/fix-kit/types';

const ICON: Record<FixStatus, React.ReactNode> = {
  pass: <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-label="Pass" />,
  warn: <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" aria-label="Warning" />,
  fail: <XCircle className="w-5 h-5 text-red-600 shrink-0" aria-label="Fail" />,
  info: <Info className="w-5 h-5 text-slate-400 shrink-0" aria-label="Not checked" />,
};
const scoreColor = (s: number) => (s >= 80 ? 'text-emerald-600' : s >= 50 ? 'text-amber-500' : 'text-red-600');
const barColor = (s: number) => (s >= 80 ? 'bg-emerald-500' : s >= 50 ? 'bg-amber-400' : 'bg-red-500');
const input = 'w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-royal-blue focus:ring-2 focus:ring-blue-100 outline-none';

interface Profile {
  businessType: string;
  city: string;
  businessName: string;
  about: string;
}

export default function LeadLeakTool() {
  const [url, setUrl] = useState('');
  const [profile, setProfile] = useState<Profile>({ businessType: '', city: '', businessName: '', about: '' });
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<LeakResult | null>(null);
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);
  const resultRef = useRef<HTMLDivElement>(null);

  // Shared links (?url=...) only pre-fill the box; the visitor still presses the button.
  useEffect(() => {
    const u = new URLSearchParams(window.location.search).get('url');
    if (!u) return;
    const t = setTimeout(() => setUrl(u.slice(0, 300)), 0); // after hydration, so server and client HTML match
    return () => clearTimeout(t);
  }, []);

  async function run(e?: React.FormEvent, overrides?: Profile) {
    e?.preventDefault();
    setLoading(true);
    setError('');
    const p = overrides ?? profile;
    try {
      const res = await fetch('/api/tools/lead-leak-checker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, ...p, captcha }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      setResult(data);
      setEditing(false);
      setProfile({
        businessType: data.profile.type || p.businessType,
        city: data.profile.city || p.city,
        businessName: data.profile.name || p.businessName,
        about: data.profile.about || p.about,
      });
      trackEvent('lead_leak_check_run', { score: data.score, platform: data.platform, business_type: data.profile.type || 'unknown' });
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    } catch (err) {
      setResult(null);
      setError((err as Error).message);
    } finally {
      setLoading(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  const fixes = result
    ? result.checks
        .filter((c) => c.fix)
        .sort((a, b) => (a.status === 'fail' ? 0 : 1) - (b.status === 'fail' ? 0 : 1) || b.weight - a.weight)
        .map((c) => c.fix!)
    : [];

  return (
    <div>
      <form onSubmit={run} className="flex flex-col gap-3" aria-label="Lead leak checker">
        <label htmlFor="llc-url" className="text-sm font-semibold text-slate-800">Website or landing page address</label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="llc-url"
            type="text"
            inputMode="url"
            autoComplete="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="yourbusiness.in or yourbusiness.in/contact"
            className={`${input} flex-1`}
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-royal-blue px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <Search className="w-5 h-5" aria-hidden="true" />}
            {loading ? 'Checking…' : 'Find my lead leaks'}
          </button>
        </div>
        <details className="text-sm text-slate-600">
          <summary className="cursor-pointer font-semibold text-slate-700">Optional: tell us your business type and city</summary>
          <p className="mt-2">We read your website first to understand your business. Fill these only if you want to set them yourself.</p>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select aria-label="Business type" value={profile.businessType} onChange={(e) => setProfile({ ...profile, businessType: e.target.value })} className={input}>
              <option value="">Business type: detect from my site</option>
              {BUSINESS_TYPES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
            </select>
            <input aria-label="City" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} placeholder="City, e.g. Pune" maxLength={60} className={input} />
          </div>
        </details>
        <Turnstile onToken={setCaptcha} resetKey={captchaReset} />
        <p className="text-xs text-slate-500">Free, no sign-up. We read the public code of the page, its contact page and its Google Tag Manager container. Takes 5-20 seconds.</p>
      </form>

      {error && (
        <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          <p className="font-semibold">{error}</p>
          <p className="mt-2 text-red-700">
            If your site blocks automated checks, our team can look at it by hand: <Link href="/free-audit" className="font-semibold underline">ask for a free audit</Link> and tell us your business type and city.
          </p>
        </div>
      )}

      {result && (
        <div ref={resultRef} className="mt-10 flex flex-col gap-8 scroll-mt-24">
          {/* 1. Business profile: what we understood before judging anything */}
          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <Building2 className="w-6 h-6 text-royal-blue shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Your business, as we read it</p>
                <p className="mt-1 text-lg font-bold text-slate-900 break-words">{result.profile.name}</p>
                <p className="text-sm text-slate-700">
                  {result.profile.typeLabel || 'Business type not clear'}
                  {result.profile.city ? ` · ${result.profile.city}` : ' · City not found'} · {result.platformLabel}
                </p>
                {result.profile.about && <p className="mt-2 text-sm text-slate-600 break-words">{result.profile.about}</p>}
                {result.profile.typeSource === 'detected' && <p className="mt-2 text-xs text-slate-500">Why we think so: {result.profile.typeReason}</p>}
                {(!result.profile.type || !result.profile.city) && (
                  <p className="mt-2 text-xs font-semibold text-amber-700">Add the missing details so the fixes and AI prompts fit your business.</p>
                )}
              </div>
              <button type="button" onClick={() => setEditing(!editing)} className="inline-flex items-center gap-1 text-sm font-semibold text-royal-blue hover:underline shrink-0">
                <Pencil className="w-4 h-4" aria-hidden="true" /> {editing ? 'Close' : 'Not right? Edit'}
              </button>
            </div>
            {editing && (
              <form className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3" onSubmit={(e) => run(e)}>
                <input aria-label="Business name" value={profile.businessName} onChange={(e) => setProfile({ ...profile, businessName: e.target.value })} placeholder="Business name" maxLength={100} className={input} />
                <select aria-label="Business type" value={profile.businessType} onChange={(e) => setProfile({ ...profile, businessType: e.target.value })} className={input}>
                  <option value="">Business type</option>
                  {BUSINESS_TYPES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
                <input aria-label="City" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} placeholder="City" maxLength={60} className={input} />
                <input aria-label="What you sell" value={profile.about} onChange={(e) => setProfile({ ...profile, about: e.target.value })} placeholder="What you sell, in one line" maxLength={200} className={input} />
                <button type="submit" disabled={loading} className="sm:col-span-2 rounded-xl bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-700 disabled:opacity-60">
                  {loading ? 'Re-checking…' : 'Re-check with these details'}
                </button>
              </form>
            )}
          </section>

          {/* 2. Score */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-end gap-4">
              <p className={`text-6xl font-extrabold ${scoreColor(result.score)}`}>{result.score}<span className="text-2xl text-slate-400">/100</span></p>
              <p className="text-sm text-slate-600 pb-2">
                <strong className="text-emerald-700">{result.counts.pass} passed</strong> · <strong className="text-amber-600">{result.counts.warn} warnings</strong> · <strong className="text-red-600">{result.counts.fail} failed</strong>
              </p>
            </div>
            <div className="mt-4 h-2 rounded-full bg-slate-100 overflow-hidden" aria-hidden="true">
              <div className={`h-full ${barColor(result.score)}`} style={{ width: `${result.score}%` }} />
            </div>
            <p className="mt-3 text-xs text-slate-500 break-words">Checked: {result.pagesChecked.join(' · ')}</p>
          </section>

          {/* 3. Every check */}
          <section>
            <h2 className="text-xl font-extrabold text-slate-900">All 16 checks</h2>
            <ul className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-5">
              {result.checks.map((c) => (
                <li key={c.id} className="py-4 flex gap-3">
                  {ICON[c.status]}
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{c.label}</p>
                    <p className="text-sm text-slate-600 mt-0.5 break-words">{c.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* 4. Fix Kit */}
          {fixes.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-slate-900">Fix Kit: {fixes.length} thing{fixes.length > 1 ? 's' : ''} to fix, worst first</h2>
              <p className="mt-1 text-sm text-slate-600">Each one: what is wrong and why (with the official Google or Meta page), click-by-click steps, and an AI prompt already filled with your site’s details.</p>
              <div className="mt-4">
                <FixKit items={fixes} tool="lead-leak-checker" />
              </div>
            </section>
          )}

          {/* 5. Email me the report = CRM lead */}
          <ReportForm result={result} profile={profile} />

          {/* 6. Soft CTA */}
          <section className="rounded-2xl bg-slate-900 p-6 text-white">
            <h2 className="text-xl font-extrabold">Want our team to fix this for you?</h2>
            <p className="mt-2 text-slate-300 text-sm">We’ll check your tracking, forms and lead follow-up by hand and show you what to fix first. Free, no obligation.</p>
            <Link href="/free-audit" onClick={() => trackEvent('tool_cta_click', { tool: 'lead-leak-checker', cta: 'free_audit' })} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-900 hover:bg-emerald-300">
              Get a free audit <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </section>
        </div>
      )}
    </div>
  );
}

function ReportForm({ result, profile }: { result: LeakResult; profile: Profile }) {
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
      const res = await fetch('/api/tools/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool: 'lead-leak-checker',
          url: result.finalUrl,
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
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not send the report.');
      setState('sent');
      trackEvent('generate_lead', { form_name: 'tool_report', tool: 'lead-leak-checker', score: result.score });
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
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Mail className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Email me the full report (PDF)</h2>
      <p className="mt-1 text-sm text-slate-600">Everything above in one PDF, with all the steps and AI prompts, to share with your developer or team. Optional.</p>
      <form onSubmit={send} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input aria-label="Your name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className={input} />
        <input aria-label="Email" required type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={input} />
        <input aria-label="Mobile (optional)" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile (optional, 10 digits)" maxLength={16} autoComplete="tel" className={input} />
        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} aria-hidden="true" className="absolute -left-[9999px] w-px h-px opacity-0" />
        <div className="sm:col-span-3"><Turnstile onToken={setCaptcha} resetKey={captchaReset} /></div>
        <button type="submit" disabled={state === 'sending'} className="sm:col-span-3 rounded-xl bg-royal-blue px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
          {state === 'sending' ? 'Preparing your PDF…' : 'Email me the report'}
        </button>
        {state === 'error' && <p role="alert" className="sm:col-span-3 text-sm text-red-700">{msg}</p>}
        <p className="sm:col-span-3 text-xs text-slate-500">
          We’ll email the report and our team may follow up once about fixing it. No spam. See our <Link href="/privacy-policy" className="underline">privacy policy</Link>.
        </p>
      </form>
    </section>
  );
}
