// Validates every blog post in content/blog/ without building the site.
// Usage: npm run blog:check
// Exit code 1 if any post has problems (those posts would be skipped on the live site).
import { loadPosts } from '../../lib/blog.ts';
import { BLOG_MESSAGES } from '../../data/whatsapp-messages.ts';

const { posts, skipped, drafts: unpublished, scheduled } = loadPosts();
const archived = unpublished.filter((d) => d.archivedTo);
const drafts = unpublished.filter((d) => !d.archivedTo);

console.log(`\nPublished posts (${posts.length}), newest first:`);
for (const p of posts) console.log(`  ✓ ${p.displayDate.padEnd(20)} ${p.slug}`);
const byNiche = {};
for (const p of posts) byNiche[p.industry ?? 'general'] = (byNiche[p.industry ?? 'general'] ?? 0) + 1;
console.log(`
Posts by industry: ${JSON.stringify(byNiche)}`);
const noIndustry = posts.filter((p) => !p.industry).map((p) => p.slug);
if (noIndustry.length) console.log(`NOTE: no "industry" set (counts as general): ${noIndustry.join(', ')}`);
if (scheduled.length) console.log(`
Scheduled (hidden until their date, IST): ${scheduled.join(', ')}`);
if (archived.length) console.log(`\nArchived (URL redirects): ${archived.map((d) => `${d.slug} -> ${d.archivedTo}`).join(', ')}`);
if (drafts.length) {
  console.log(`\nDrafts (not published):`);
  for (const d of drafts) {
    console.log(`  • ${d.slug}${d.problems.length ? ' — still to do:' : ' — ready: remove "draft": true to publish'}`);
    for (const p of d.problems) console.log(`      - ${p}`);
  }
}
// Links between posts: a live post must not link to a post that is scheduled, a draft or missing
// (that page is a 404 until its date). Add such links once the target post is live.
const live = new Set(posts.map((p) => p.slug));
const badLinks = [];
for (const p of posts) {
  for (const m of p.htmlContent.matchAll(/href="\/blog\/([a-z0-9-]+)\/?(?:#[^"]*)?"/g)) {
    if (!live.has(m[1])) badLinks.push(`${p.slug} links to /blog/${m[1]}, which is not live`);
  }
}
for (const d of archived) {
  if (!live.has(d.archivedTo)) badLinks.push(`archived ${d.slug} redirects to /blog/${d.archivedTo}, which is not live`);
}
if (badLinks.length) {
  console.log(`\nBROKEN LINKS — live posts linking to posts that are not live yet:`);
  for (const b of badLinks) console.log(`  ✗ ${b}`);
  process.exit(1);
}
// WhatsApp buttons: every live post should have its own pre-filled message (data/whatsapp-messages.ts).
// Not an error: a post without one gets a message built from its title.
const noWa = posts.filter((p) => !BLOG_MESSAGES[p.slug]).map((p) => p.slug);
if (noWa.length) {
  console.log(`
NOTE: no WhatsApp message yet in data/whatsapp-messages.ts (BLOG_MESSAGES) for: ${noWa.join(', ')}`);
}
const refs = new Map();
for (const [slug, m] of Object.entries(BLOG_MESSAGES)) {
  if (refs.has(m.ref)) {
    console.log(`
DUPLICATE WhatsApp ref "${m.ref}" in data/whatsapp-messages.ts: ${refs.get(m.ref)} and ${slug}`);
    process.exit(1);
  }
  refs.set(m.ref, slug);
}
if (skipped.length) {
  console.log(`\nPROBLEMS — these posts will NOT appear on the site until fixed:`);
  for (const s of skipped) console.log(`  ✗ ${s.slug}\n      - ${s.problems.join('\n      - ')}`);
  process.exit(1);
}
console.log('\nAll posts are valid.');
