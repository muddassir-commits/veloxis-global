'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown, Hammer, Search, X } from 'lucide-react';
import { freeTools, toolCategories, toolPacks, type FreeTool, type ToolCategoryId, type ToolPack } from '../../data/tools';
import { PackIcon, ToolIcon } from './icons';
import { ToolMeter } from './ToolMeter';

const bySlug = new Map(freeTools.map((t) => [t.slug, t]));

function norm(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9₹ ]+/g, ' ');
}

function matches(t: FreeTool, words: string[]) {
  if (!words.length) return true;
  const cats = t.cats.map((c) => toolCategories.find((x) => x.id === c)?.name ?? '').join(' ');
  const hay = norm(`${t.name} ${t.desc} ${t.tags ?? ''} ${cats}`);
  return words.every((w) => hay.includes(w));
}

// Live tools first, then the rest in catalogue order.
function sortLiveFirst(list: FreeTool[]) {
  return [...list].sort((a, b) => (a.status === b.status ? 0 : a.status === 'live' ? -1 : 1));
}

function packTools(p: ToolPack) {
  return p.slugs.map((sl) => bySlug.get(sl)).filter((t): t is FreeTool => !!t);
}

function packLive(p: ToolPack) {
  return packTools(p).filter((t) => t.status === 'live').length;
}

function shortPackName(p: ToolPack) {
  return p.name.replace(/ pack$/, '');
}

function ToolCard({ t }: { t: FreeTool }) {
  if (t.status === 'live' && t.href) {
    return (
      <Link
        href={t.href}
        className="spotlight group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition duration-300 hover:-translate-y-0.5 hover:border-royal-blue/40 hover:shadow-[0_14px_36px_-12px_rgba(37,99,235,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-blue focus-visible:ring-offset-2 motion-reduce:transform-none motion-reduce:transition-none"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-royal-blue ring-1 ring-inset ring-blue-100 transition-colors group-hover:bg-royal-blue group-hover:text-white">
            <ToolIcon tool={t} className="h-5 w-5" />
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            Live
          </span>
        </div>
        <h3 className="mt-4 text-[17px] font-bold leading-snug text-slate-900">{t.name}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{t.desc}</p>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-slate-500">Free · No sign-up</span>
          <span className="inline-flex items-center gap-1 text-sm font-bold text-royal-blue">
            Open tool <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </Link>
    );
  }
  return (
    <div className="flex flex-col rounded-2xl border border-dashed border-slate-300 bg-slate-100/50 p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-slate-400 ring-1 ring-inset ring-slate-200">
          <ToolIcon tool={t} className="h-5 w-5" />
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 ring-1 ring-inset ring-slate-200">
          <Hammer className="h-3 w-3" aria-hidden="true" />
          Coming soon
        </span>
      </div>
      <h3 className="mt-4 text-[17px] font-bold leading-snug text-slate-600">
        {t.name}
        <span className="sr-only"> (coming soon, not available yet)</span>
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-500">{t.desc}</p>
    </div>
  );
}

export function ToolsDirectory() {
  const [q, setQ] = useState('');
  const [pack, setPack] = useState<string>('all');
  const [topic, setTopic] = useState<'all' | ToolCategoryId>('all');
  const [liveOnly, setLiveOnly] = useState(false);

  const words = useMemo(() => norm(q).split(/\s+/).filter(Boolean), [q]);
  const activePack = pack === 'all' ? undefined : toolPacks.find((p) => p.id === pack);
  const pool = useMemo(
    () =>
      freeTools.filter(
        (t) =>
          (!liveOnly || t.status === 'live') &&
          (!activePack || activePack.slugs.includes(t.slug)) &&
          (topic === 'all' || t.cats.includes(topic)) &&
          matches(t, words),
      ),
    [words, activePack, topic, liveOnly],
  );
  const filtered = !!words.length || pack !== 'all' || topic !== 'all' || liveOnly;

  // Pack view (a tool can show in several packs) unless the visitor searches or picks a topic.
  const grouped = !words.length && topic === 'all';
  const shownPacks = activePack ? [activePack] : toolPacks;

  const clearAll = () => {
    setQ('');
    setPack('all');
    setTopic('all');
    setLiveOnly(false);
  };

  const pickPack = (id: string) => {
    setPack(id);
    const el = document.getElementById('tool-results');
    if (el) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const topicName = topic === 'all' ? '' : toolCategories.find((c) => c.id === topic)?.name;

  return (
    <div>
      {/* Pack shelf: every pack at a glance, with how much of it is built. */}
      <section aria-labelledby="packs-heading" className="pt-14 sm:pt-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[12px] uppercase tracking-[0.1em] text-royal-blue">Tool packs</p>
            <h2 id="packs-heading" className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Pick the job you need done
            </h2>
          </div>
          <p className="max-w-lg text-sm text-slate-600 lg:text-right">Each pack holds the tools for one job. A tool can sit in more than one pack.</p>
        </div>

        <ul className="mt-7 grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
          {toolPacks.map((p) => {
            const liveN = packLive(p);
            const total = packTools(p).length;
            const active = pack === p.id;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => pickPack(active ? 'all' : p.id)}
                  aria-pressed={active}
                  className={`spotlight group flex h-full w-full flex-col rounded-2xl border p-3 sm:p-5 text-left transition duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-blue focus-visible:ring-offset-2 ${
                    active
                      ? 'border-royal-blue bg-white shadow-[0_14px_36px_-12px_rgba(37,99,235,0.35)] ring-1 ring-royal-blue'
                      : 'border-slate-200 bg-white hover:border-royal-blue/40 hover:shadow-[0_14px_36px_-16px_rgba(15,23,42,0.18)]'
                  }`}
                >
                  <span className="flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:gap-3">
                    <span
                      className={`grid h-9 w-9 sm:h-10 sm:w-10 shrink-0 place-items-center rounded-xl transition-colors ${
                        active ? 'bg-royal-blue text-white' : 'bg-[#0F172A] text-emerald-300 group-hover:bg-royal-blue group-hover:text-white'
                      }`}
                    >
                      <PackIcon name={p.icon} className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-bold leading-tight text-slate-900 sm:text-base">{shortPackName(p)}</span>
                      <span className="mt-0.5 block font-mono text-[11px] uppercase tracking-[0.06em] text-slate-500">
                        {liveN} of {total} live
                      </span>
                    </span>
                    <ArrowRight
                      className={`hidden h-4 w-4 shrink-0 transition-transform sm:block ${active ? 'rotate-90 text-royal-blue' : 'text-slate-400 group-hover:translate-x-0.5 group-hover:text-royal-blue'}`}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="mt-3 hidden text-sm leading-relaxed text-slate-600 sm:block">{p.desc}</span>
                  <span className="mt-auto block w-full pt-3 sm:pt-4"><ToolMeter live={liveN} total={total} /></span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Filter bar: stays under the header while scrolling the tools. */}
      <div
        id="tool-results"
        className="sticky top-[76px] lg:top-[88px] z-20 mt-12 scroll-mt-[84px] lg:scroll-mt-[96px] rounded-2xl border border-slate-200/80 bg-white/90 p-3 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.18)] backdrop-blur-xl sm:p-4"
      >
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <label htmlFor="tool-search" className="sr-only">Search free tools</label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="tool-search"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search: pixel, GA4, sitemap, ROAS, reviews, Instagram bio…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-11 pr-10 text-base text-slate-900 placeholder:text-slate-400 transition focus:border-royal-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-royal-blue/20"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative min-w-0 flex-1 lg:w-56 lg:flex-none">
              <label htmlFor="tool-topic" className="sr-only">Filter by topic</label>
              <select
                id="tool-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value as 'all' | ToolCategoryId)}
                className={`w-full appearance-none rounded-xl border py-2.5 pl-3.5 pr-9 text-sm font-semibold transition focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20 ${
                  topic === 'all' ? 'border-slate-200 bg-slate-50 text-slate-700' : 'border-royal-blue bg-blue-50 text-royal-blue'
                }`}
              >
                <option value="all">All topics</option>
                {toolCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={liveOnly}
              onClick={() => setLiveOnly((v) => !v)}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-2.5 pr-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-blue/40"
            >
              <span className={`relative h-5 w-9 rounded-full transition-colors ${liveOnly ? 'bg-emerald-500' : 'bg-slate-300'}`} aria-hidden="true">
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-[left] ${liveOnly ? 'left-[18px]' : 'left-0.5'}`} />
              </span>
              <span className="hidden sm:inline">Show only tools you can use now</span>
              <span className="sm:hidden">Live only</span>
            </button>
          </div>
        </div>

        <div className="relative mt-2.5">
          <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 lg:flex-wrap" role="group" aria-label="Filter by pack">
            {[{ id: 'all', label: 'All packs' }, ...toolPacks.map((p) => ({ id: p.id, label: shortPackName(p) }))].map((c) => {
              const on = pack === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setPack(c.id)}
                  aria-pressed={on}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-blue/40 ${
                    on ? 'bg-[#0F172A] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600" aria-live="polite">
          <span className="font-bold text-slate-900">{pool.length}</span> {pool.length === 1 ? 'tool' : 'tools'}
          {words.length ? <> for &ldquo;{q.trim()}&rdquo;</> : null}
          {activePack ? <> in {activePack.name}</> : null}
          {topicName ? <> on {topicName}</> : null}
          {liveOnly ? <>, live only</> : null}
        </p>
        {filtered && (
          <button type="button" onClick={clearAll} className="inline-flex items-center gap-1 text-sm font-bold text-royal-blue hover:underline">
            <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear filters
          </button>
        )}
      </div>

      {pool.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
            <Search className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-4 text-lg font-bold text-slate-900">No tool matches that yet.</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            Try a shorter word, or clear the filters. Need help with it now? Our team can check it for you.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={clearAll} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
              Show all tools
            </button>
            <Link href="/free-audit" className="rounded-xl bg-royal-blue px-4 py-2.5 text-sm font-bold text-white hover:opacity-90">
              Get a free audit
            </Link>
          </div>
        </div>
      ) : grouped ? (
        shownPacks.map((p) => {
          const all = packTools(p);
          const list = sortLiveFirst(all.filter((t) => !liveOnly || t.status === 'live'));
          if (!list.length) return null;
          const liveN = packLive(p);
          return (
            <section key={p.id} id={p.id} className="mt-12 scroll-mt-64" aria-labelledby={`h-${p.id}`}>
              <div className="grid gap-4 border-b border-slate-200 pb-5 md:grid-cols-[minmax(0,1fr)_260px] md:items-end">
                <div className="flex items-start gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#0F172A] text-emerald-300 shadow-[0_8px_20px_-8px_rgba(15,23,42,0.6)]">
                    <PackIcon name={p.icon} className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <h2 id={`h-${p.id}`} className="text-2xl font-extrabold tracking-tight text-slate-900">{p.name}</h2>
                    <p className="mt-1 text-slate-600">{p.desc}</p>
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-right font-mono text-[11px] uppercase tracking-[0.06em] text-slate-500">
                    <span className="font-bold text-emerald-700">{liveN}</span> of {all.length} tools live
                  </p>
                  <ToolMeter live={liveN} total={all.length} />
                </div>
              </div>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((t) => (
                  <ToolCard key={`${p.id}-${t.slug}`} t={t} />
                ))}
              </div>
              <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold text-slate-800">{p.dfy}</p>
                <Link
                  href="/free-audit"
                  className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-royal-blue hover:underline"
                >
                  Get a free audit <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </section>
          );
        })
      ) : (
        <section aria-labelledby="results-heading" className="mt-6">
          <h2 id="results-heading" className="sr-only">Matching tools</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sortLiveFirst(pool).map((t) => (
              <ToolCard key={t.slug} t={t} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
