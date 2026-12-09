// Fix Kit templates for Tool 5: UTM Builder (/tools/utm-builder). One template per warning id.
// Sources are official Google and Meta pages only (fetched 9 Dec 2026; the Meta page title was confirmed,
// its body did not render for our fetcher, so the owner should open it once).
// Variables: {url} (landing page) {link} (final link) {source} {medium} {campaign} {preset} {channel}
// {goodSource} {goodMedium} {businessType} {city} {date} {found}
import type { FixSource, FixTemplate } from '../types';

const SRC = {
  customUrls: { label: 'Google Analytics Help: URL builders, collect campaign data with custom URLs', url: 'https://support.google.com/analytics/answer/10917952' },
  channels: { label: 'Google Analytics Help: Default channel group', url: 'https://support.google.com/analytics/answer/9756891' },
  pii: { label: 'Google Analytics Help: Best practices to avoid sending PII', url: 'https://support.google.com/analytics/answer/6366371' },
  autotag: { label: 'Google Ads Help: About auto-tagging', url: 'https://support.google.com/google-ads/answer/3095550' },
  valueTrack: { label: 'Google Ads Help: ValueTrack parameters', url: 'https://support.google.com/google-ads/answer/2375447' },
  metaParams: { label: 'Meta Business Help Center: How to add URL parameters to your ads in Ads Manager', url: 'https://www.facebook.com/business/help/1016122818401732' },
} satisfies Record<string, FixSource>;

export const utmTemplates: FixTemplate[] = [
  {
    id: 'bad-url',
    title: 'The landing page address is not a full web address',
    problem: 'The link needs a real page address like https://yourshop.com/offer before tracking words can be added.',
    why: 'A link built on a broken address sends people to an error page, and you pay for the click or lose the lead.',
    sources: [SRC.customUrls],
    steps: {
      default: [
        'Open your website in a browser and go to the exact page you want people to land on.',
        'Click the address bar, select everything and copy it (it starts with https://).',
        'Paste it into the "Landing page" box in the UTM Builder.',
        'Click your final link once yourself and check that the right page opens.',
      ],
    },
    prompt: {
      role: 'a careful web tracking specialist',
      task: 'Help me pick the right landing page for the link I am building. Ask what I want people to do after they click (call, WhatsApp, buy, fill a form), suggest the best page on my site for that goal, and write the full https:// address I should paste. Then check the address for mistakes (missing https://, extra spaces, wrong domain).',
      constraints: ['Do not invent pages. Only suggest pages I tell you exist, or tell me what page I should create.'],
      verify: 'Open the final link in a private browser window and confirm the right page loads.',
    },
  },
  {
    id: 'missing-fields',
    title: { warn: 'A campaign name is missing', fail: 'Source or medium is missing' },
    problem: 'Google asks you to always fill utm_source, utm_medium and utm_campaign. Some of them are empty.',
    why: 'Empty fields show as "(not set)" in GA4, so you cannot tell which post, ad or email brought a lead. Without a medium, GA4 also cannot put the visit in the right channel.',
    sources: [SRC.customUrls, SRC.channels],
    steps: {
      default: [
        'In the UTM Builder, pick where the link will be used. Source and medium fill in by themselves.',
        'Type a campaign name in lowercase with dashes (use one of the suggestions under the box).',
        'Check that the three fields (source, medium, campaign) are no longer red.',
        'Copy the new link and use it instead of the old one.',
      ],
    },
    prompt: {
      role: 'a GA4 tracking specialist who sets up UTM naming for small businesses',
      task: 'Fill the missing UTM fields for my link. Suggest the right utm_source, utm_medium and utm_campaign for this use: {preset}. Explain why each value is right, and which GA4 channel it will land in. Give me 3 campaign names that fit my business and the month.',
      constraints: ['Use lowercase, dashes, no spaces.', 'The medium must match a rule in the GA4 default channel group so the traffic is not "Unassigned".'],
      output: ['A small table: field, value, why.', 'The final link with all three fields filled.'],
      verify: 'Click the final link, then open GA4 > Reports > Realtime and check that the source/medium you chose appears for your visit.',
    },
  },
  {
    id: 'uppercase',
    title: 'Capital letters in the tracking values',
    problem: 'Some UTM values have capital letters. GA4 treats "Facebook" and "facebook" as two different sources.',
    why: 'One campaign splits into several rows in your reports, so every row looks smaller than the truth and numbers do not add up.',
    sources: [SRC.customUrls],
    steps: {
      default: [
        'In the UTM Builder, click "Fix formatting for me" under the link. It makes every value lowercase and turns spaces into dashes.',
        'Copy the cleaned link.',
        'Replace the old link everywhere you used it (bio, ad, email, post).',
        'Write the rule down once: "always lowercase". The Naming sheet download has it.',
      ],
    },
    prompt: {
      role: 'a GA4 reporting specialist',
      task: 'Rewrite my UTM values in clean lowercase and explain what will change in my GA4 reports. My current link is {link}. Also list the places where I may have used the old capitalised version, based on this use: {preset}.',
      constraints: ['Keep the meaning of each value; only change case, spaces and special characters.', 'Warn me that old data stays under the old spelling and does not merge.'],
      output: ['A before/after table of each value.', 'The corrected final link.'],
      verify: 'Click the corrected link and check GA4 Realtime shows the lowercase value.',
    },
  },
  {
    id: 'spaces',
    title: 'Spaces or special characters in the tracking values',
    problem: 'A UTM value has spaces or symbols like & # ? = +. They break the link or turn into %20 codes.',
    why: 'Symbols such as & or # can cut the link in the wrong place, so GA4 may read half the value, or none.',
    sources: [SRC.customUrls],
    steps: {
      default: [
        'Click "Fix formatting for me" in the UTM Builder: spaces become dashes.',
        'Remove symbols by hand (& # ? = +). Use letters, numbers, dashes and underscores only.',
        'Copy the link and open it once to check the right page loads.',
      ],
    },
    prompt: {
      role: 'a careful URL and GA4 specialist',
      task: 'Clean the values in my UTM link so they contain only lowercase letters, numbers, dashes and underscores, and explain what was wrong. My link is {link}.',
      constraints: ['Do not change the landing page address itself.'],
      output: ['A before/after table.', 'The cleaned final link.'],
      verify: 'Open the cleaned link in a private window and confirm the page loads and the address still ends with your utm_ values.',
    },
  },
  {
    id: 'channel-mismatch',
    title: 'GA4 may put this link in the wrong channel',
    problem: 'The source and medium do not match the channel this link should land in, so GA4 may show it as "Unassigned" or in another channel.',
    why: 'GA4 groups traffic into channels (Paid Social, Email, Organic Social and so on) using fixed rules on source and medium. A medium it does not know sends your visits to "Unassigned" and your channel report hides them.',
    sources: [SRC.channels, SRC.customUrls],
    steps: {
      default: [
        'In the UTM Builder, choose where the link will be used again so source and medium reset: it should be {goodSource} and {goodMedium}.',
        'If you typed your own medium, use one GA4 knows: cpc, paid_social, social, email, display, affiliate, referral, organic_video.',
        'Paid links need a medium that starts with "paid" or contains "cp" (for example cpc, paid_social).',
        'Copy the new link, click it, and in GA4 open Reports > Acquisition > Traffic acquisition a day later to confirm the channel.',
      ],
    },
    prompt: {
      role: 'a GA4 channel grouping specialist',
      task: 'My UTM link is {link} and it is for: {preset}. The tool says it may land in "{channel}" in GA4 instead of the channel I expect. Explain which rule in the GA4 default channel group applies to my source and medium, and give me the correct source and medium for this use.',
      constraints: ['Base your answer on the GA4 default channel group rules and say if any rule might have changed.', 'Keep one spelling per platform.'],
      output: ['The rule that matched, in plain words.', 'The corrected source, medium and final link.'],
      verify: 'Click the link, then in GA4 > Reports > Acquisition > Traffic acquisition (data can take up to a day) check the channel.',
    },
  },
  {
    id: 'source-alias',
    title: 'Same platform, two different source names',
    problem: 'You already use another spelling for this source in your saved links, for example fb and facebook.',
    why: 'GA4 shows each spelling as its own source, so one platform is split in two and the real total is hidden.',
    sources: [SRC.customUrls],
    steps: {
      default: [
        'Pick one spelling per platform: facebook, instagram, google, youtube, whatsapp, newsletter.',
        'Change this link to the same spelling as your older links (or the other way round).',
        'Download the Naming sheet from the UTM Builder and keep it where your team can see it.',
        'Old data stays under the old spelling. Compare the two rows by hand in GA4 until it ages out.',
      ],
    },
    prompt: {
      role: 'a marketing analytics lead who writes naming rules for small teams',
      task: 'Write a one-page UTM naming convention for my business so that every platform has exactly one source spelling, every channel has one medium and campaign names follow one pattern. Use my business type and city. Include examples for Meta ads, Google Ads, Instagram bio, WhatsApp, email and QR codes. Point out where my current link ({link}) breaks the rule.',
      constraints: ['Use only GA4-friendly mediums (cpc, paid_social, social, email, organic_video, offline).'],
      output: ['A table: where used, source, medium.', 'A campaign name pattern with 3 examples for my business.', 'A short checklist to review before sharing a link.'],
      verify: 'Build two links with the new rules and check both appear under the same source in GA4 Realtime.',
    },
  },
  {
    id: 'internal-link',
    title: 'UTM tags on a link inside your own website',
    problem: 'You said this link will sit on your own website. UTM tags on internal links tell GA4 a new visit started from "your own campaign".',
    why: 'The real source of the visit (Google, Instagram, an ad) is overwritten, so your best channels look worse and the internal banner looks like it brings customers.',
    sources: [SRC.customUrls],
    steps: {
      default: [
        'Do not add UTMs to menus, banners, buttons or links between your own pages.',
        'Use the plain address of the page instead: {url}',
        'If you want to know which banner is clicked, track it as a GA4 event in Google Tag Manager, not with UTMs.',
        'Use this UTM link only on places outside your website (ads, social, email, print).',
      ],
    },
    prompt: {
      role: 'a GA4 and Google Tag Manager specialist',
      task: 'I wanted to put a UTM link on my own website to see which banner or button gets clicks. Explain why that is a mistake and show me the correct way to measure clicks on a banner or button using a GA4 event through Google Tag Manager. My site address is {url}.',
      constraints: ['Give click-by-click steps for Google Tag Manager (Click trigger, GA4 event tag).', 'Do not use UTM parameters for the internal solution.'],
      verify: 'Use Tag Manager Preview mode, click the banner and confirm the event fires; then check GA4 > Admin > DebugView.',
    },
  },
  {
    id: 'google-autotag',
    title: 'Google Ads: auto-tagging usually does this for you',
    problem: 'This link is for Google Ads. When auto-tagging is on, Google adds a gclid to every click and GA4 reads the source from it.',
    why: 'Google says that in GA4, auto-tagging takes priority over manual tagging, so UTMs on Google Ads links are mostly ignored in GA4. They can still help other tools, so this is a warning, not an error.',
    sources: [SRC.autotag, SRC.valueTrack, SRC.customUrls],
    steps: {
      default: [
        'In Google Ads, click Admin (or the gear icon) > Account settings > Auto-tagging, and make sure "Tag the URL that people click through from my ad" is ticked.',
        'Leave the Final URL as the plain landing page address. You do not need this UTM link.',
        'Only if another tool needs the names, add UTMs in the Final URL suffix, and use the ValueTrack campaign ID value from the help page below, where Google supports it.',
        'In GA4, link your Google Ads account (Admin > Product links > Google Ads links) so the data flows in both directions.',
      ],
    },
    prompt: {
      role: 'a Google Ads tracking specialist',
      task: 'Help me decide whether I need UTM tags on my Google Ads links. My landing page is {url}. Explain what auto-tagging does, how to check it is on in my account, and what to put in the Final URL suffix only if I really need UTMs. Then check my planned link: {link}.',
      constraints: ['Use the current Google Ads menu names and say if a menu may have moved.', 'Say clearly that GA4 gives auto-tagging priority.'],
      output: ['A yes/no answer for my case with the reason.', 'The exact click path to confirm auto-tagging is on.'],
      verify: 'Click your ad in a test, check the landing address contains gclid, then see the visit under Google / cpc in GA4 Realtime.',
    },
  },
  {
    id: 'pii-in-utm',
    title: 'An email or phone number is inside the link',
    problem: 'One of the tracking values looks like an email address or phone number.',
    why: 'Google requires the URL path and parameters to be free of personal data. Anyone who sees the link, and every tool that logs it, would also see that person’s details.',
    sources: [SRC.pii, SRC.customUrls],
    steps: {
      default: [
        'Delete the email or number from the UTM field in the builder.',
        'Use a neutral word instead, such as the campaign name or a list name (for example spring-list).',
        'If you already shared a link with personal data, stop using it and replace it.',
        'Never build UTMs from a customer sheet row by row with the customer’s own details.',
      ],
    },
    prompt: {
      role: 'a privacy-aware analytics specialist',
      task: 'My UTM link may contain personal data ({found}). Explain why this is a problem for GA4, how to replace it with a safe value, and how I can still tell which list or segment a click came from without personal data. Show a safe version of my link: {link}.',
      constraints: ['Do not ask me to paste real customers’ details.', 'Mention that Google asks for URLs free of PII.'],
      output: ['A safe replacement for each risky value.', 'A short rule to share with my team.'],
      verify: 'Click the new link and check the address bar and GA4 Realtime show no email or phone.',
    },
  },
  {
    id: 'dynamic-names',
    title: 'Meta dynamic names: GA4 will copy your Ads Manager names',
    problem: 'Meta fills the {{…}} placeholders with your real campaign, ad set and ad names, exactly as you typed them in Ads Manager.',
    why: 'If an ad is called "Diwali Offer 2 - Copy" you will see that in GA4 with capitals and spaces, and similar names split into separate rows.',
    sources: [SRC.metaParams, SRC.customUrls],
    steps: {
      default: [
        'In Meta Ads Manager, name campaigns, ad sets and ads in lowercase with dashes (for example pune-clinic-leads-dec26).',
        'Open your ad > Edit > scroll to "Tracking" > "URL parameters" (or paste in the Website URL box).',
        'Paste the part of the link that starts after the ? sign. Do not change the {{…}} placeholders.',
        'Publish, click your own ad once from a phone, and check the address contains your real ad names, not {{…}} text.',
      ],
    },
    prompt: {
      role: 'a Meta Ads and GA4 tracking specialist',
      task: 'Help me name my Meta campaigns, ad sets and ads so that the dynamic UTM names {{campaign.name}}, {{adset.name}} and {{ad.name}} look clean in GA4. My business is a {businessType} in {city}. Give a naming pattern and 6 examples, and show where in Ads Manager I paste the URL parameters for this link: {link}.',
      constraints: ['Use only the official Meta dynamic parameter names and say if any may have changed.', 'All names lowercase, dashes, no spaces.'],
      output: ['A naming pattern for campaign, ad set and ad.', 'The exact Ads Manager click path.'],
      verify: 'Click a live ad on your phone and check the utm_ values in the address, then see the names in GA4 > Reports > Acquisition > Traffic acquisition.',
    },
  },
];
