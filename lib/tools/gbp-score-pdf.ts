// PDF of a Google Business Profile Score: business, score, top 5 fixes, every checklist answer by group, the NAP
// check and the full Fix Kit. Same look and pdf-lib Helvetica approach as lib/tools/pdf.ts (text through ascii()).
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { PDFFont, PDFPage } from 'pdf-lib';
import { ascii } from './pdf';
import { TOOL_NAME, type GbpProfile, type GbpResult } from './gbp-score';
import type { FixItem } from '../fix-kit/types';
import { labelFor, cleanBusinessType } from './businessProfile';

const A4: [number, number] = [595.28, 841.89];
const M = 48;
const INK = rgb(0.06, 0.09, 0.16);
const GREY = rgb(0.35, 0.4, 0.47);
const BLUE = rgb(0.15, 0.39, 0.92);
const COLORS = { pass: rgb(0.02, 0.59, 0.41), warn: rgb(0.85, 0.47, 0.02), fail: rgb(0.86, 0.15, 0.15), na: GREY };
const TAG = { pass: 'YES', fail: 'NO', warn: 'NOT SURE', na: 'N/A' };

// The Writer in pdf.ts / lead-plan-pdf.ts is not exported, so this file keeps its own copy.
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

export async function buildGbpScorePdf(r: GbpResult, p: GbpProfile, fixes: FixItem[], checkedAt: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Google Business Profile Score: ${p.businessName || 'your business'}`);
  doc.setAuthor('Veloxis Global');
  doc.setCreator('veloxisglobal.com/tools/gbp-checklist');
  const w = new Writer(doc, await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold), await doc.embedFont(StandardFonts.Courier));
  const type = labelFor(cleanBusinessType(p.businessType));

  w.text(`Veloxis Global - Free ${TOOL_NAME}`, { size: 9, color: GREY });
  w.text(`Google Business Profile Score: ${p.businessName || 'your business'}`, { size: 19, font: w.bold, gap: 6 });
  w.text(`Business: ${type || '-'}${p.city ? ` | ${p.city}` : ''}${p.phone ? ` | Phone: ${p.phone}` : ''}`, { color: GREY, gap: 1 });
  if (p.about) w.text(`What it offers: ${p.about}`, { color: GREY, gap: 1 });
  if (p.website) w.text(`Website: ${p.website}`, { color: GREY, gap: 1 });
  w.text(`Checked on: ${new Date(checkedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`, { color: GREY, gap: 10 });
  w.text(`Score: ${r.score}/100`, { size: 26, font: w.bold, color: r.score >= 80 ? COLORS.pass : r.score >= 50 ? COLORS.warn : COLORS.fail, gap: 2 });
  w.text(`${r.counts.pass} yes, ${r.counts.fail} no, ${r.counts.warn} not sure, ${r.counts.na} not applicable. The score is our own weighting of Google's guidelines for a complete, accurate profile, based on your answers. It is not a Google score and does not predict rankings.`, { color: GREY, gap: 10 });

  const top = r.fixesOrder.slice(0, 5);
  if (top.length) {
    w.text('Fix these first', { size: 14, font: w.bold, gap: 4 });
    top.forEach((t, i) => w.text(`${i + 1}. ${t.item.q} (${t.status === 'fail' ? 'No' : 'Not sure'}, ${t.item.weight} points)`, { indent: 4, gap: 2 }));
    w.y -= 8;
  }

  if (r.nap) {
    w.text('NAP check: your website vs your Google profile', { size: 14, font: w.bold, gap: 4 });
    for (const row of r.nap.rows) {
      w.text(`${row.field}: ${row.status === 'match' ? 'MATCH' : row.status === 'mismatch' ? 'DIFFERENT' : 'NOT CHECKED'}`, { font: w.bold, color: row.status === 'match' ? COLORS.pass : row.status === 'mismatch' ? COLORS.fail : GREY, gap: 1 });
      w.text(`Website: ${row.site} | Google: ${row.google}. ${row.note}`, { indent: 12, size: 9, color: GREY, gap: 4 });
    }
    if (r.nap.nameWords.length) w.text(`Words in the Google name that look added: ${r.nap.nameWords.join(', ')}`, { color: COLORS.fail, gap: 4 });
    w.y -= 6;
  }

  w.text('All checklist items', { size: 14, font: w.bold, gap: 6 });
  for (const g of r.groups) {
    w.text(`${g.label}: ${g.got}/${g.max} points`, { font: w.bold, color: BLUE, gap: 2 });
    for (const it of g.items) {
      w.text(`[${TAG[it.status]}] ${it.item.q} (${it.item.weight} pts)`, { indent: 8, size: 9, color: COLORS[it.status], gap: it.note ? 1 : 2 });
      if (it.note) w.text(it.note, { indent: 20, size: 8.5, color: GREY, gap: 2 });
    }
    w.y -= 4;
  }

  if (fixes.length) {
    w.newPage();
    w.text('Fix Kit: how to fix each item', { size: 16, font: w.bold, gap: 4 });
    w.text("Each fix has three parts: what is wrong and why (with Google's own help page), click-by-click steps in your profile, and a ready AI prompt with your business details. Paste the prompt into ChatGPT, Claude or Gemini.", { color: GREY, gap: 10 });
    fixes.forEach((f, i) => {
      if (w.y < 200) w.newPage();
      w.rule();
      w.text(`${i + 1}. ${f.title} (${f.status === 'fail' ? 'No' : 'Not sure'})`, { size: 13, font: w.bold, color: COLORS[f.status], gap: 4 });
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
  w.text('Want this done for you every month?', { size: 13, font: w.bold, gap: 2 });
  w.text('Book a free marketing audit call: https://cal.com/veloxisglobal/free-marketing-audit-call', { color: BLUE, gap: 1 });
  w.text('Or ask for a free audit: https://www.veloxisglobal.com/free-audit', { color: BLUE, gap: 2 });
  w.text('Veloxis Global | WhatsApp: +91 91940 20727 | AI assistant & bookings: +91 81155 12895 | hello@veloxisglobal.com | www.veloxisglobal.com', { size: 8.5, color: GREY });
  w.text('This report is based on your own answers and on public pages of your website. It does not read your Google profile. Google menus change: if a step looks different, follow the Google help page linked above.', { size: 8, color: GREY });

  return doc.save();
}
