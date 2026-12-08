// Fills a FixTemplate with one visitor's data and builds the copy-paste AI prompt.
// The prompt always has ROLE, CONTEXT, TASK, CONSTRAINTS and OUTPUT FORMAT, so it works the same in
// ChatGPT, Claude and Gemini. Server-only use is fine; it has no Node dependencies.
import type { FixContext, FixItem, FixStatus, FixTemplate, PlatformKey } from './types';
import { getTemplate } from './templates';

export function fill(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => (vars[k] !== undefined ? vars[k] : 'not found'));
}

function pick(v: FixTemplate['title'], status: 'warn' | 'fail'): string {
  if (typeof v === 'string') return v;
  return v[status] ?? v.fail ?? v.warn ?? '';
}

const SHARED_CONSTRAINTS = [
  'Fit every answer to my business (above): the words my customers use, what a real lead means for me, and the pages they visit. If the business details look wrong, ask me before going on.',
  'Do not guess. If you need something you do not know (my login access, theme name, plugin list, form tool, which page my ads send people to, a screenshot), first list the exact questions, then stop and wait for my answers.',
  'I am not technical. Write click-by-click steps with the exact menu names, say where each button is, and explain any term in one short line.',
  'Use only current, official Google, Meta and platform features. If a menu name may have changed recently, say so and tell me what to look for instead.',
  'I am in India: use ₹ for money, Indian mobile numbers in +91 format (10 digits starting 6-9), and remember most of my customers reach me on WhatsApp and on mobile data.',
  'Do not invent numbers, benchmarks or results. If you mention a figure, name its source.',
  'Never ask me to paste passwords, API secrets or access tokens into this chat.',
];

const SHARED_OUTPUT = [
  'First, the questions you need answered (if any). Then stop until I reply.',
  'Then numbered steps, one action per step.',
  'Any code in a code block, with the exact place to paste it.',
  'A final "Test and verify" step that tells me how to confirm it works.',
  'A short list of common mistakes to avoid.',
];

export function buildPrompt(tpl: FixTemplate, ctx: FixContext, status: 'warn' | 'fail', found: string): string {
  const v: Record<string, string> = { ...ctx.vars, found };
  const constraints = [...(tpl.prompt.constraints ?? []).map((c) => fill(c, v)), ...SHARED_CONSTRAINTS];
  const output = [...SHARED_OUTPUT.slice(0, 4), ...(tpl.prompt.output ?? []).map((o) => fill(o, v)), SHARED_OUTPUT[4]];
  const lines = [
    'ROLE',
    `You are ${fill(tpl.prompt.role, v)}. You explain things simply to small business owners in India.`,
    '',
    'CONTEXT',
    `- My website: ${v.url}`,
    `- Built on: ${v.platform}`,
    ...ctx.profile.map((l) => `- ${l}`),
    `- I ran the free ${ctx.toolName} by Veloxis Global on ${v.date}. It reads the public HTML of the page (and of the Google Tag Manager container, if any). It found:`,
    ...ctx.facts.map((f) => `  • ${f}`),
    `- The problem to fix now: ${pick(tpl.title, status)} (${status === 'fail' ? 'Fail' : 'Warning'})`,
    `- Exactly what the checker saw: ${found}`,
    '',
    'TASK',
    fill(tpl.prompt.task, v),
    '',
    'CONSTRAINTS',
    ...constraints.map((c) => `- ${c}`),
    '',
    'OUTPUT FORMAT',
    ...output.map((o, i) => `${i + 1}. ${o}`),
    `   For the test step: ${fill(tpl.prompt.verify, v)}`,
  ];
  return lines.join('\n');
}

export function stepsFor(tpl: FixTemplate, platform: PlatformKey | undefined): string[] {
  if (platform && tpl.steps[platform]) return tpl.steps[platform]!;
  if (platform === 'woocommerce' && tpl.steps.wordpress) return tpl.steps.wordpress;
  return tpl.steps.default;
}

/** Returns the filled Fix Kit item for one check, or null for pass/info or when no template exists. */
export function renderFix(
  toolSlug: string,
  checkId: string,
  status: FixStatus,
  found: string,
  ctx: FixContext,
  platform?: PlatformKey,
): FixItem | null {
  if (status === 'pass' || status === 'info') return null;
  const tpl = getTemplate(toolSlug, checkId);
  if (!tpl) return null;
  const v: Record<string, string> = { ...ctx.vars, found };
  return {
    id: tpl.id,
    status,
    title: fill(pick(tpl.title, status), v),
    problem: fill(pick(tpl.problem, status), v),
    found,
    why: fill(tpl.why, v),
    sources: tpl.sources,
    steps: stepsFor(tpl, platform).map((s) => fill(s, v)),
    prompt: buildPrompt(tpl, ctx, status, found),
  };
}
