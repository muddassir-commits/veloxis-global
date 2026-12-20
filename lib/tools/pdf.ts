// Builds the "full report" PDF for a free tool result: score, every check, and the full Fix Kit
// (problem, why, sources, steps, AI prompt) for each Warning and Fail. Uses pdf-lib's built-in
// Helvetica, which only covers Latin-1, so text is reduced to plain ASCII first (₹ -> Rs).
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { PDFFont, PDFPage } from 'pdf-lib';
import type { LeakResult } from './lead-leak';

const A4: [number, number] = [595.28, 841.89];
const M = 48;
const INK = rgb(0.06, 0.09, 0.16);
const GREY = rgb(0.35, 0.4, 0.47);
const BLUE = rgb(0.15, 0.39, 0.92);
const COLORS = { pass: rgb(0.02, 0.59, 0.41), warn: rgb(0.85, 0.47, 0.02), fail: rgb(0.86, 0.15, 0.15), info: GREY };

export function ascii(s: string): string {
  return s
    .replace(/₹/g, 'Rs ')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/•/g, '-')
    .replace(/→/g, '->')
    .replace(/\t/g, '  ')
    .replace(/[^\x20-\x7E\n]/g, '');
}

class Writer {
  doc: PDFDocument;
  page!: PDFPage;
  y = 0;
  font: PDFFont;
  bold: PDFFont;
  mono: PDFFont;
  constructor(doc: PDFDocument, font: PDFFont, bold: PDFFont, mono: PDFFont) {
    this.doc = doc;
    this.font = font;
    this.bold = bold;
    this.mono = mono;
    this.newPage();
  }
  newPage() {
    this.page = this.doc.addPage(A4);
    this.y = A4[1] - M;
  }
  wrap(text: string, font: PDFFont, size: number, width: number): string[] {
    const out: string[] = [];
    for (const para of ascii(text).split('\n')) {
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

export async function buildLeakReportPdf(r: LeakResult): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Lead Leak Checker report: ${r.host}`);
  doc.setAuthor('Veloxis Global');
  doc.setCreator('veloxisglobal.com/tools/lead-leak-checker');
  const w = new Writer(doc, await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold), await doc.embedFont(StandardFonts.Courier));

  w.text('Veloxis Global - Free Lead Leak Checker', { size: 9, color: GREY });
  w.text(`Lead leak report: ${r.host}`, { size: 20, font: w.bold, gap: 6 });
  w.text(`Page checked: ${r.finalUrl}`, { color: GREY, gap: 1 });
  w.text(`Business: ${r.profile.name}${r.profile.typeLabel ? ` (${r.profile.typeLabel})` : ''}${r.profile.city ? ` | City: ${r.profile.city}` : ''}`, { color: GREY, gap: 1 });
  if (r.profile.about) w.text(`What it offers: ${r.profile.about}`, { color: GREY, gap: 1 });
  w.text(`Platform: ${r.platformLabel}`, { color: GREY, gap: 1 });
  w.text(`Checked on: ${new Date(r.checkedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`, { color: GREY, gap: 10 });
  w.text(`Score: ${r.score}/100`, { size: 26, font: w.bold, color: r.score >= 80 ? COLORS.pass : r.score >= 50 ? COLORS.warn : COLORS.fail, gap: 2 });
  w.text(`${r.counts.pass} passed, ${r.counts.warn} warnings, ${r.counts.fail} failed. The score shows how complete your lead tracking and capture basics are; it is not a prediction of sales.`, { color: GREY, gap: 10 });

  w.text('All checks', { size: 14, font: w.bold, gap: 6 });
  for (const c of r.checks) {
    const tag = c.status === 'info' ? 'N/A ' : c.status.toUpperCase();
    w.text(`[${tag}] ${c.label}`, { font: w.bold, color: COLORS[c.status], gap: 1 });
    w.text(c.detail, { indent: 12, color: GREY, size: 9, gap: 5 });
  }

  const fixes = r.checks.filter((c) => c.fix).sort((a, b) => (a.status === 'fail' ? -1 : 1) - (b.status === 'fail' ? -1 : 1) || b.weight - a.weight);
  if (fixes.length) {
    w.newPage();
    w.text('Fix Kit: how to fix each problem', { size: 16, font: w.bold, gap: 4 });
    w.text('Each fix has three parts: what is wrong and why it matters (with official sources), click-by-click steps, and a ready AI prompt with your own data. Paste the prompt into ChatGPT, Claude or Gemini.', { color: GREY, gap: 10 });
    fixes.forEach((c, i) => {
      const f = c.fix!;
      if (w.y < 200) w.newPage();
      w.rule();
      w.text(`${i + 1}. ${f.title} (${f.status === 'fail' ? 'Fail' : 'Warning'})`, { size: 13, font: w.bold, color: COLORS[f.status], gap: 4 });
      w.text('What is wrong', { font: w.bold, gap: 1 });
      w.text(f.problem, { gap: 2 });
      w.text(`What we found: ${f.found}`, { color: GREY, size: 9, gap: 4 });
      w.text('Why it matters', { font: w.bold, gap: 1 });
      w.text(f.why, { gap: 3 });
      for (const s of f.sources) w.text(`Source: ${s.label} - ${s.url}`, { size: 8.5, color: BLUE, gap: 1 });
      w.y -= 4;
      w.text('How to fix it', { font: w.bold, gap: 2 });
      f.steps.forEach((s, n) => w.text(`${n + 1}. ${s}`, { indent: 8, gap: 2 }));
      w.y -= 4;
      w.text('Copy-paste AI prompt', { font: w.bold, gap: 2 });
      w.text(f.prompt, { font: w.mono, size: 7.5, gap: 10 });
    });
  }

  w.rule();
  w.text('Want our team to fix this for you?', { size: 13, font: w.bold, gap: 2 });
  w.text('Ask for a free audit: https://www.veloxisglobal.com/free-audit', { color: BLUE, gap: 2 });
  w.text('Veloxis Global | WhatsApp: +91 91940 20727 | AI assistant & bookings: +91 81155 12895 | hello@veloxisglobal.com | www.veloxisglobal.com', { size: 8.5, color: GREY });
  w.text('This report reads public page code only. Tags that load after cookie consent or from a plugin may not be visible. Confirm in Google Tag Assistant and Meta Events Manager.', { size: 8, color: GREY });

  return doc.save();
}
