# Weekly SEO + AEO + GEO run (for a scheduled Claude cloud agent, Sunday 14:30 IST)

One run a week does everything we used to do by hand. Sunday 14:30 IST is on purpose: the owner's weekly
Claude limit resets on Sunday at 13:30 IST, and the 08:00 runs of 13 and 20 Dec 2026 died on the used-up limit.
Hard rules are the same as `scripts/blog/WRITER.md`: no invented numbers, never name the founder, no prices of
ours, never push to main, never merge (GitHub merges the content PR itself).
**This repo is public:** the full report goes only in your final message, never in a file, issue or commit.

## Steps
1. **Check.** `node scripts/seo/weekly.mjs` (about a minute, read-only). It covers site health, Search Console,
   Google AI answers, index status, a full crawl with links, AI crawlers and llms.txt. If a part says
   NOT CHECKED, run it once more, then report it as not checked. Never fill a gap with a guess.
2. **Explain the change.** If clicks fell, look at which pages lost and why (position, click rate or demand).
   WebSearch whether Google ran a core or spam update in those weeks. A drop during an update is not a reason
   to rewrite titles. Say "cause unknown" when it is.
3. **Fix problems** from the check that are in this repo: broken links, titles, descriptions, canonicals,
   pages with no internal link, posts missing from llms.txt.
4. **Refresh 2 posts:** follow `scripts/blog/REFRESH.md` steps 2 to 6. Step 3 (search the query, open the top 3
   results) is required, not optional. A title-only edit does not count as a refresh. Prefer pages that lost
   clicks and e-commerce or tool pages over a third real estate definition post.
5. **AI answer check (GEO).** WebSearch each question below. Note if veloxisglobal.com is in the results and which
   sites are there instead. This shows web search results, not what ChatGPT or Perplexity answer: say so.
   - What does an AI marketing agency do?
   - White label Google Ads management for agencies
   - Performance Max setup for e-commerce step by step
   - How to make a Google review QR code
   - Free AI website audit tool
   - 99acres vs MagicBricks which is better
   - How to reduce RTO on COD orders in India
   - Best D2C marketing agency in Noida
6. **Queue.** `node scripts/blog/queue-status.mjs`. If fewer than 10 topics are left to write, add 5 from real
   Search Console queries that no post answers.
7. **One content PR** for steps 3, 4 and 6, only files in `content/blog/` and `content/blog-queue.json`, at most 6 posts: branch `seo/refresh-<YYYY-MM-DD>`, title "SEO refresh: <what changed>", checks
   `npm run blog:check`, `npx tsc --noEmit`, `npm run lint`, `npm run build` all passing. GitHub merges it by
   itself when the checks pass (`.github/workflows/auto-merge-blog.yml`), so read every changed sentence once more
   before pushing. A fix outside those files goes in a second PR (branch `seo/fix-<date>`, title "SEO fix: ...") for the
   owner to merge. If an older SEO refresh PR is still open, do not edit the same posts and say why it is stuck.
8. **Archive list.** The check lists posts that are live 60+ days with 0 clicks and under 60 impressions. Do not archive
   them yourself: put them in the final message with the live post each one should redirect to (docs/BLOG.md).

## Final message (short, plain words, tables of 3 columns at most)
1. Urgent problems first (health check down, pages dropped from Google).
2. Clicks, impressions, position: this week, week before, 28 days. Google AI answers: clicks and impressions.
3. Why it moved, or "cause unknown".
4. What you changed, with the PR link.
5. Owner's list, 3 items at most: a stuck or "SEO fix" PR to merge, new pages to "Request indexing" in Search Console, and ONE
   off-page action (rotate: a directory or agency profile, one useful Quora or Reddit answer drafted in full, one
   pitch to a "best agencies" list drafted in full, one post for LinkedIn). Skip DesignRush and F6S.
