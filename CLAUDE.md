@AGENTS.md

# veloxisglobal.com: guide for anyone editing this repo

Veloxis Global is an **e-commerce and D2C growth agency** (Noida, India; service-area business). E-commerce leads
since 10 Nov 2026 (owner: ROI Hunt is the one competitor to follow); **local businesses & clinics** and **real estate**
stay live as secondary industries. Services: E-commerce marketing, Meta & Google ads, Shopify development, conversion
optimisation, email & WhatsApp marketing, Amazon marketing, social media marketing, websites/landing pages, SEO + local SEO, WhatsApp & AI automation.
Month-to-month, free audit first, the client owns the ad accounts. Follow ROI Hunt's niche, never its unverified
claims: no "guaranteed growth", client logos, ratings or performance numbers until they are real.

Start with `README.md`: commands, route map, blog pipeline (industry tag, 7 AM publishing, auto-merge of Blog
PRs), analytics events, cookie default (PR #70), Meta Conversions API (PR #68) and how to add a service or niche
page. Then `docs/SEO.md` (keyword map and SEO rules) and `docs/BLOG.md` (post format). Blog agents:
`scripts/blog/WRITER.md` and `scripts/blog/REFRESH.md`.

## Before every PR
`npm run build`, `npx tsc --noEmit`, `npm run lint`, `npm run blog:check`; for SEO changes also
`node scripts/seo/crawl.js <base>` and `node scripts/seo/qa.js`. Work on a branch; the owner merges (only
`Blog:` PRs from `blog/` branches auto-merge). Do not edit the Next.js block in `AGENTS.md` by hand.

## Hard rules
- No invented numbers, results, clients, logos, testimonials, ratings, reviews, offices or certifications.
  No certifications shown at all (owner, 2 Dec 2026): proof = real results only.
  Never "Google Partner". Example figures must be labelled as examples; every statistic needs a cited source.
- Never name the founder or any person; no founder photo, Person schema or portfolio link. Author = "the
  Veloxis Global team".
- No prices, no street address, no working hours, no self-rated review schema.
- NAP: Veloxis Global · +91 91940 20727 (WhatsApp messages only, no calls) · hello@veloxisglobal.com ·
  https://www.veloxisglobal.com. Never +91 88876 20727.
- Header (owner, 2 Dec 2026; Free Tools added 9 Dec 2026): Offer, Results, Blog, About, Free Tools, Book a Call. Services/industry pages stay live, out of the header.
- Case studies (`data/case-studies.ts`, owner decision 22 Nov 2026): real numbers from real account screens only,
  no client/brand/app/person named, screenshots keep the numbers and cover names, IDs and logins. Work without
  results yet is marked `in-progress`; never fill it with invented numbers.
- Public repo: no client or lead data, no employer material, no secrets (env vars live in Vercel).
