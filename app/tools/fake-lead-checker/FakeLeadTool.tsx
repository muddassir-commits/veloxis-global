'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Building2, Upload, Loader2, ShieldCheck, Download, Mail, ArrowRight, CheckCircle2, AlertTriangle, XCircle, Globe, Lock } from 'lucide-react';
import { trackEvent } from '../../../lib/analytics';
import { FixKit } from '../../../components/tools/FixKit';
import { Turnstile } from '../../../components/tools/Turnstile';
import { BUSINESS_TYPES, type BusinessProfile } from '../../../lib/tools/businessProfile';
import {
  analyse, buildFixKit, COLUMN_KEYS, COUNTRIES, decodeFile, guessMapping, keepClean, keepReview, LEAD_SOURCES, PROBLEM_LABELS, toCsv, toTable,
  VERDICT_LABEL, type Analysis, type ColumnKey, type Country, type FakeLeadProfile, type LeadSource, type Mapping, type ProblemId, type Table, type Verdict,
} from '../../../lib/tools/fake-lead';

const input = 'w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-royal-blue focus:ring-2 focus:ring-blue-100 outline-none';
const label = 'text-sm font-semibold text-slate-800';
const PAGE = 50;
const COLUMN_LABEL: Record<ColumnKey, string> = { name: 'Name', phone: 'Phone', email: 'Email', time: 'Time submitted', city: 'City' };
const VERDICT_STYLE: Record<Verdict, string> = {
  good: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  check: 'bg-amber-50 text-amber-700 border-amber-200',
  fake: 'bg-red-50 text-red-700 border-red-200',
};
const SAMPLE = `full_name,phone_number,email,created_time,city
Priya Sharma,+919876501234,priya.sharma@gmail.com,2026-12-01T10:02:11+05:30,Pune
test,9999999999,test@test.com,2026-12-01T10:05:40+05:30,Pune
Rahul Verma,09812345670,rahul.v@gmial.com,2026-12-01T11:20:03+05:30,Mumbai
asdfgh,1234567890,abc@mailinator.com,2026-12-01T11:20:05+05:30,Pune
Anita K,98123,anita.k@yahoo.com,2026-12-01T11:20:07+05:30,Jaipur
Priya Sharma,9876501234,priya.sharma@gmail.com,2026-12-01T12:40:19+05:30,Pune`;

const EMPTY_PROFILE: FakeLeadProfile = { businessName: '', businessType: '', about: '', city: '', country: 'IN', serviceArea: '', website: '', source: 'meta' };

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

export default function FakeLeadTool() {
  const [profile, setProfile] = useState<FakeLeadProfile>(EMPTY_PROFILE);
  const [read, setRead] = useState<BusinessProfile | null>(null);
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);

  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [table, setTable] = useState<Table | null>(null);
  const [mapping, setMapping] = useState<Mapping | null>(null);
  const [result, setResult] = useState<Analysis | null>(null);
  const [checking, setChecking] = useState(false);
  const [runId, setRunId] = useState(0);
  const [error, setError] = useState('');
  const resultRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof FakeLeadProfile>(k: K, v: FakeLeadProfile[K]) => setProfile((p) => ({ ...p, [k]: v }));

  async function readWebsite() {
    if (!profile.website.trim()) {
      setReadError('Enter your website address first, or fill in the details below.');
      return;
    }
    setReading(true);
    setReadError('');
    try {
      const res = await fetch('/api/tools/fake-lead-checker/profile', {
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
        serviceArea: old.serviceArea || p.city,
      }));
    } catch (e) {
      setReadError((e as Error).message);
    } finally {
      setReading(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  function loadText(t: string, name = '') {
    setError('');
    setResult(null);
    const tb = toTable(t);
    if (!tb.rows.length) {
      setTable(null);
      setMapping(null);
      setError('We could not find any rows. Paste the leads with one lead per line, or upload the CSV you downloaded.');
      return;
    }
    setFileName(name);
    setTable(tb);
    setMapping(guessMapping(tb));
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 15_000_000) {
      setError('That file is over 15 MB. Split it into smaller files and check each one.');
      return;
    }
    if (/\.(xlsx?|numbers)$/i.test(f.name)) {
      setError('This is an Excel file. In Excel or Google Sheets choose File > Save as / Download > CSV, then upload the CSV.');
      return;
    }
    const t = decodeFile(await f.arrayBuffer());
    setText('');
    loadText(t, f.name);
  }

  function run() {
    if (!table || !mapping) return;
    if (mapping.phone < 0 && mapping.email < 0 && mapping.name < 0) {
      setError('Choose at least the phone, email or name column below.');
      return;
    }
    setChecking(true);
    setError('');
    // Let the "Checking…" state paint before the (fast, but synchronous) check runs.
    setTimeout(() => {
      const a = analyse(table, mapping, profile);
      setResult(a);
      setRunId((n) => n + 1);
      setChecking(false);
      trackEvent('fake_lead_check_run', { total: a.total, fake: a.counts.fake, check: a.counts.check, source: profile.source, business_type: profile.businessType || 'unknown' });
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    }, 30);
  }

  const date = useMemo(() => new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }), []);
  const fixes = useMemo(() => (result ? buildFixKit(result, profile, date) : []), [result, profile, date]);

  return (
    <div className="flex flex-col gap-8">
      {/* Step 1: the business */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Building2 className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 1: Your business</h2>
        <p className="mt-1 text-sm text-slate-600">So the checks and fixes fit you: which country&rsquo;s phone rules to use, which cities you serve and where the leads come from.</p>

        <div className="mt-4 flex flex-col gap-2">
          <label htmlFor="flc-site" className={label}>Your website (optional)</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input id="flc-site" type="text" inputMode="url" autoComplete="url" value={profile.website} onChange={(e) => set('website', e.target.value)} placeholder="yourbusiness.in" maxLength={300} className={`${input} flex-1`} />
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
          <select aria-label="Country you sell in" value={profile.country} onChange={(e) => set('country', e.target.value as Country)} className={input}>
            {COUNTRIES.map((c) => <option key={c.value} value={c.value}>Customers in: {c.label}</option>)}
          </select>
          <input aria-label="Your city" value={profile.city} onChange={(e) => set('city', e.target.value)} placeholder="Your city, e.g. Pune" maxLength={60} className={input} />
          <input aria-label="Cities or areas you serve" value={profile.serviceArea} onChange={(e) => set('serviceArea', e.target.value)} placeholder="Cities you serve, e.g. Pune, Pimpri (optional)" maxLength={200} className={input} />
          <select aria-label="Where the leads come from" value={profile.source} onChange={(e) => set('source', e.target.value as LeadSource)} className={input}>
            {LEAD_SOURCES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <input aria-label="What you sell" value={profile.about} onChange={(e) => set('about', e.target.value)} placeholder="What you sell, in one line (optional)" maxLength={200} className={`${input} sm:col-span-2`} />
        </div>
      </section>

      {/* Step 2: the leads */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Upload className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 2: Your leads</h2>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
          <Lock className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>Your list is checked inside your browser. It is never uploaded to our server or saved anywhere.</span>
        </p>
        <div className="mt-4 flex flex-col sm:flex-row gap-3 sm:items-center">
          <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-royal-blue/40 bg-blue-50/50 px-5 py-3 font-bold text-royal-blue hover:bg-blue-50">
            <Upload className="w-5 h-5" aria-hidden="true" /> Upload CSV
            <input type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" onChange={onFile} className="sr-only" />
          </label>
          <span className="text-sm text-slate-500">Meta lead ads download, Google Ads lead form CSV, website form export or a CRM export. {fileName && <strong className="text-slate-700">Loaded: {fileName}</strong>}</span>
        </div>
        <label htmlFor="flc-paste" className={`${label} mt-5 block`}>Or paste your leads (with the header row if you have one)</label>
        <textarea
          id="flc-paste"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder={'full_name,phone_number,email,created_time,city\nPriya Sharma,+919876501234,priya@gmail.com,2026-12-01T10:02:11+05:30,Pune'}
          className={`${input} mt-2 font-mono text-sm`}
        />
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="button" onClick={() => loadText(text)} disabled={!text.trim()} className="rounded-xl bg-slate-900 px-5 py-2.5 font-bold text-white hover:bg-slate-700 disabled:opacity-50">Read pasted leads</button>
          <button type="button" onClick={() => { setText(SAMPLE); loadText(SAMPLE, 'sample'); }} className="rounded-xl border border-slate-300 px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-50">Try a sample list</button>
        </div>

        {table && mapping && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-700">
              Found <strong>{table.rows.length.toLocaleString('en-IN')} leads</strong> and {table.headers.length} columns{table.truncated ? ' (only the first 20,000 rows are checked)' : ''}. Check that each field points to the right column:
            </p>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {COLUMN_KEYS.map((k) => {
                const idx = mapping[k];
                const sample = idx >= 0 ? table.rows.find((r) => r[idx])?.[idx] ?? '' : '';
                return (
                  <label key={k} className="flex flex-col gap-1 text-sm">
                    <span className="font-semibold text-slate-800">{COLUMN_LABEL[k]}</span>
                    <select value={idx} onChange={(e) => setMapping({ ...mapping, [k]: Number(e.target.value) })} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                      <option value={-1}>Not in my file</option>
                      {table.headers.map((h, i) => <option key={i} value={i}>{h.slice(0, 40)}</option>)}
                    </select>
                    <span className="text-xs text-slate-500 truncate">{sample ? `e.g. ${sample.slice(0, 40)}` : ' '}</span>
                  </label>
                );
              })}
            </div>
            <button type="button" onClick={run} disabled={checking} className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-royal-blue px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
              {checking ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <ShieldCheck className="w-5 h-5" aria-hidden="true" />}
              {checking ? 'Checking…' : `Check ${table.rows.length.toLocaleString('en-IN')} leads`}
            </button>
          </div>
        )}
        {error && <p role="alert" className="mt-4 text-sm font-semibold text-red-700">{error}</p>}
      </section>

      {result && table && (
        <div ref={resultRef} className="flex flex-col gap-8 scroll-mt-24">
          <Results key={runId} result={result} table={table} />

          {fixes.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-slate-900">Fix Kit: {fixes.length} problem{fixes.length > 1 ? 's' : ''} to fix at the source</h2>
              <p className="mt-1 text-sm text-slate-600">
                Each one: what is wrong and why (with the official Meta, Google or web page), click-by-click steps for {LEAD_SOURCES.find((s) => s.value === profile.source)?.label.toLowerCase()}, and an AI prompt filled with your business and your counts.
                Examples in the prompts are shortened (masked numbers, domains only), so no full phone number or email goes into an AI chat.
              </p>
              <div className="mt-4">
                <FixKit items={fixes} tool="fake-lead-checker" />
              </div>
            </section>
          )}

          <ReportForm result={result} profile={profile} />

          <section className="rounded-2xl bg-slate-900 p-6 text-white">
            <h2 className="text-xl font-extrabold">Want fewer fake leads from your ads?</h2>
            <p className="mt-2 text-slate-300 text-sm">Our team can look at your forms, ad targeting and lead follow-up with you on a free call and show you what to fix first. No obligation.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href="https://cal.com/veloxisglobal/free-marketing-audit-call" target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('tool_cta_click', { tool: 'fake-lead-checker', cta: 'book_call' })} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-900 hover:bg-emerald-300">
                Book a free audit call <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <Link href="/tools/lead-leak-checker" onClick={() => trackEvent('tool_cta_click', { tool: 'fake-lead-checker', cta: 'lead_leak_checker' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">
                Check your website form with the Lead Leak Checker
              </Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function Results({ result, table }: { result: Analysis; table: Table }) {
  const [verdict, setVerdict] = useState<Verdict | 'all'>('all');
  const [problem, setProblem] = useState<ProblemId | ''>('');
  const [page, setPage] = useState(0);
  const rows = useMemo(
    () => result.leads.filter((l) => (verdict === 'all' || l.verdict === verdict) && (!problem || l.flags.some((f) => f.id === problem))),
    [result, verdict, problem],
  );
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice(page * PAGE, page * PAGE + PAGE);
  const pct = (n: number) => (result.total ? Math.round((n / result.total) * 100) : 0);
  const base = 'leads';
  const cleanCount = result.leads.filter(keepClean).length;
  const reviewCount = result.leads.filter(keepReview).length;
  const tiles: { v: Verdict; icon: React.ReactNode; text: string }[] = [
    { v: 'good', icon: <CheckCircle2 className="w-5 h-5" aria-hidden="true" />, text: 'No problem found' },
    { v: 'check', icon: <AlertTriangle className="w-5 h-5" aria-hidden="true" />, text: 'Real but needs a look' },
    { v: 'fake', icon: <XCircle className="w-5 h-5" aria-hidden="true" />, text: 'Cannot be a real contact' },
  ];

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-xl font-extrabold text-slate-900">{result.total.toLocaleString('en-IN')} leads checked</h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {tiles.map((t) => (
            <button key={t.v} type="button" onClick={() => { setVerdict(t.v); setPage(0); }} className={`rounded-xl border p-4 text-left ${VERDICT_STYLE[t.v]}`}>
              <span className="flex items-center gap-2 font-bold">{t.icon} {VERDICT_LABEL[t.v]}</span>
              <span className="mt-1 block text-3xl font-extrabold">{result.counts[t.v].toLocaleString('en-IN')} <span className="text-base font-bold opacity-70">({pct(result.counts[t.v])}%)</span></span>
              <span className="block text-xs opacity-80">{t.text}</span>
            </button>
          ))}
        </div>
        {result.problems.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {result.problems.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => { setProblem(problem === p.id ? '' : p.id); setVerdict('all'); setPage(0); }} className={`rounded-full border px-3 py-1 text-xs font-semibold ${problem === p.id ? 'border-royal-blue bg-royal-blue text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                  {PROBLEM_LABELS[p.id]}: {p.count.toLocaleString('en-IN')}
                </button>
              </li>
            ))}
          </ul>
        )}
        {result.notes.length > 0 && <ul className="mt-3 text-xs text-slate-500 list-disc pl-5">{result.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={() => { download(`${base}-cleaned.csv`, toCsv(table, result, keepClean)); trackEvent('fake_lead_download', { kind: 'cleaned' }); }} className="inline-flex items-center gap-2 rounded-xl bg-royal-blue px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700">
            <Download className="w-4 h-4" aria-hidden="true" /> Cleaned list ({cleanCount.toLocaleString('en-IN')})
          </button>
          <button type="button" onClick={() => { download(`${base}-check-these.csv`, toCsv(table, result, keepReview)); trackEvent('fake_lead_download', { kind: 'review' }); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">
            <Download className="w-4 h-4" aria-hidden="true" /> Check these ({reviewCount.toLocaleString('en-IN')})
          </button>
          <button type="button" onClick={() => { download(`${base}-all-with-verdicts.csv`, toCsv(table, result, () => true)); trackEvent('fake_lead_download', { kind: 'all' }); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">
            <Download className="w-4 h-4" aria-hidden="true" /> All leads with verdicts
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">Cleaned list = without Likely fake leads and repeat copies; Check leads stay in, with the reason. Files are made in your browser.</p>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-slate-900">Lead by lead</h2>
          <div className="flex items-center gap-2 text-sm">
            <label htmlFor="flc-filter" className="text-slate-600">Show</label>
            <select id="flc-filter" value={verdict} onChange={(e) => { setVerdict(e.target.value as Verdict | 'all'); setPage(0); }} className="rounded-lg border border-slate-300 px-3 py-1.5">
              <option value="all">All</option>
              <option value="fake">Likely fake</option>
              <option value="check">Check</option>
              <option value="good">Good</option>
            </select>
          </div>
        </div>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-2">Row</th>
                <th className="px-3 py-2">Verdict</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Phone</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2 min-w-[220px]">Why</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((l) => (
                <tr key={l.row} className="align-top">
                  <td className="px-3 py-2 text-slate-500">{l.row}</td>
                  <td className="px-3 py-2"><span className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-bold ${VERDICT_STYLE[l.verdict]}`}>{VERDICT_LABEL[l.verdict]}</span></td>
                  <td className="px-3 py-2 text-slate-900 break-words max-w-[160px]">{l.name}</td>
                  <td className="px-3 py-2 text-slate-700 whitespace-nowrap">{l.phone}</td>
                  <td className="px-3 py-2 text-slate-700 break-all max-w-[200px]">{l.email}</td>
                  <td className="px-3 py-2 text-slate-600">{l.flags.length ? l.flags.map((f) => f.reason).join('; ') : '—'}</td>
                </tr>
              ))}
              {!shown.length && (
                <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-500">No leads match this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
            <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40">Previous</button>
            <span>Page {page + 1} of {pages} · {rows.length.toLocaleString('en-IN')} leads</span>
            <button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40">Next</button>
          </div>
        )}
      </section>
    </>
  );
}

function ReportForm({ result, profile }: { result: Analysis; profile: FakeLeadProfile }) {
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
      const res = await fetch('/api/tools/fake-lead-checker/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Summary counts and business details only: no lead names, phones or emails.
        body: JSON.stringify({
          total: result.total,
          counts: result.counts,
          problems: result.problems.map((p) => ({ id: p.id, count: p.count })),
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
      trackEvent('generate_lead', { form_name: 'tool_report', tool: 'fake-lead-checker', total: result.total });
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
        <p className="font-bold text-emerald-800">Sent. Check your inbox (and the spam folder) for the report.</p>
      </section>
    );
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Mail className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Email me the report</h2>
      <p className="mt-1 text-sm text-slate-600">The counts, every fix and every AI prompt in one email, to share with your team. Only the counts are sent: your leads&rsquo; names, numbers and emails stay on your device. Optional.</p>
      <form onSubmit={send} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input aria-label="Your name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className={input} />
        <input aria-label="Email" required type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={input} />
        <input aria-label="Mobile (optional)" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile (optional, 10 digits)" maxLength={16} autoComplete="tel" className={input} />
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
