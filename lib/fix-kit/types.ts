// Fix Kit: the standard every free tool uses for every Warning or Fail (owner rule, 9 Dec 2026).
// Each problem shows (a) what is wrong + why it matters, with official sources, (b) click-by-click fix
// steps, (c) a detailed copy-paste AI prompt pre-filled with the visitor's own data.
//
// Adding a tool = add one file in lib/fix-kit/templates/ exporting FixTemplate[] and register it in
// templates/index.ts. Text may use {variables}; renderFix() fills them from the tool's FixVars.

export type FixStatus = 'pass' | 'warn' | 'fail' | 'info';

export type PlatformKey = 'shopify' | 'wordpress' | 'woocommerce' | 'wix' | 'squarespace' | 'webflow' | 'custom';

export interface FixSource {
  label: string;
  /** Official Google, Meta, Cloudflare, WhatsApp, MDN or Government of India page only. */
  url: string;
}

export interface FixTemplate {
  /** Same id as the check it fixes, e.g. "meta-pixel". */
  id: string;
  /** Short problem title shown on the accordion, e.g. "Meta Pixel not found". Per status if they differ. */
  title: string | Partial<Record<'warn' | 'fail', string>>;
  /** What is wrong, 1-2 plain sentences. */
  problem: string | Partial<Record<'warn' | 'fail', string>>;
  /** Why it matters for leads, 1-2 plain sentences. No invented statistics. */
  why: string;
  sources: FixSource[];
  /** Click-by-click steps for a non-technical owner. `default` is required; platform lists override it. */
  steps: { default: string[] } & Partial<Record<PlatformKey, string[]>>;
  prompt: {
    /** "a senior Meta Ads tracking specialist" (the builder adds "You are"). */
    role: string;
    /** Exactly what the AI must produce. */
    task: string;
    /** Extra rules on top of the shared ones. */
    constraints?: string[];
    /** Extra output sections on top of the shared ones. */
    output?: string[];
    /** How to test that the fix worked (named tool + what to look for). */
    verify: string;
  };
}

/** Values every template can use: {url}, {host}, {platform}, {businessType}, {city}, {found}, plus tool-specific keys. */
export type FixVars = Record<string, string>;

/** What the UI and the PDF receive: a template with the visitor's data filled in. */
export interface FixItem {
  id: string;
  status: Exclude<FixStatus, 'pass' | 'info'>;
  title: string;
  problem: string;
  found: string;
  why: string;
  sources: FixSource[];
  steps: string[];
  prompt: string;
}

/** Context shared by every prompt of one result, filled in by the tool. */
export interface FixContext {
  toolName: string;
  vars: FixVars;
  /** The business profile (name, what it offers, type, city), see lib/tools/businessProfile.ts. */
  profile: string[];
  /** One line per thing the tool measured, e.g. "GA4: G-ABC123 found". Goes into every prompt. */
  facts: string[];
}
