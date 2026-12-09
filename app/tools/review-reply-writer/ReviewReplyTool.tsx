'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Building2, MessageSquareText, Loader2, Globe, Lock, Sparkles, Download, Mail, ArrowRight, RefreshCw, Star, ShieldAlert, Copy } from 'lucide-react';
import { trackEvent } from '../../../lib/analytics';
import { FixKit, CopyButton } from '../../../components/tools/FixKit';
import { Turnstile } from '../../../components/tools/Turnstile';
import { BUSINESS_TYPES, type BusinessProfile } from '../../../lib/tools/businessProfile';
import {
  analyse, allRepliesText, buildFixKit, buildReviewPrompt, lengthNote, parseReviews, toCsv, LANGS, TONES, MAX_REVIEWS, RISK_LABELS,
  type Analysis, type Lang, type ReplyProfile, type ReplySettings, type ReviewAnalysis, type ReviewInput, type Tone,
} from '../../../lib/tools/review-reply';

const CAL = 'https://cal.com/veloxisglobal/free-marketing-audit-call';
const input = 'w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-royal-blue focus:ring-2 focus:ring-blue-100 outline-none';
const label = 'text-sm font-semibold text-slate-800';
const SENTIMENT_STYLE = {
  positive: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  mixed: 'bg-amber-50 text-amber-700 border-amber-200',
  negative: 'bg-red-50 text-red-700 border-red-200',
};
const SAMPLE = `Priya Sharma
Local Guide · 23 reviews · 41 photos
2 weeks ago
Very friendly staff and the place was spotless. Booking on WhatsApp was quick. Highly recommend!
Like
Share

Rahul V
3 reviews
a month ago
Waited almost an hour even though I had an appointment. Reception was rude when I asked. Not happy.
Like
Share

Anita K
5 reviews
3 months ago
Good service but a bit expensive for what you get.
Response from the owner 2 months ago
Thanks for the review
Like`;

const EMPTY: ReplyProfile & { website: string } = { businessName: '', businessType: '', about: '', city: '', website: '', phone: '', phoneIsWhatsApp: true, email: '', signer: '' };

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

export default function ReviewReplyTool() {
  const [profile, setProfile] = useState<ReplyProfile>(EMPTY);
  const [read, setRead] = useState<BusinessProfile | null>(null);
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);

  const [paste, setPaste] = useState('');
  const [inputs, setInputs] = useState<ReviewInput[]>([]);
  const [settings, setSettings] = useState<ReplySettings>({ tone: 'warm', lang: 'en', seed: 0 });
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const resultRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof ReplyProfile>(k: K, v: ReplyProfile[K]) => setProfile((p) => ({ ...p, [k]: v }));

  async function readWebsite() {
    if (!profile.website.trim()) {
      setReadError('Enter your website address first, or fill in the details below.');
      return;
    }
    setReading(true);
    setReadError('');
    try {
      const res = await fetch('/api/tools/review-reply-writer/profile', {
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
        phone: old.phone || (p.phones[0] ? `+91 ${p.phones[0].slice(0, 5)} ${p.phones[0].slice(5)}` : ''),
      }));
    } catch (e) {
      setReadError((e as Error).message);
    } finally {
      setReading(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  function write(text = paste) {
    setError('');
    const found = parseReviews(text);
    if (!found.length) {
      setInputs([]);
      setError('We could not find any reviews. Paste one review per line, separate longer reviews with an empty line, or paste straight from Google.');
      return;
    }
    setInputs(found);
    setEdits({});
    setSettings((s) => ({ ...s, seed: 0 }));
    trackEvent('review_reply_run', { reviews: found.length, tone: settings.tone, lang: settings.lang, business_type: profile.businessType || 'unknown' });
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  const analysis = useMemo<Analysis | null>(() => (inputs.length ? analyse(inputs, profile, settings) : null), [inputs, profile, settings]);
  // Replies with the visitor's own edits applied (used for copy all, CSV and the email).
  const edited = useMemo<Analysis | null>(() => {
    if (!analysis) return null;
    return { ...analysis, reviews: analysis.reviews.map((r) => ({ ...r, replies: r.replies.map((rep, v) => edits[`${r.index}-${v}`] ?? rep) })) };
  }, [analysis, edits]);
  const date = useMemo(() => new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }), []);
  const fixes = useMemo(() => (analysis ? buildFixKit(analysis, profile, date) : []), [analysis, profile, date]);

  const updateInput = (i: number, patch: Partial<ReviewInput>) => setInputs((all) => all.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const otherVersions = () => {
    setEdits({});
    setSettings((s) => ({ ...s, seed: s.seed + 1 }));
    trackEvent('review_reply_regenerate', { tone: settings.tone, lang: settings.lang });
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Step 1: the business */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Building2 className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 1: Your business</h2>
        <p className="mt-1 text-sm text-slate-600">So every reply uses your business name, fits your kind of business and tells unhappy reviewers where to reach you.</p>

        <div className="mt-4 flex flex-col gap-2">
          <label htmlFor="rrw-site" className={label}>Your website (optional)</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input id="rrw-site" type="text" inputMode="url" autoComplete="url" value={profile.website} onChange={(e) => set('website', e.target.value)} placeholder="yourbusiness.in" maxLength={300} className={`${input} flex-1`} />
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
              {read.phones[0] ? ` · phone ${read.phones[0]}` : ''}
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
          <input aria-label="Your city" value={profile.city} onChange={(e) => set('city', e.target.value)} placeholder="Your city, e.g. Pune" maxLength={60} className={input} />
          <input aria-label="What you sell" value={profile.about} onChange={(e) => set('about', e.target.value)} placeholder="What you sell, in one line (optional)" maxLength={200} className={input} />
          <div className="flex flex-col gap-1">
            <input aria-label="Business phone for unhappy customers" type="tel" value={profile.phone} onChange={(e) => set('phone', e.target.value)} placeholder="Business phone, e.g. +91 98765 43210" maxLength={20} className={input} />
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={profile.phoneIsWhatsApp} onChange={(e) => set('phoneIsWhatsApp', e.target.checked)} /> This number takes WhatsApp messages
            </label>
          </div>
          <input aria-label="Business email (optional)" type="email" value={profile.email} onChange={(e) => set('email', e.target.value)} placeholder="Business email (optional)" maxLength={120} className={input} />
          <input aria-label="Sign-off name (optional)" value={profile.signer} onChange={(e) => set('signer', e.target.value)} placeholder="Sign-off, e.g. Anita, Manager (optional)" maxLength={60} className={`${input} sm:col-span-2`} />
        </div>
        {profile.businessType === 'clinic' && (
          <p className="mt-3 flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
            <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>Clinic mode: replies never confirm that a reviewer is a patient and never mention a treatment, condition or visit.</span>
          </p>
        )}
      </section>

      {/* Step 2: reviews */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><MessageSquareText className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Step 2: Your reviews</h2>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
          <Lock className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>Replies are written inside your browser. The reviews are not sent anywhere unless you choose &ldquo;Email me my replies&rdquo;.</span>
        </p>
        <label htmlFor="rrw-paste" className={`${label} mt-4 block`}>Paste one review or many (up to {MAX_REVIEWS})</label>
        <textarea
          id="rrw-paste"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          rows={8}
          maxLength={60000}
          placeholder={'One review per line, or longer reviews separated by an empty line.\nYou can also select the reviews on Google Maps, copy and paste them here as they are.'}
          className={`${input} mt-2 text-sm`}
        />
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <fieldset>
            <legend className={label}>Tone</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {TONES.map((t) => (
                <button key={t.value} type="button" onClick={() => setSettings((s) => ({ ...s, tone: t.value as Tone }))} aria-pressed={settings.tone === t.value} title={t.hint} className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${settings.tone === t.value ? 'border-royal-blue bg-royal-blue text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                  {t.label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className={label}>Language</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {LANGS.map((l) => (
                <button key={l.value} type="button" onClick={() => setSettings((s) => ({ ...s, lang: l.value as Lang }))} aria-pressed={settings.lang === l.value} className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${settings.lang === l.value ? 'border-royal-blue bg-royal-blue text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                  {l.label}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={() => write()} disabled={!paste.trim()} className="inline-flex items-center gap-2 rounded-xl bg-royal-blue px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-50">
            <Sparkles className="w-5 h-5" aria-hidden="true" /> Write my replies
          </button>
          <button type="button" onClick={() => { setPaste(SAMPLE); write(SAMPLE); }} className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50">Try sample reviews</button>
        </div>
        {error && <p role="alert" className="mt-4 text-sm font-semibold text-red-700">{error}</p>}
      </section>

      {analysis && edited && (
        <div ref={resultRef} className="flex flex-col gap-8 scroll-mt-24">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-xl font-extrabold text-slate-900">{analysis.counts.total} review{analysis.counts.total === 1 ? '' : 's'}, 3 reply drafts each</h2>
            <p className="mt-1 text-sm text-slate-600">
              {analysis.counts.positive} positive · {analysis.counts.mixed} mixed · {analysis.counts.negative} negative. Stars marked &ldquo;guessed&rdquo; come from the words in the review: change them if they are wrong and the replies update.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <CopyButton text={allRepliesText(edited, 0)} label="Copy all (reply 1 of each)" event={{ tool: 'review-reply-writer', check: 'copy-all' }} className="!px-4 !py-2.5 !text-sm" />
              <button type="button" onClick={() => { download('review-replies.csv', toCsv(edited)); trackEvent('review_reply_download', { kind: 'csv' }); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">
                <Download className="w-4 h-4" aria-hidden="true" /> Download CSV
              </button>
              <button type="button" onClick={otherVersions} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">
                <RefreshCw className="w-4 h-4" aria-hidden="true" /> Give me other versions
              </button>
            </div>
          </section>

          <ol className="flex flex-col gap-5">
            {analysis.reviews.map((r) => (
              <ReviewCard
                key={r.index}
                r={r}
                profile={profile}
                settings={settings}
                edits={edits}
                onEdit={(v, text) => setEdits((e) => ({ ...e, [`${r.index}-${v}`]: text }))}
                onInput={(patch) => { updateInput(r.index, patch); setEdits((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !k.startsWith(`${r.index}-`)))); }}
              />
            ))}
          </ol>

          <RulesBox />

          {fixes.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-slate-900">Fix Kit: {fixes.length} thing{fixes.length > 1 ? 's' : ''} to handle</h2>
              <p className="mt-1 text-sm text-slate-600">
                Each one: what is wrong and why (with Google&rsquo;s own help pages), click-by-click steps in your Business Profile or Google Maps, and an AI prompt filled with your business and the exact review text.
              </p>
              <div className="mt-4">
                <FixKit items={fixes} tool="review-reply-writer" />
              </div>
            </section>
          )}

          <ReportForm analysis={edited} inputs={inputs} profile={profile} settings={settings} />

          <section className="rounded-2xl bg-slate-900 p-6 text-white">
            <h2 className="text-xl font-extrabold">Want every review answered for you?</h2>
            <p className="mt-2 text-slate-300 text-sm">Our team can look at your Google Business Profile, your reviews and how you ask for new ones on a free call, and show you what to fix first. No obligation.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={CAL} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('tool_cta_click', { tool: 'review-reply-writer', cta: 'book_call' })} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-900 hover:bg-emerald-300">
                Book a free call <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <Link href="/tools/google-review-link" onClick={() => trackEvent('tool_cta_click', { tool: 'review-reply-writer', cta: 'google_review_link' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">
                Get your Google review link
              </Link>
              <Link href="/tools/gbp-checklist" onClick={() => trackEvent('tool_cta_click', { tool: 'review-reply-writer', cta: 'gbp_checklist' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">
                Check your Business Profile
              </Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function ReviewCard({ r, profile, settings, edits, onEdit, onInput }: {
  r: ReviewAnalysis;
  profile: ReplyProfile;
  settings: ReplySettings;
  edits: Record<string, string>;
  onEdit: (variant: number, text: string) => void;
  onInput: (patch: Partial<ReviewInput>) => void;
}) {
  const [showPrompt, setShowPrompt] = useState(false);
  const prompt = useMemo(() => (showPrompt ? buildReviewPrompt(r, profile, settings) : ''), [showPrompt, r, profile, settings]);
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-extrabold text-slate-900">Review {r.index + 1}</span>
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize ${SENTIMENT_STYLE[r.sentiment]}`}>{r.sentiment}</span>
        {r.topics.filter((t) => !t.clinical).map((t) => <span key={t.id} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{t.label}</span>)}
        {r.risks.map((x) => <span key={x} className="rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-xs font-bold text-red-700">{RISK_LABELS[x]}</span>)}
        {r.privacy && <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-bold text-amber-700">Privacy-safe replies</span>}
        {r.ownerReply && <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-bold text-royal-blue">Already has a reply</span>}
      </div>

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-3 items-end">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-slate-800">Reviewer name (optional)</span>
          <input value={r.name} onChange={(e) => onInput({ name: e.target.value })} maxLength={60} placeholder="e.g. Priya Sharma" className="rounded-lg border border-slate-300 px-3 py-2" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-slate-800">Stars {r.starsGuessed && <span className="font-normal text-amber-700">(guessed{r.guessConfidence === 'low' ? ', please check' : ''})</span>}</span>
          <select value={r.stars} onChange={(e) => onInput({ stars: Number(e.target.value) })} className="rounded-lg border border-slate-300 px-3 py-2">
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} {n}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700 pb-2">
          <input type="checkbox" checked={r.notCustomer} onChange={(e) => onInput({ notCustomer: e.target.checked })} /> Not a real customer?
        </label>
      </div>
      <label className="mt-3 flex flex-col gap-1 text-sm">
        <span className="font-semibold text-slate-800">Review text</span>
        <textarea value={r.text} onChange={(e) => onInput({ text: e.target.value })} rows={2} maxLength={2000} className="rounded-lg border border-slate-300 px-3 py-2 text-slate-700" />
      </label>
      {r.ownerReply && <p className="mt-2 text-sm text-slate-500"><strong className="text-slate-700">Your current reply:</strong> {r.ownerReply}</p>}

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-3">
        {r.replies.map((rep, v) => {
          const text = edits[`${r.index}-${v}`] ?? rep;
          const len = lengthNote(text, settings.tone);
          return (
            <div key={v} className="flex flex-col rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Reply {v + 1}</span>
                <CopyButton text={text} label="Copy" event={{ tool: 'review-reply-writer', check: `reply-${v + 1}` }} />
              </div>
              <textarea aria-label={`Reply ${v + 1} to review ${r.index + 1}`} value={text} onChange={(e) => onEdit(v, e.target.value)} rows={7} className="mt-2 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800" />
              <span className={`mt-1 text-xs ${len.over ? 'text-amber-700 font-semibold' : 'text-slate-500'}`}>
                {len.chars} characters{len.over ? ` · longer than our guide of ${len.limit} for this tone` : ` · guide: under ${len.limit}`}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <button type="button" onClick={() => setShowPrompt(!showPrompt)} aria-expanded={showPrompt} className="inline-flex items-center gap-1.5 text-sm font-semibold text-royal-blue hover:underline">
          <Copy className="w-4 h-4" aria-hidden="true" /> {showPrompt ? 'Hide' : 'Get more versions with ChatGPT, Claude or Gemini'}
        </button>
        {showPrompt && (
          <div className="mt-2">
            <div className="flex justify-end"><CopyButton text={prompt} event={{ tool: 'review-reply-writer', check: 'more-versions' }} /></div>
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
      <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Star className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Before you post: Google&rsquo;s rules</h2>
      <ul className="mt-3 flex flex-col gap-2 text-sm text-slate-700 list-disc pl-5">
        <li>Keep it short, polite and conversational; reply in a timely manner and apologise when appropriate (<a href="https://support.google.com/business/answer/3474122" target="_blank" rel="noopener noreferrer" className={a}>Google&rsquo;s reply tips</a>).</li>
        <li>No deals or promotions in replies, and never offer anything for posting, changing or removing a review (<a href="https://support.google.com/contributionpolicy/answer/7400114" target="_blank" rel="noopener noreferrer" className={a}>Maps content policy</a>).</li>
        <li>Never share a reviewer&rsquo;s private information. Clinics: never confirm someone is a patient.</li>
        <li>Google checks replies before they appear, and only a verified business can reply (<a href="https://support.google.com/business/answer/3474050" target="_blank" rel="noopener noreferrer" className={a}>Manage customer reviews</a>).</li>
        <li>Fake, spam or abusive review? Report it, do not argue (<a href="https://support.google.com/business/answer/4596773" target="_blank" rel="noopener noreferrer" className={a}>how to report a review</a>).</li>
        <li>Read every draft and make sure it is true before you post it. The drafts are written by rules, not by a person who knows what happened.</li>
      </ul>
    </section>
  );
}

function ReportForm({ analysis, inputs, profile, settings }: { analysis: Analysis; inputs: ReviewInput[]; profile: ReplyProfile; settings: ReplySettings }) {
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
      const res = await fetch('/api/tools/review-reply-writer/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // The pasted reviews (as the form says), with the stars as finally chosen. Replies are rebuilt on the server.
        body: JSON.stringify({
          reviews: analysis.reviews.map((r) => ({ text: r.text, name: r.name, stars: r.stars, notCustomer: !!inputs[r.index]?.notCustomer, ownerReply: r.ownerReply })),
          tone: settings.tone,
          lang: settings.lang,
          seed: settings.seed,
          businessName: profile.businessName,
          businessType: profile.businessType,
          about: profile.about,
          city: profile.city,
          website: profile.website,
          bizPhone: profile.phone,
          phoneIsWhatsApp: profile.phoneIsWhatsApp,
          bizEmail: profile.email,
          signer: profile.signer,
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
      trackEvent('generate_lead', { form_name: 'tool_report', tool: 'review-reply-writer', total: analysis.counts.total });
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
        <p className="font-bold text-emerald-800">Sent. Check your inbox (and the spam folder) for your replies.</p>
      </section>
    );
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><Mail className="w-5 h-5 text-royal-blue" aria-hidden="true" /> Email me my replies</h2>
      <p className="mt-1 text-sm text-slate-600">
        All reviews with 3 drafts each, plus the Fix Kit, in one email. To do this, the reviews you pasted are sent to our server to build the email; they are not stored (our records keep only the counts). Edits you made on this page are not included. Optional.
      </p>
      <form onSubmit={send} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input aria-label="Your name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className={input} />
        <input aria-label="Email" required type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={input} />
        <input aria-label="Mobile (optional)" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile (optional, 10 digits)" maxLength={16} autoComplete="tel" className={input} />
        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} aria-hidden="true" className="absolute -left-[9999px] w-px h-px opacity-0" />
        <div className="sm:col-span-3"><Turnstile onToken={setCaptcha} resetKey={captchaReset} /></div>
        <button type="submit" disabled={state === 'sending'} className="sm:col-span-3 rounded-xl bg-royal-blue px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
          {state === 'sending' ? 'Sending…' : 'Email me my replies'}
        </button>
        {state === 'error' && <p role="alert" className="sm:col-span-3 text-sm text-red-700">{msg}</p>}
        <p className="sm:col-span-3 text-xs text-slate-500">
          We&rsquo;ll email your replies and our team may follow up once. No spam. See our <Link href="/privacy-policy" className="underline">privacy policy</Link>.
        </p>
      </form>
    </section>
  );
}
