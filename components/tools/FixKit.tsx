'use client';

import React, { useState } from 'react';
import { ChevronDown, Copy, Check, ExternalLink, XCircle, AlertTriangle } from 'lucide-react';
import { trackEvent } from '../../lib/analytics';
import type { FixItem } from '../../lib/fix-kit/types';

/**
 * Fix Kit (shared by every free tool): one accordion row per Warning or Fail, each with
 * (a) what is wrong + why it matters + official sources, (b) click-by-click steps,
 * (c) a detailed AI prompt with a Copy button. Items arrive already filled in by the server.
 */
export function CopyButton({ text, label = 'Copy prompt', event, className = '' }: { text: string; label?: string; event?: Record<string, string>; className?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    if (event) trackEvent('fix_kit_prompt_copied', event);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button
      type="button"
      onClick={copy}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${copied ? 'bg-emerald-600 text-white' : 'bg-royal-blue text-white hover:bg-blue-700'} ${className}`}
      aria-live="polite"
    >
      {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

function FixRow({ item, tool, open, onToggle }: { item: FixItem; tool: string; open: boolean; onToggle: () => void }) {
  const fail = item.status === 'fail';
  const panelId = `fix-${item.id}`;
  return (
    <li className={`rounded-2xl border bg-white ${fail ? 'border-red-200' : 'border-amber-200'}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="w-full flex items-center gap-3 text-left p-4 sm:p-5"
      >
        {fail ? <XCircle className="w-5 h-5 text-red-600 shrink-0" aria-label="Fail" /> : <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" aria-label="Warning" />}
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-slate-900">{item.title}</span>
          <span className="block text-sm text-slate-600 mt-0.5">{item.problem}</span>
        </span>
        <ChevronDown className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div id={panelId} className="px-4 sm:px-5 pb-5 flex flex-col gap-5 border-t border-slate-100 pt-4">
          <section>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">1. What is wrong and why it matters</h4>
            <p className="mt-2 text-sm text-slate-500 break-words"><strong className="text-slate-700">What we found:</strong> {item.found}</p>
            <p className="mt-2 text-sm text-slate-700 leading-relaxed">{item.why}</p>
            <ul className="mt-2 flex flex-col gap-1">
              {item.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-royal-blue font-semibold hover:underline">
                    {s.label} <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">2. How to fix it</h4>
            <ol className="mt-2 flex flex-col gap-2 list-decimal pl-5 text-sm text-slate-800 leading-relaxed">
              {item.steps.map((s, i) => <li key={i} className="break-words">{s}</li>)}
            </ol>
          </section>
          <section>
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">3. AI prompt (works in ChatGPT, Claude, Gemini)</h4>
              <CopyButton text={item.prompt} event={{ tool, check: item.id }} />
            </div>
            <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-900 text-slate-100 text-xs leading-relaxed p-4">{item.prompt}</pre>
            <p className="mt-2 text-xs text-slate-500">Pre-filled with your site’s data. Paste it into any AI chat and answer its questions first.</p>
          </section>
        </div>
      )}
    </li>
  );
}

export function FixKit({ items, tool }: { items: FixItem[]; tool: string }) {
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);
  if (!items.length) return null;
  return (
    <ul className="flex flex-col gap-3">
      {items.map((it) => (
        <FixRow key={it.id} item={it} tool={tool} open={open === it.id} onToggle={() => setOpen(open === it.id ? null : it.id)} />
      ))}
    </ul>
  );
}
