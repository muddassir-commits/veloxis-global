// PDF of a full Lead Generation Plan: business, channel order, suggested budget split, 30-day plan, ad copy
// drafts and the Fix Kit for every channel (what + why + sources, steps, AI prompt). Same look and the same
// pdf-lib Helvetica approach as lib/tools/pdf.ts (Latin-1 only, so text goes through ascii()).
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { PDFFont, PDFPage } from 'pdf-lib';
import { ascii } from './pdf';
import type { PlanResult } from './lead-plan';

const A4: [number, number] = [595.28, 841.89];
const M = 48;
const INK = rgb(0.06, 0.09, 0.16);
const GREY = rgb(0.35, 0.4, 0.47);
const BLUE = rgb(0.15, 0.39, 0.92);
const GREEN = rgb(0.02, 0.59, 0.41);

// £ and other currency signs are outside Latin-1 Helvetica in pdf-lib's ascii() pass.
const pdfText = (s: string) => ascii(s.replace(/£/g, 'GBP ').replace(/÷/g, '/'));

class Writer {
  page!: PDFPage;
  y = 0;
  constructor(private doc: PDFDocument, public font: PDFFont, public bold: PDFFont, public mono: PDFFont) {
    this.newPage();
  }
  newPage() {
    this.page = this.doc.addPage(A4);
    this.y = A4[1] - M;
  }
  wrap(text: string, font: PDFFont, size: number, width: number): string[] {
    const out: string[] = [];
    for (const para of pdfText(text).split('\n')) {
      let line = '';
      for (const word of para.split(/(\s+)/)) {
        const next = line + word;
        if (font.widthOfTextAtSize(next, size) <= width) {
          line = next;
          continue;
        }
        if (line.trim()) out.push(line.trimEnd());
        let w = word.trimStart();
        while (font.widthOfTextAtSize(w, size) > width) {
          let cut = w.length;
          while (cut > 1 && font.widthOfTextAtSize(w.slice(0, cut), size) > width) cut--;
          out.push(w.slice(0, cut));
          w = w.slice(cut);
        }
        line = w;
      }
      out.push(line.trimEnd());
    }
    return out;
  }
  text(t: string, o: { size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; indent?: number; gap?: number } = {}) {
    const size = o.size ?? 10;
    const font = o.font ?? this.font;
    const indent = o.indent ?? 0;
    const lh = size * 1.35;
    for (const line of this.wrap(t, font, size, A4[0] - 2 * M - indent)) {
      if (this.y - lh < M) this.newPage();
      this.page.drawText(line, { x: M + indent, y: this.y - size, size, font, color: o.color ?? INK });
      this.y -= lh;
    }
    this.y -= o.gap ?? 4;
  }
  rule() {
    if (this.y - 10 < M) this.newPage();
    this.page.drawLine({ start: { x: M, y: this.y - 4 }, end: { x: A4[0] - M, y: this.y - 4 }, thickness: 0.5, color: rgb(0.85, 0.87, 0.9) });
    this.y -= 12;
  }
}

export async function buildLeadPlanPdf(r: PlanResult): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Lead generation plan: ${r.profile.name}`);
  doc.setAuthor('Veloxis Global');
  doc.setCreator('veloxisglobal.com/tools/lead-generation-plan');
  const w = new Writer(doc, await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold), await doc.embedFont(StandardFonts.Courier));
  const p = r.profile;

  w.text('Veloxis Global - Free Lead Generation Plan Builder', { size: 9, color: GREY });
  w.text(`30-day lead generation plan: ${p.name}`, { size: 19, font: w.bold, gap: 6 });
  w.text(`Business: ${p.typeLabel || '-'} | ${p.city}, ${r.countryLabel}`, { color: GREY, gap: 1 });
  if (p.about) w.text(`What it offers: ${p.about}`, { color: GREY, gap: 1 });
  w.text(`Promoting first: ${r.offer}`, { color: GREY, gap: 1 });
  if (r.url) w.text(`Website: ${r.url}`, { color: GREY, gap: 1 });
  w.text(`Goal: more ${r.goalShort} | Budget: ${r.budgetLabel} | ${r.tierLabel}`, { color: GREY, gap: 1 });
  w.text(`Made on: ${new Date(r.checkedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`, { color: GREY, gap: 12 });

  w.text('Your channels, in order', { size: 14, font: w.bold, gap: 6 });
  for (const c of r.channels) w.text(`${c.order}. ${c.title}${c.paid ? ` - ${c.budget}` : ' - free'}`, { indent: 4, gap: 2 });
  w.y -= 8;

  if (r.split.length) {
    w.text('Suggested starting budget split', { size: 14, font: w.bold, gap: 2 });
    w.text('This is our starting suggestion for your budget, not an industry benchmark. After 2-3 weeks, move money to the channel that brings genuine leads at a lower cost, using your own numbers.', { color: GREY, size: 9, gap: 6 });
    for (const s of r.split) {
      w.text(`${s.label}: ${s.percent}% = ${s.amount} a month`, { font: w.bold, gap: 1 });
      w.text(s.note, { indent: 12, size: 9, color: GREY, gap: 4 });
    }
  } else {
    w.text('Budget: free methods only', { size: 14, font: w.bold, gap: 2 });
    w.text('With no ad budget, the plan uses free channels only. When they bring enquiries you can answer, add a small paid test on one channel.', { color: GREY, gap: 6 });
  }
  w.y -= 6;

  w.text('Your 30-day plan', { size: 14, font: w.bold, gap: 6 });
  for (const wk of r.weeks) {
    w.text(wk.title, { font: w.bold, color: GREEN, gap: 2 });
    wk.actions.forEach((a) => w.text(`- ${a}`, { indent: 8, gap: 2 }));
    w.y -= 4;
  }

  w.newPage();
  w.text('Ad copy drafts', { size: 14, font: w.bold, gap: 2 });
  w.text('Drafts built from your business details. Replace anything in [brackets] with real facts, and never add claims you cannot prove.', { color: GREY, size: 9, gap: 8 });
  for (const a of r.adCopy) {
    w.text(a.title, { font: w.bold, gap: 3 });
    if (a.kind === 'meta') {
      a.drafts.forEach((d, i) => {
        w.text(`Draft ${i + 1}`, { size: 9, color: GREY, gap: 1 });
        w.text(`Primary text: ${d.primaryText}`, { indent: 8, gap: 1 });
        w.text(`Headline: ${d.headline}`, { indent: 8, gap: 1 });
        w.text(`Button: ${d.cta}`, { indent: 8, gap: 5 });
      });
    } else {
      w.text('Headlines (max 30 characters each):', { size: 9, color: GREY, gap: 1 });
      a.headlines.forEach((h) => w.text(`- ${h}`, { indent: 8, gap: 1 }));
      w.text('Descriptions (max 90 characters each):', { size: 9, color: GREY, gap: 1 });
      a.descriptions.forEach((d) => w.text(`- ${d}`, { indent: 8, gap: 1 }));
      w.text(`Starting keywords (phrase match): ${a.keywords.join(', ')}`, { gap: 5 });
    }
    w.y -= 4;
  }

  w.newPage();
  w.text('Fix Kit: how to set up each channel', { size: 16, font: w.bold, gap: 4 });
  w.text('Each channel has three parts: what it is and why (with official sources), click-by-click steps, and a ready AI prompt with your own details. Paste the prompt into ChatGPT, Claude or Gemini.', { color: GREY, gap: 10 });
  for (const c of r.channels) {
    if (w.y < 200) w.newPage();
    w.rule();
    w.text(`${c.order}. ${c.title}`, { size: 13, font: w.bold, color: c.paid ? BLUE : GREEN, gap: 4 });
    w.text('What it is', { font: w.bold, gap: 1 });
    w.text(c.what, { gap: 3 });
    w.text('Why it matters', { font: w.bold, gap: 1 });
    w.text(c.why, { gap: 3 });
    for (const s of c.sources) w.text(`Source: ${s.label} - ${s.url}`, { size: 8.5, color: BLUE, gap: 1 });
    w.y -= 4;
    w.text('How to set it up', { font: w.bold, gap: 2 });
    c.steps.forEach((s, n) => w.text(`${n + 1}. ${s}`, { indent: 8, gap: 2 }));
    w.y -= 4;
    w.text('Copy-paste AI prompt', { font: w.bold, gap: 2 });
    w.text(c.prompt, { font: w.mono, size: 7.5, gap: 10 });
  }

  w.rule();
  w.text('Want our team to set this up with you?', { size: 13, font: w.bold, gap: 2 });
  w.text('Book a free marketing audit call: https://cal.com/veloxisglobal/free-marketing-audit-call', { color: BLUE, gap: 1 });
  w.text('Or ask for a free audit: https://www.veloxisglobal.com/free-audit', { color: BLUE, gap: 2 });
  w.text('Veloxis Global | WhatsApp: +91 91940 20727 | AI assistant & bookings: +91 81155 12895 | hello@veloxisglobal.com | www.veloxisglobal.com', { size: 8.5, color: GREY });
  w.text('This plan is rule-based and general. It does not predict results. Platform menus change: if a step looks different, follow the official help page linked above.', { size: 8, color: GREY });

  return doc.save();
}
