import React from 'react';

// The "build meter": one tick per tool, green = live now, grey = coming soon. Live ticks come first.
// Every count comes straight from data/tools.ts, so it can never claim more than is built.
export function ToolMeter({
  live,
  total,
  tone = 'light',
  size = 'sm',
  className = '',
}: {
  live: number;
  total: number;
  tone?: 'light' | 'dark';
  size?: 'sm' | 'lg';
  className?: string;
}) {
  const on = tone === 'dark' ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.45)]' : 'bg-emerald-500';
  const off = tone === 'dark' ? 'bg-white/10' : 'bg-slate-200';
  return (
    <span
      role="img"
      aria-label={`${live} of ${total} tools live now`}
      className={`flex w-full ${size === 'lg' ? 'h-7 gap-[2px] sm:gap-[3px]' : 'h-2 gap-[3px]'} ${className}`}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`meter-tick flex-1 rounded-[2px] ${i < live ? on : off}`}
          style={{ ['--tick-i' as string]: i } as React.CSSProperties}
        />
      ))}
    </span>
  );
}
