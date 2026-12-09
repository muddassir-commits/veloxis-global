'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Loader2, Globe, Pencil, Building2, Download, Trash2, Bookmark, ArrowRight, CheckCircle2, Wand2, ExternalLink } from 'lucide-react';
import { trackEvent } from '../../../lib/analytics';
import { CopyButton, FixKit } from '../../../components/tools/FixKit';
import { Turnstile } from '../../../components/tools/Turnstile';
import { BUSINESS_TYPES, labelFor, profileLines, type BusinessProfile } from '../../../lib/tools/businessProfile';
import { renderFix } from '../../../lib/fix-kit/render';
import type { FixContext, FixItem } from '../../../lib/fix-kit/types';
import {
  BULK_HEADER, MEDIUM_HINTS, PRESETS, buildBulk, buildLink, channelFor, checkLink, cleanValue, download, isDynamic,
  namingSheet, savedToCsv, suggestCampaigns, toCsv, type SavedLink, type UtmFields,
} from '../../../lib/tools/utm';

const TOOL = 'utm-builder';
const STORE = 'veloxis-utm-saved-v1';
const CAL = 'https://cal.com/veloxisglobal/free-marketing-audit-call';
const input = 'w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-royal-blue focus:ring-2 focus:ring-blue-100 outline-none';
const label = 'text-sm font-semibold text-slate-800';

const EMPTY: UtmFields = { landing: '', source: 'facebook', medium: 'paid_social', campaign: '', term: '', content: '', id: '' };

interface Mine { name: string; type: string; city: string; about: string }

export default function UtmBuilderTool() {
  const [site, setSite] = useState('');
  const [reading, setReading] = useState(false);
  const [siteError, setSiteError] = useState('');
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [mine, setMine] = useState<Mine>({ name: '', type: '', city: '', about: '' });
  const [editing, setEditing] = useState(false);
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);

  const [presetKey, setPresetKey] = useState('meta-ads');
  const [dynamicOn, setDynamicOn] = useState(false);
  const [f, setF] = useState<UtmFields>(EMPTY);
  const [onOwnSite, setOnOwnSite] = useState(false);
  const [label_, setLabel] = useState('');
  const [saved, setSaved] = useState<SavedLink[]>([]);
  const [justSaved, setJustSaved] = useState(false);
  const [mode, setMode] = useState<'single' | 'bulk'>('single');
  const [bulkText, setBulkText] = useState('');

  const preset = PRESETS.find((p) => p.key === presetKey);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORE);
        if (raw) setSaved(JSON.parse(raw));
      } catch {
        /* private mode or broken data: start empty */
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  function persist(next: SavedLink[]) {
    setSaved(next);
    try {
      window.localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      /* storage full or blocked: the list still works until the page closes */
    }
  }

  function set<K extends keyof UtmFields>(k: K, v: string) {
    setF((cur) => ({ ...cur, [k]: v }));
  }

  function pickPreset(key: string, dyn = dynamicOn) {
    const p = PRESETS.find((x) => x.key === key);
    setPresetKey(key);
    if (!p) return;
    const useDyn = dyn && !!p.dynamic;
    setF((cur) => ({
      ...cur,
      source: p.source || cur.source,
      medium: p.medium || cur.medium,
      ...(useDyn ? { campaign: '', term: '', content: '', id: '', ...p.dynamic!.fields } : {}),
    }));
    if (!useDyn) setDynamicOn(false);
  }

  function toggleDynamic(on: boolean) {
    setDynamicOn(on);
    if (!preset?.dynamic) return;
    setF((cur) => (on ? { ...cur, ...preset.dynamic!.fields } : { ...cur, campaign: isDynamic(cur.campaign) ? '' : cur.campaign, term: isDynamic(cur.term) ? '' : cur.term, content: isDynamic(cur.content) ? '' : cur.content, id: isDynamic(cur.id) ? '' : cur.id }));
  }

  async function readSite(e?: React.FormEvent) {
    e?.preventDefault();
    setReading(true);
    setSiteError('');
    try {
      const res = await fetch('/api/tools/utm-builder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: site, captcha }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      const p: BusinessProfile = data.profile;
      setProfile(p);
      setMine({ name: p.name, type: p.type, city: p.city, about: p.about });
      setEditing(!data.readable);
      setF((cur) => ({ ...cur, landing: cur.landing || data.site }));
      trackEvent('utm_site_read', { readable: data.readable ? 'yes' : 'no' });
    } catch (err) {
      setSiteError((err as Error).message);
    } finally {
      setReading(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  const suggestions = useMemo(() => (profile ? suggestCampaigns({ type: mine.type, city: mine.city }, preset) : []), [profile, mine.type, mine.city, preset]);

  const built = useMemo(() => buildLink(f), [f]);
  const savedSources = useMemo(() => saved.map((s) => s.source), [saved]);
  const issues = useMemo(() => checkLink(f, { preset, onOwnSite, savedSources }), [f, preset, onOwnSite, savedSources]);
  const channel = channelFor(f.source, f.medium);
  const typeLabel = labelFor(mine.type as never) || 'not given';

  const fixCtx: FixContext = useMemo(() => {
    const goodChannel = preset ? channelFor(preset.source, preset.medium) : channel;
    return {
      toolName: 'UTM Builder',
      vars: {
        url: f.landing.trim() || 'not given',
        host: f.landing.replace(/^https?:\/\//i, '').split('/')[0] || 'not given',
        platform: 'not checked (this tool does not read the site platform)',
        date: new Date().toISOString().slice(0, 10),
        link: built?.url ?? 'not built yet',
        source: f.source || '(empty)',
        medium: f.medium || '(empty)',
        campaign: f.campaign || '(empty)',
        preset: preset?.label ?? 'something else',
        channel,
        goodSource: preset?.source || 'a known platform name',
        goodMedium: preset?.medium || 'a GA4-friendly medium',
        goodChannel,
        businessType: typeLabel,
        city: mine.city || 'my city (ask me)',
      },
      profile: profile ? profileLines({ ...profile, name: mine.name || profile.name, about: mine.about, type: mine.type as never, typeLabel, city: mine.city }) : ['Business: not given (ask me what I sell and where)'],
      facts: [
        `Landing page: ${f.landing.trim() || 'not given'}`,
        `Where the link will be used: ${preset?.label ?? 'something else'}`,
        `utm_source=${f.source || '(empty)'}, utm_medium=${f.medium || '(empty)'}, utm_campaign=${f.campaign || '(empty)'}, utm_term=${f.term || '(empty)'}, utm_content=${f.content || '(empty)'}, utm_id=${f.id || '(empty)'}`,
        `Final link: ${built?.url ?? 'not built yet'}`,
        `GA4 default channel it should land in: ${channel}`,
      ],
    };
  }, [f, built, preset, channel, profile, mine, typeLabel]);

  const fixItems: FixItem[] = useMemo(
    () => issues.map((i) => renderFix(TOOL, i.id, i.status, i.found, fixCtx)).filter((x): x is FixItem => !!x),
    [issues, fixCtx],
  );

  function formatFix() {
    setF((cur) => ({ ...cur, source: cleanValue(cur.source), medium: cleanValue(cur.medium), campaign: cleanValue(cur.campaign), term: cleanValue(cur.term), content: cleanValue(cur.content), id: cleanValue(cur.id) }));
  }

  function save() {
    if (!built) return;
    const entry: SavedLink = {
      id: String(Date.now()),
      label: label_.trim() || f.campaign || 'My link',
      url: built.url,
      source: f.source,
      medium: f.medium,
      campaign: f.campaign,
      channel,
      created: new Date().toISOString().slice(0, 10),
    };
    persist([entry, ...saved].slice(0, 200));
    setLabel('');
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
    trackEvent('utm_link_saved', { preset: presetKey });
  }

  const bulkRows = useMemo(() => (bulkText.trim() ? buildBulk(bulkText, preset, { landing: f.landing, onOwnSite }) : []), [bulkText, preset, f.landing, onOwnSite]);
  const bulkCsv = useMemo(
    () => toCsv([[...BULK_HEADER, 'final_link', 'ga4_channel', 'warnings'], ...bulkRows.map((r) => [r.fields.landing, r.fields.campaign, r.fields.content, r.fields.term, r.fields.source, r.fields.medium, r.link, r.channel, r.issues.map((i) => i.id).join(' | ')])]),
    [bulkRows],
  );

  const sheet = () => namingSheet({ name: mine.name || profile?.name, type: mine.type, typeLabel, city: mine.city });
  const failing = issues.filter((i) => i.status === 'fail').length;

  return (
    <div className="flex flex-col gap-8">
      {/* 1. Business first (owner rule) */}
      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Step 1: your website</p>
        {!profile ? (
          <form onSubmit={readSite} className="mt-2 flex flex-col gap-3" aria-label="Your website">
            <p className="text-sm text-slate-600">We read your home page once to learn what you sell and where, so the campaign names fit your business. Nothing is saved.</p>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
              <div>
                <label htmlFor="utm-site" className={label}>Your website</label>
                <input id="utm-site" required inputMode="url" maxLength={200} value={site} onChange={(e) => setSite(e.target.value)} placeholder="e.g. yourshop.com" className={`${input} mt-1`} />
              </div>
              <button type="submit" disabled={reading} className="self-end inline-flex items-center justify-center gap-2 rounded-xl bg-royal-blue px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">
                {reading ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <Globe className="w-5 h-5" aria-hidden="true" />}
                {reading ? 'Reading…' : 'Read my website'}
              </button>
            </div>
            <Turnstile onToken={setCaptcha} resetKey={captchaReset} />
            {siteError && <p role="alert" className="text-sm font-semibold text-red-700">{siteError}</p>}
            <button
              type="button"
              onClick={() => { setProfile({ name: '', about: '', type: '', typeLabel: '', typeSource: 'unknown', typeReason: '', city: '', citySource: 'unknown', phones: [], fromWebsite: false }); setEditing(true); }}
              className="self-start text-sm font-semibold text-royal-blue hover:underline"
            >
              I would rather type my business details
            </button>
          </form>
        ) : (
          <div className="mt-2">
            <div className="flex items-start gap-3">
              <Building2 className="w-6 h-6 text-royal-blue shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                {profile.fromWebsite ? (
                  <>
                    <p className="text-lg font-bold text-slate-900 break-words">{mine.name || profile.name}</p>
                    <p className="text-sm text-slate-700">{typeLabel}{mine.city ? ` · ${mine.city}` : ''}</p>
                    {mine.about && <p className="mt-1 text-sm text-slate-600 break-words">{mine.about}</p>}
                    {profile.typeReason && !editing && <p className="mt-1 text-xs text-slate-500">Why we think so: {profile.typeReason}</p>}
                  </>
                ) : (
                  <p className="text-sm text-slate-700">We could not read that site (or you chose to type). Tell us about your business below.</p>
                )}
              </div>
              <button type="button" onClick={() => setEditing(!editing)} className="inline-flex items-center gap-1 text-sm font-semibold text-royal-blue hover:underline shrink-0">
                <Pencil className="w-4 h-4" aria-hidden="true" /> {editing ? 'Done' : 'Not right? Edit'}
              </button>
            </div>
            {editing && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input aria-label="Your business name" value={mine.name} onChange={(e) => setMine({ ...mine, name: e.target.value })} placeholder="Your business name" maxLength={100} className={input} />
                <select aria-label="Your business type" value={mine.type} onChange={(e) => setMine({ ...mine, type: e.target.value })} className={input}>
                  <option value="">Your business type</option>
                  {BUSINESS_TYPES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
                <input aria-label="Your city" value={mine.city} onChange={(e) => setMine({ ...mine, city: e.target.value })} placeholder="Your city" maxLength={60} className={input} />
                <input aria-label="What you sell" value={mine.about} onChange={(e) => setMine({ ...mine, about: e.target.value })} placeholder="What you sell, in one line" maxLength={200} className={input} />
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. Builder */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Step 2: build the link</p>
          <div className="inline-flex rounded-xl border border-slate-200 p-1 text-sm font-semibold" role="tablist" aria-label="Single or bulk">
            {(['single', 'bulk'] as const).map((m) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`rounded-lg px-4 py-1.5 ${mode === m ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
                {m === 'single' ? 'One link' : 'Many links (CSV)'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4">
          <div>
            <label htmlFor="utm-preset" className={label}>Where will this link be used?</label>
            <select id="utm-preset" value={presetKey} onChange={(e) => pickPreset(e.target.value)} className={`${input} mt-1`}>
              {PRESETS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
            </select>
            {preset && <p className="mt-2 text-sm text-slate-600">{preset.note}</p>}
          </div>
          {preset?.dynamic && (
            <label className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
              <input type="checkbox" className="mt-1" checked={dynamicOn} onChange={(e) => toggleDynamic(e.target.checked)} />
              <span>
                <strong>{preset.dynamic.label}.</strong> {preset.dynamic.help}{' '}
                <a href={preset.dynamic.helpUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-royal-blue hover:underline">Official help <ExternalLink className="w-3 h-3" aria-hidden="true" /></a>
              </span>
            </label>
          )}
          <div>
            <label htmlFor="utm-landing" className={label}>Landing page (where people should arrive)</label>
            <input id="utm-landing" inputMode="url" value={f.landing} onChange={(e) => set('landing', e.target.value)} placeholder="https://yourshop.com/offer?ref=abc#plans" className={`${input} mt-1`} />
            {built && (built.replaced.length > 0 || built.kept > 0 || built.hasFragment) && (
              <p className="mt-1 text-xs text-slate-500">
                {built.kept > 0 && `Your other parameters stay. `}
                {built.hasFragment && `The #section part stays at the very end. `}
                {built.replaced.length > 0 && `Old ${[...new Set(built.replaced)].join(', ')} replaced by the new values.`}
              </p>
            )}
          </div>
        </div>

        {mode === 'single' ? (
          <>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="utm-source" className={label}>utm_source (the platform)</label>
                <input id="utm-source" value={f.source} onChange={(e) => set('source', e.target.value)} placeholder="facebook" className={`${input} mt-1`} />
              </div>
              <div>
                <label htmlFor="utm-medium" className={label}>utm_medium (the type of link)</label>
                <input id="utm-medium" list="utm-mediums" value={f.medium} onChange={(e) => set('medium', e.target.value)} placeholder="paid_social" className={`${input} mt-1`} />
                <datalist id="utm-mediums">{MEDIUM_HINTS.map((m) => <option key={m} value={m} />)}</datalist>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="utm-campaign" className={label}>utm_campaign (this promotion)</label>
                <input id="utm-campaign" value={f.campaign} onChange={(e) => set('campaign', e.target.value)} placeholder="e.g. pune-clinic-leads-dec26" className={`${input} mt-1`} />
                {suggestions.length > 0 && (
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    Ideas for {mine.name || 'your business'}:
                    {suggestions.map((s) => (
                      <button key={s} type="button" onClick={() => set('campaign', s)} className="rounded-full border border-slate-200 px-3 py-1 font-semibold text-slate-700 hover:border-royal-blue hover:text-royal-blue">{s}</button>
                    ))}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="utm-content" className={label}>utm_content (which ad or button, optional)</label>
                <input id="utm-content" value={f.content} onChange={(e) => set('content', e.target.value)} placeholder="e.g. video-1" className={`${input} mt-1`} />
              </div>
              <div>
                <label htmlFor="utm-term" className={label}>utm_term (keyword or ad set, optional)</label>
                <input id="utm-term" value={f.term} onChange={(e) => set('term', e.target.value)} placeholder="e.g. women-25-35" className={`${input} mt-1`} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="utm-id" className={label}>utm_id (campaign ID, optional)</label>
                <input id="utm-id" value={f.id} onChange={(e) => set('id', e.target.value)} className={`${input} mt-1`} />
              </div>
            </div>
            <label className="mt-4 flex items-start gap-3 text-sm text-slate-700">
              <input type="checkbox" className="mt-1" checked={onOwnSite} onChange={(e) => setOnOwnSite(e.target.checked)} />
              <span>This link will sit on my own website (menu, banner or button)</span>
            </label>

            {/* Output */}
            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5" aria-live="polite">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Your link</p>
              {built ? (
                <>
                  <p className="mt-2 break-all rounded-xl bg-white border border-slate-200 p-3 text-sm text-slate-900 font-mono">{built.url}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <CopyButton text={built.url} label="Copy link" event={{ tool: TOOL, check: 'link' }} />
                    <button type="button" onClick={formatFix} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-white">
                      <Wand2 className="w-3.5 h-3.5" aria-hidden="true" /> Fix formatting for me
                    </button>
                    <input aria-label="Name for this link" value={label_} onChange={(e) => setLabel(e.target.value)} placeholder="Name it (optional)" maxLength={60} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" />
                    <button type="button" onClick={save} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700">
                      {justSaved ? <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> : <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />}
                      {justSaved ? 'Saved' : 'Save to my list'}
                    </button>
                  </div>
                  <p className="mt-3 text-sm text-slate-700">
                    <strong>What GA4 will show:</strong>{' '}
                    {f.source && f.medium ? (
                      <>source / medium <code className="rounded bg-white px-1.5 py-0.5 border border-slate-200">{f.source.toLowerCase()} / {f.medium.toLowerCase()}</code>, and it should land in the <strong>{channel}</strong> channel
                        {channel === 'Unassigned' && preset?.offline ? ' (normal for printed links: use the Source / medium report)' : ''}.</>
                    ) : 'fill source and medium to see the channel.'}{' '}
                    <a href="https://support.google.com/analytics/answer/9756891" target="_blank" rel="noopener noreferrer" className="text-royal-blue font-semibold hover:underline">Google’s channel rules</a>.
                    {' '}This is our reading of those rules; confirm in GA4 under Reports, Acquisition, Traffic acquisition.
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm text-slate-600">Add your landing page address above to see the link.</p>
              )}
            </div>

            {/* Warnings -> Fix Kit */}
            {built && (
              <div className="mt-6">
                {fixItems.length === 0 ? (
                  <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 className="w-5 h-5" aria-hidden="true" /> No problems found with this link.</p>
                ) : (
                  <>
                    <h2 className="text-xl font-extrabold text-slate-900">Fix Kit: {fixItems.length} thing{fixItems.length > 1 ? 's' : ''} to check{failing ? ` (${failing} serious)` : ''}</h2>
                    <p className="mt-1 mb-3 text-sm text-slate-600">Each one has what is wrong, click-by-click steps and an AI prompt already filled with your link and business.</p>
                    <FixKit items={fixItems} tool={TOOL} />
                  </>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="mt-4">
            <label htmlFor="utm-bulk" className={label}>One link per line</label>
            <p className="mt-1 text-xs text-slate-500">
              Columns: <code>landing_url, campaign, content, term, source, medium</code>. Leave landing, source or medium empty to use the ones above. You can paste straight from Excel or Google Sheets.
            </p>
            <textarea id="utm-bulk" rows={6} value={bulkText} onChange={(e) => setBulkText(e.target.value)} placeholder={'https://yourshop.com/offer,pune-leads-dec26,video-1\n,pune-leads-dec26,carousel-2'} className={`${input} mt-2 font-mono text-sm`} />
            {bulkRows.length > 0 && (
              <>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => { download('utm-links.csv', bulkCsv); trackEvent('utm_bulk_download', { rows: bulkRows.length }); }} className="inline-flex items-center gap-1.5 rounded-lg bg-royal-blue px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700">
                    <Download className="w-3.5 h-3.5" aria-hidden="true" /> Download CSV ({bulkRows.length})
                  </button>
                  <CopyButton text={bulkRows.map((r) => r.link).filter(Boolean).join('\n')} label="Copy all links" />
                </div>
                <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-left text-slate-600"><tr><th className="p-3">Link</th><th className="p-3">GA4 channel</th><th className="p-3">Warnings</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {bulkRows.map((r, i) => (
                        <tr key={i} className="align-top">
                          <td className="p-3 break-all font-mono text-xs max-w-[320px]">{r.link || <span className="text-red-700">Not a full web address</span>}</td>
                          <td className="p-3 whitespace-nowrap">{r.channel}</td>
                          <td className="p-3 text-xs text-slate-700">{r.issues.length ? r.issues.map((x) => x.id).join(', ') : 'none'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-xs text-slate-500">Switch to “One link” and type any row’s values to get the full Fix Kit for that warning.</p>
              </>
            )}
          </div>
        )}
      </section>

      {/* 3. Saved links + naming sheet */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-slate-900">My saved links ({saved.length})</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!saved.length} onClick={() => download('my-utm-links.csv', savedToCsv(saved))} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40">
              <Download className="w-3.5 h-3.5" aria-hidden="true" /> Links CSV
            </button>
            <button type="button" onClick={() => { download('utm-naming-convention.txt', sheet(), 'text/plain'); trackEvent('utm_naming_sheet', { business: profile ? 'yes' : 'no' }); }} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700">
              <Download className="w-3.5 h-3.5" aria-hidden="true" /> Naming-convention sheet
            </button>
          </div>
        </div>
        <p className="mt-1 text-xs text-slate-500">Saved only in this browser (not on our servers). Clearing your browser data removes them.</p>
        {saved.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">Nothing saved yet. Build a link and press “Save to my list”.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {saved.map((s) => (
              <li key={s.id} className="flex items-start gap-3 rounded-xl border border-slate-100 p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 break-words">{s.label} <span className="font-normal text-slate-500">· {s.source} / {s.medium} · {s.channel}</span></p>
                  <p className="mt-1 break-all font-mono text-xs text-slate-600">{s.url}</p>
                </div>
                <CopyButton text={s.url} label="Copy" />
                <button type="button" aria-label={`Delete ${s.label}`} onClick={() => persist(saved.filter((x) => x.id !== s.id))} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 4. Soft CTA */}
      <section className="rounded-2xl bg-slate-900 p-6 text-white">
        <h2 className="text-xl font-extrabold">Tracked links are only half the job</h2>
        <p className="mt-2 text-slate-300 text-sm">Once the source is clear, check that the enquiry itself is not getting lost. The free Lead Leak Checker looks at your tracking, forms and WhatsApp button. Or book a free call and we will look at your ads and tracking together.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/tools/lead-leak-checker" onClick={() => trackEvent('tool_cta_click', { tool: TOOL, cta: 'lead_leak_checker' })} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 font-bold text-slate-900 hover:bg-emerald-300">
            Run the Lead Leak Checker <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <a href={CAL} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('booking_click', { tool: TOOL, location: 'utm_builder' })} className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-5 py-3 font-bold text-white hover:bg-slate-800">
            Book a free audit call <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
}
