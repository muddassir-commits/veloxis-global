'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search, Wrench, X } from 'lucide-react';
import { freeTools, toolCategories, type FreeTool, type ToolCategoryId } from '../../data/tools';

type Filter = 'all' | ToolCategoryId;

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

function ToolCard({ t, Heading }: { t: FreeTool; Heading: 'h3' | 'h2' }) {
  if (t.status === 'live' && t.href) {
    return (
      <Link href={t.href} className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-royal-blue hover:shadow-md transition flex flex-col">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Live · Free</span>
        <Heading className="mt-2 font-bold text-slate-900 text-base">{t.name}</Heading>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed flex-1">{t.desc}</p>
        <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-royal-blue">
          Use the tool <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </Link>
    );
  }
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5">
      <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-500">
        <Wrench className="w-3.5 h-3.5" aria-hidden="true" /> Coming soon
      </span>
      <Heading className="mt-2 font-bold text-slate-700 text-base">{t.name}</Heading>
      <p className="mt-2 text-sm text-slate-500 leading-relaxed">{t.desc}</p>
    </div>
  );
}

export function ToolsDirectory() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Filter>('all');
  const [liveOnly, setLiveOnly] = useState(false);

  const words = useMemo(() => norm(q).split(/\s+/).filter(Boolean), [q]);
  const pool = useMemo(
    () => freeTools.filter((t) => (!liveOnly || t.status === 'live') && (cat === 'all' || t.cats.includes(cat)) && matches(t, words)),
    [words, cat, liveOnly],
  );
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: freeTools.length };
    for (const k of toolCategories) c[k.id] = freeTools.filter((t) => t.cats.includes(k.id)).length;
    return c;
  }, []);

  // Grouped view (by home category) when nothing is searched and no single category is picked.
  const grouped = !words.length && cat === 'all';

  const chip = (id: Filter, label: string) => (
    <button
      key={id}
      type="button"
      onClick={() => setCat(id)}
      aria-pressed={cat === id}
      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
        cat === id ? 'border-royal-blue bg-royal-blue text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
      }`}
    >
      {label} <span className={cat === id ? 'text-blue-100' : 'text-slate-400'}>{counts[id]}</span>
    </button>
  );

  return (
    <div className="mt-10">
      <div className="sticky top-[84px] lg:top-[88px] z-10 -mx-gutter px-gutter py-3 bg-white/95 backdrop-blur border-b border-slate-100">
        <label htmlFor="tool-search" className="sr-only">Search free tools</label>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" aria-hidden="true" />
          <input
            id="tool-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search tools: pixel, GA4, sitemap, ROAS, negative keywords, Instagram bio…"
            className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-12 pr-11 text-base text-slate-900 placeholder:text-slate-400 focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20"
          />
          {q && (
            <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700">
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto lg:flex-wrap pb-1" role="group" aria-label="Filter by category">
          {chip('all', 'All')}
          {toolCategories.map((c) => chip(c.id, c.name))}
        </div>
        <label className="mt-2 inline-flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
          <input type="checkbox" checked={liveOnly} onChange={(e) => setLiveOnly(e.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-royal-blue" />
          Show only tools you can use now
        </label>
      </div>

      <p className="mt-5 text-sm text-slate-500" aria-live="polite">
        {pool.length} {pool.length === 1 ? 'tool' : 'tools'}
        {words.length ? ` for “${q.trim()}”` : ''}
        {cat !== 'all' ? ` in ${toolCategories.find((c) => c.id === cat)?.name}` : ''}
      </p>

      {pool.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
          <p className="font-semibold text-slate-800">No tool matches that yet.</p>
          <p className="mt-1 text-sm text-slate-600">Try a shorter word, or pick &ldquo;All&rdquo;. Need help with it now? Our team can check it for you.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => { setQ(''); setCat('all'); setLiveOnly(false); }} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-white">
              Show all tools
            </button>
            <Link href="/free-audit" className="rounded-xl bg-royal-blue px-4 py-2 text-sm font-bold text-white hover:opacity-90">Get a free audit</Link>
          </div>
        </div>
      ) : grouped ? (
        toolCategories.map((c) => {
          const list = sortLiveFirst(pool.filter((t) => t.cats[0] === c.id));
          if (!list.length) return null;
          return (
            <section key={c.id} id={c.id} className="mt-10 scroll-mt-64" aria-labelledby={`h-${c.id}`}>
              <h2 id={`h-${c.id}`} className="text-2xl font-extrabold text-slate-900">{c.name}</h2>
              <p className="mt-1 text-slate-600">{c.desc}</p>
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {list.map((t) => <ToolCard key={t.slug} t={t} Heading="h3" />)}
              </div>
            </section>
          );
        })
      ) : (
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortLiveFirst(pool).map((t) => <ToolCard key={t.slug} t={t} Heading="h2" />)}
        </div>
      )}
    </div>
  );
}
