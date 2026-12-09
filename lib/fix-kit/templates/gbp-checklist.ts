// Fix Kit templates for the Google Business Profile Score (/tools/gbp-checklist). One template per checklist
// item in lib/tools/gbp-score-data.ts: (a) what and why with Google's own help page, (b) click-by-click steps
// inside the profile (Google Search / business.google.com / Google Maps app), (c) a detailed AI prompt.
// Sources checked live on 9 Dec 2026. No statistics except where Google's own page states them.
// Variables: {name} {typeLabel} {city} {about} {phone} {website} {date} {found} {score} {serviceArea}
import type { FixSource, FixTemplate } from '../types';

export const GBP_SOURCES = {
  guidelines: { label: 'Google Business Profile Help: Guidelines for representing your business on Google', url: 'https://support.google.com/business/answer/3038177' },
  ranking: { label: 'Google Business Profile Help: Tips to improve your local ranking on Google', url: 'https://support.google.com/business/answer/7091' },
  complete: { label: 'Google Business Profile Help: Complete your Business Profile on Google', url: 'https://support.google.com/business/answer/10515606' },
  edit: { label: 'Google Business Profile Help: Edit your Business Profile', url: 'https://support.google.com/business/answer/3039617' },
  verify: { label: 'Google Business Profile Help: Verify your business on Google', url: 'https://support.google.com/business/answer/7107242' },
  claim: { label: 'Google Business Profile Help: Add or claim your Business Profile', url: 'https://support.google.com/business/answer/2911778' },
  users: { label: 'Google Business Profile Help: Manage your Business Profile owners & managers', url: 'https://support.google.com/business/answer/3403100' },
  serviceArea: { label: 'Google Business Profile Help: Manage your service areas', url: 'https://support.google.com/business/answer/9157481' },
  category: { label: 'Google Business Profile Help: Manage your business category', url: 'https://support.google.com/business/answer/7249669' },
  hours: { label: 'Google Business Profile Help: Edit your business hours', url: 'https://support.google.com/business/answer/15300403' },
  specialHours: { label: 'Google Business Profile Help: How to set Special hours', url: 'https://support.google.com/business/answer/6303076' },
  attributes: { label: 'Google Business Profile Help: Manage your business attributes', url: 'https://support.google.com/business/answer/9049526' },
  photos: { label: 'Google Business Profile Help: Manage your Business Profile photos & videos', url: 'https://support.google.com/business/answer/6103862' },
  photoPolicy: { label: 'Google Business Profile Help: Photos, videos & posts content policy', url: 'https://support.google.com/business/answer/7213077' },
  services: { label: 'Google Business Profile Help: Manage your services on your Business Profile', url: 'https://support.google.com/business/answer/9455399' },
  posts: { label: 'Google Business Profile Help: Create & manage posts on your Business Profile', url: 'https://support.google.com/business/answer/7342169' },
  reviews: { label: 'Google Business Profile Help: Manage customer reviews', url: 'https://support.google.com/business/answer/3474050' },
  reviewTips: { label: 'Google Business Profile Help: Tips to get more reviews', url: 'https://support.google.com/business/answer/3474122' },
  reviewLink: { label: 'Google Business Profile Help: Create a Google link or QR code to request reviews', url: 'https://support.google.com/business/answer/16816815' },
  mapsPolicy: { label: 'Maps User Generated Content Policy: Prohibited & restricted content', url: 'https://support.google.com/contributionpolicy/answer/7400114' },
  chat: { label: 'Google Business Profile Help: Chat with customers from your Business Profile', url: 'https://support.google.com/business/answer/15013580' },
  links: { label: 'Google Business Profile Help: Manage your local business links', url: 'https://support.google.com/business/answer/6218037' },
  linkPolicy: { label: 'Google Business Profile Help: Business links policies & guidelines', url: 'https://support.google.com/business/answer/13769188' },
  bookings: { label: 'Google Business Profile Help: Set up bookings through a provider', url: 'https://support.google.com/business/answer/7475773' },
  utm: { label: 'Analytics Help: Collect campaign data with custom URLs', url: 'https://support.google.com/analytics/answer/10917952' },
} satisfies Record<string, FixSource>;
const S = GBP_SOURCES;

/** First step of every fix: how to open the profile editor. */
const OPEN = 'Open your profile: on a computer, sign in with the Google account that owns the profile and search "my business" on Google (or go to business.google.com and pick {name}). On a phone, open the Google Maps app, tap your profile picture > Your Business Profile.';
const GUIDELINE_RULE = 'Follow Google’s guidelines for representing a business: the real business name only (no keywords, city names or taglines added to the name), a real address or service areas, no links, prices or offers in the description, and no fake, paid or incentivised reviews.';

export const gbpScoreTemplates: FixTemplate[] = [
  // ---------------- Basics and NAP ----------------
  {
    id: 'verified',
    title: { fail: 'Profile not verified', warn: 'Not sure the profile is verified' },
    problem: 'Until a profile is verified you cannot manage it fully, and Google treats it as unconfirmed.',
    why: 'Google says verification tells it you are authorised to represent the business, "so it’s more likely to show up in search results". Photos and many edits only go live after verification.',
    sources: [S.verify, S.ranking, S.claim],
    steps: {
      default: [
        OPEN,
        'If you see "Verify now" or "Get verified", click it. If you cannot find the profile at all, search "{name} {city}" on Google Maps and click "Claim this business" (or "Own this business?").',
        'Choose the method Google offers you: video recording, phone call, text, email or postcard. You cannot pick a method Google does not show.',
        'For video verification, record in one go: the signboard or street outside, the inside of the business or your tools of work, and proof you manage it (for example the shop key, a bill or registration in your business name).',
        'Wait for Google’s review (it can take a few days). Do not change the name, address or category while it is pending.',
        'Once verified, finish the rest of this checklist; photos and posts only show after verification.',
      ],
    },
    prompt: {
      role: 'a Google Business Profile specialist who helps small businesses get verified',
      task: 'Help me get {name} verified on Google. (1) Tell me which documents and proof I should keep ready for a {typeLabel} in {city}. (2) Write a shot-by-shot plan for a single, continuous verification video (what to film first, second, third, and for how long). (3) List the most common reasons verification gets rejected and how to avoid each one. (4) Tell me what to do if Google shows no verification option or keeps asking for more proof.',
      constraints: [GUIDELINE_RULE, 'Only describe verification methods Google actually offers; say clearly that Google chooses which methods I see.'],
      output: ['A checklist of proof to keep ready.', 'The video shot list as a numbered table: shot, what to show, about how many seconds.'],
      verify: 'Search "my business" on Google signed in: the "Verify" prompt should be gone and the profile should show as yours.',
    },
  },
  {
    id: 'owner',
    title: { fail: 'The business is not the primary owner', warn: 'Not sure who owns the profile' },
    problem: 'The primary owner controls everything, including removing other people. If that is a staff member or an agency, you can lose the profile.',
    why: 'Google lets one primary owner add or remove other owners and managers. Keeping the business as primary owner means the profile stays with you if a person or an agency leaves.',
    sources: [S.users],
    steps: {
      default: [
        OPEN,
        'Open the three-dot menu (or Menu) > Business Profile settings > People and access (Managers).',
        'Check who is listed as Primary owner. It should be a Google account owned by the business (for example a business Gmail used only for {name}).',
        'If someone else is primary owner, ask them to add your business account as Owner, then transfer primary ownership to it (Google asks them to confirm).',
        'Give staff and agencies the Manager role, not Owner. Remove anyone who no longer works with you.',
      ],
    },
    prompt: {
      role: 'a Google Business Profile account manager',
      task: 'Help me take proper ownership of the Google Business Profile of {name}. (1) Explain owner, primary owner and manager in one line each. (2) Write a polite WhatsApp message I can send to the person who currently controls the profile, asking them to make our business account the primary owner, with the exact menu path they need. (3) Give me a simple access policy: who should get which role, and what to do when a staff member or agency leaves.',
      constraints: [GUIDELINE_RULE],
      verify: 'Business Profile settings > People and access should show your business account as Primary owner.',
    },
  },
  {
    id: 'name',
    title: { fail: 'Business name breaks Google’s name rules', warn: 'Business name may break Google’s name rules' },
    problem: 'The name on Google must match your real-world name. Extra keywords, the city, "best" or a tagline are not allowed.',
    why: 'Google’s guidelines say "Including unnecessary information in your business name isn’t permitted", including marketing taglines. Keyword-stuffed names can lead to edits by Google or a suspended profile.',
    sources: [S.guidelines],
    steps: {
      default: [
        OPEN,
        'Click Edit profile > Business name.',
        'Type the name exactly as it appears on your signboard, letterhead and invoices. Remove the city, service words, "best", "No. 1" and any tagline.',
        'Click Save. Google reviews name changes, which can take a few days.',
        'Use the same name on your website, social profiles and directory listings.',
      ],
    },
    prompt: {
      role: 'a local SEO specialist who knows Google’s Business Profile guidelines well',
      task: 'Check my Google Business Profile name against Google’s rules. My real-world business name is "{name}". (1) Tell me if the name on my profile should change and give the correct name. (2) Explain, in plain words, which parts of a name Google allows (real name, sometimes a branch name) and which it does not (city, keywords, taglines, phone numbers). (3) Since I cannot put keywords in the name, tell me where those words should go instead: categories, services, description and posts, with one example line for each for a {typeLabel} in {city}.',
      constraints: [GUIDELINE_RULE, 'If my real-world name itself contains a place or service word (for example it is on the signboard), say that it is allowed and explain why.'],
      verify: 'Search "{name}" on Google Maps signed out (or in an incognito tab) and check the name shows exactly as on your signboard.',
    },
  },
  {
    id: 'address',
    title: { fail: 'Address or service areas not set correctly', warn: 'Not sure the address or service areas are right' },
    problem: 'Businesses customers visit need their exact address. Businesses that go to customers (or work from home) must hide the address and set service areas.',
    why: 'Google’s guidelines say service-area businesses should have one profile with a designated service area, and do not allow P.O. boxes or remote mailboxes. Distance is one of the three things Google says local results depend on.',
    sources: [S.guidelines, S.serviceArea, S.ranking],
    steps: {
      default: [
        OPEN,
        'Click Edit profile > Location (Business location).',
        'If customers come to you: set the exact address and move the map pin onto your entrance. Add the floor or shop number in the second address line.',
        'If you go to customers or work from home: turn off "Show business address to customers" (or remove the address) and open Service areas.',
        'In Service areas, add the cities or areas you really serve around {city} (Google allows up to 20). Keep them within a realistic travel distance.',
        'Save and wait for Google’s review.',
      ],
    },
    prompt: {
      role: 'a local SEO specialist',
      task: 'Help me set the location of {name} ({typeLabel}) correctly on Google. Ask me first: do customers visit my place, do I travel to them, or both? Then (1) tell me whether to show the address, hide it, or show it with service areas; (2) if I need service areas, suggest the areas around {city} to list, nearest first, and explain how to decide how far to go; (3) write how my address should be written in the same format on my website and other listings.',
      constraints: [GUIDELINE_RULE, 'Never suggest a virtual office, co-working address or a relative’s address I do not operate from.'],
      verify: 'Open the profile on Google Maps: visitors should see the right pin (or, for service-area businesses, the areas served and no street address).',
    },
  },
  {
    id: 'phone',
    title: { fail: 'Phone number missing or not answered', warn: 'Not sure the phone number is right' },
    problem: 'Many people tap Call straight from the profile. A wrong, switched-off or agency number loses those enquiries.',
    why: 'Google’s guidelines say the phone number "must be under the direct control of the business" and recommend a local number over a central call-centre helpline. Google lets you add up to two more numbers.',
    sources: [S.guidelines, S.edit],
    steps: {
      default: [
        OPEN,
        'Click Edit profile > Contact > Phone number.',
        'Enter the number your business answers during opening hours (for example {phone}). Add up to 2 more numbers if you have them.',
        'Save. Then call the number from another phone during working hours to check it rings and someone picks up.',
        'Use the same number on your website, especially in the footer and contact page.',
      ],
    },
    prompt: {
      role: 'a customer-experience consultant for small local businesses',
      task: 'Help {name} handle phone calls from Google well. (1) Write a 2-line way to answer the phone that tells the caller they reached {name}. (2) Write a short missed-call routine: what to send on WhatsApp within minutes when we miss a call from Google. (3) Give me a one-page call log template (date, caller, what they wanted, source = Google profile, result) so we can see how many calls the profile brings.',
      constraints: [GUIDELINE_RULE, 'Follow TRAI rules: no promotional calls or SMS to people who did not ask, and no bulk messages.'],
      verify: 'Tap Call on your profile from another phone and check it rings the right number.',
    },
  },
  {
    id: 'nap',
    title: { fail: 'Name, phone or city differ between your website and profile', warn: 'Name, phone and city not compared yet' },
    problem: 'Your website and Google profile should show the same business name, phone and city, written the same way.',
    why: 'Google says businesses with complete and accurate information are more likely to show up in local results. Different details on your site and profile confuse customers and make your information harder to trust.',
    sources: [S.ranking, S.guidelines],
    steps: {
      default: [
        'Decide the one correct version of your name, phone and address (or city) for {name}.',
        OPEN,
        'Click Edit profile and make the name, phone and location match that version. Save.',
        'On your website ({website}), update the footer, the contact page and any "about" page to the same version. If your site has LocalBusiness structured data, update it too.',
        'Update the same details on Facebook, Instagram, WhatsApp Business, JustDial or other directories where you are listed.',
        'Run this tool’s NAP check again to confirm they match.',
      ],
    },
    prompt: {
      role: 'a local SEO specialist who cleans up business listings',
      task: 'Make the name, address and phone (NAP) of {name} consistent everywhere. (1) From the details I give you, decide the single correct version and write it in one block I can copy. (2) Give me a checklist of every place I should update it: Google Business Profile, my website footer and contact page, structured data, Facebook, Instagram, WhatsApp Business and Indian directories. (3) If my website has LocalBusiness JSON-LD, write the corrected block for me.',
      constraints: [GUIDELINE_RULE, 'Use the same spelling, abbreviations and phone format in every place.'],
      output: ['The one correct NAP block.', 'A checklist table: place, what to change, done (yes/no).'],
      verify: 'Run the NAP check in the free Google Business Profile Score tool again: name, phone and city should all match.',
    },
  },
  // ---------------- Categories ----------------
  {
    id: 'primary-category',
    title: { fail: 'Primary category is not the best fit', warn: 'Not sure the primary category is the best fit' },
    problem: 'The primary category tells Google what your main business is. A broad or wrong one makes you less relevant for the searches that matter.',
    why: 'Google says local results depend mainly on relevance, distance and prominence. Its guidelines say to choose categories that describe your overall core business from the provided list.',
    sources: [S.category, S.guidelines, S.ranking],
    steps: {
      default: [
        OPEN,
        'Click Edit profile > Business category.',
        'In the first box (Primary category), start typing what your main business is and pick the most specific match from Google’s list (for example "Dentist" rather than "Doctor").',
        'Do not choose a category for a service you only offer sometimes. That goes in additional categories or services.',
        'Save. Watch your profile’s performance for the next few weeks before changing it again.',
      ],
    },
    prompt: {
      role: 'a local SEO specialist who knows Google Business Profile categories well',
      task: 'Choose the best primary category for {name}, a {typeLabel} in {city} that offers: {about}. (1) Give me the 3 most likely primary categories from Google’s real category list, ranked, with one line on when each fits. (2) Tell me which one to pick for my main source of income and why. (3) Tell me what exact words to type in the category box to find it.',
      constraints: [GUIDELINE_RULE, 'Only suggest categories you are confident exist in Google’s list. If you are unsure, say so and tell me what to type to find the nearest one.'],
      output: ['A table: category, when it fits, your pick (yes/no).'],
      verify: 'Search "{typeLabel} near me" on Google Maps from your area: your profile should show the new category under its name.',
    },
  },
  {
    id: 'extra-categories',
    title: { fail: 'Extra categories are missing or used as keywords', warn: 'Not sure the extra categories are right' },
    problem: 'Additional categories should cover other real parts of your business, not keywords.',
    why: 'Google’s guidelines say to "choose the fewest number of categories it takes to describe your overall core business" and not to use categories solely as keywords.',
    sources: [S.category, S.guidelines],
    steps: {
      default: [
        OPEN,
        'Click Edit profile > Business category > Additional categories.',
        'Add a category only if it is a real, regular part of {name} that customers come for.',
        'Remove categories added only as keywords or for services you no longer offer.',
        'Save. List individual services in the Services section instead.',
      ],
    },
    prompt: {
      role: 'a local SEO specialist',
      task: 'Review the additional categories for {name}, a {typeLabel} in {city}. I will paste my current categories and my full list of services. (1) Tell me which to keep, remove or add, with one line each. (2) Move anything that is really a service (not a type of business) into a services list for my profile.',
      constraints: [GUIDELINE_RULE, 'Fewer is better: do not suggest more than 4 additional categories unless each is a real, separate part of the business.'],
      verify: 'Edit profile > Business category should show only categories that describe real parts of the business.',
    },
  },
  // ---------------- Description ----------------
  {
    id: 'description',
    title: { fail: 'No useful business description', warn: 'Not sure the description is complete' },
    problem: 'The description is your own words on the profile: what you offer, for whom and where.',
    why: 'Google says to use the description "to provide useful information on services and products offered, as well as the mission and history of your business", up to 750 characters.',
    sources: [S.edit, S.guidelines, S.complete],
    steps: {
      default: [
        OPEN,
        'Click Edit profile > About (Business information) > Description.',
        'Paste a plain description of up to 750 characters (use the AI prompt below). Put the most important line first: what you do and where.',
        'Remove links, phone numbers, prices and offers; Google does not allow them in the description.',
        'Save. Google reviews descriptions before they go live.',
      ],
    },
    prompt: {
      role: 'a local SEO copywriter who writes Google Business Profile descriptions',
      task: 'Write the Google Business Profile description for {name}, a {typeLabel} in {city}. What we offer: {about}. Ask me first for anything you need: our main services, who our customers are, the areas we serve, years in business, languages spoken and what makes us different (only things that are true). Then write 3 versions, each under 750 characters, with the most important sentence first (what we do and where). Use the words customers really search for, naturally, without stuffing.',
      constraints: [
        GUIDELINE_RULE,
        'No links, phone numbers, email addresses, prices, discounts, offers or ALL CAPS.',
        'No claims I cannot prove (no "best", "No. 1", "most trusted" or invented years, ratings or numbers).',
        'Plain, friendly English (or Hinglish if I ask).',
      ],
      output: ['Each version with its character count.', 'One line on which version you recommend and why.'],
      verify: 'After Google approves it, open your profile on Google and read the "From the business" text.',
    },
  },
  {
    id: 'description-clean',
    title: { fail: 'Description has links, prices or offers', warn: 'Description may have content Google does not allow' },
    problem: 'Links, prices, offers and promotional text are not allowed in the description.',
    why: 'Google’s guidelines say the description must not focus on special promotions, prices or sales, and "No links of any type are allowed." Breaking these can get the description removed.',
    sources: [S.guidelines],
    steps: {
      default: [
        OPEN,
        'Click Edit profile > About > Description.',
        'Delete links, phone numbers, prices, discount words, offers and ALL CAPS.',
        'Move offers to a Post (Offer type) instead, where they belong.',
        'Save.',
      ],
    },
    prompt: {
      role: 'a local SEO copywriter who knows Google’s description rules',
      task: 'I will paste the current Google Business Profile description of {name} ({typeLabel}, {city}). (1) Mark every part that breaks Google’s rules and say why. (2) Rewrite it under 750 characters without those parts, keeping the useful facts. (3) Turn any offer you removed into a short Google "Offer" post I can publish instead.',
      constraints: [GUIDELINE_RULE, 'No links, phone numbers, prices or promotions in the description.'],
      verify: 'Read the description on your live profile: no links, prices, offers or ALL CAPS.',
    },
  },
  {
    id: 'opening-date',
    title: { fail: 'Opening date missing', warn: 'Not sure the opening date is set' },
    problem: 'The opening date is a small field that shows how long you have been in business.',
    why: 'Google’s "Complete your Business Profile" page lists the opening date as part of a complete profile and says Google may use it to show how many years you have been operating.',
    sources: [S.complete, S.edit],
    steps: {
      default: [OPEN, 'Click Edit profile > About > Opening date.', 'Enter the month and year {name} first opened (the real date only).', 'Save.'],
    },
    prompt: {
      role: 'a Google Business Profile specialist',
      task: 'Make a list of every small field on the Google Business Profile of {name} ({typeLabel}, {city}) that is quick to complete (opening date, extra phone numbers, attributes, social links where available, service areas, more hours). For each, tell me the exact menu path and what to enter.',
      constraints: [GUIDELINE_RULE],
      verify: 'Edit profile > About should show the opening date.',
    },
  },
  // ---------------- Hours and attributes ----------------
  {
    id: 'hours',
    title: { fail: 'Opening hours missing or wrong', warn: 'Not sure the opening hours are right' },
    problem: 'Wrong or missing hours send customers to a closed door, or stop them calling while you are open.',
    why: 'Google lists keeping hours up to date among its tips to improve local ranking, and its guidelines ask for your regular customer-facing hours.',
    sources: [S.hours, S.guidelines, S.ranking],
    steps: {
      default: [
        OPEN,
        'Click Edit profile > Hours.',
        'Set "Open with main hours" and enter each day’s hours. Mark closed days as closed. Split hours (for example a lunch break) can be added as a second slot.',
        'If you have separate hours for some services (for example delivery or a pharmacy counter), add them under More hours.',
        'Save.',
      ],
    },
    prompt: {
      role: 'a Google Business Profile specialist',
      task: 'Help me set the hours for {name} ({typeLabel}, {city}) on Google. Ask me my real timings for each day and any breaks. Then give me (1) the main hours exactly as I should enter them, (2) whether I need More hours for specific services and which, and (3) a yearly reminder list of Indian festivals and public holidays when I should set special hours ahead of time.',
      constraints: [GUIDELINE_RULE, 'Only customer-facing hours, not staff working hours.'],
      verify: 'Check the hours on your live profile on Google Maps for today and tomorrow.',
    },
  },
  {
    id: 'special-hours',
    title: { fail: 'Special hours not set for holidays', warn: 'Not sure special hours are set' },
    problem: 'On festivals and holidays your normal hours may be wrong. Special hours tell customers before they travel.',
    why: 'Google’s ranking tips name "special store hours" as part of keeping your business information up to date.',
    sources: [S.specialHours, S.ranking],
    steps: {
      default: [
        OPEN,
        'Click Edit profile > Hours > Special hours (or Add special hours).',
        'Pick the date, then set it as closed or enter the hours for that day.',
        'Add the next few holidays now, so you do not forget.',
        'Save.',
      ],
    },
    prompt: {
      role: 'a Google Business Profile specialist',
      task: 'Make a 12-month calendar of the festivals, public holidays and local events in {city} when {name} ({typeLabel}) might change its hours. For each, add a reminder date a week before, and a short Google post idea announcing the hours.',
      constraints: [GUIDELINE_RULE, 'Mark any date you are not sure of as "check the exact date".'],
      verify: 'Search for your profile on a holiday date in the calendar view of Edit profile > Hours: the special hours should show.',
    },
  },
  {
    id: 'attributes',
    title: { fail: 'Attributes not set', warn: 'Not sure the attributes are set' },
    problem: 'Attributes are short facts like accessibility, payment options or online appointments that help people choose.',
    why: 'Google’s "Complete your Business Profile" page asks you to select relevant, accurate attributes; the list you see depends on your category.',
    sources: [S.attributes, S.complete],
    steps: {
      default: [
        OPEN,
        'Click Edit profile > More (or Attributes).',
        'Go through every attribute shown and set only the ones that are true for {name}.',
        'If you offer online consultations or classes, set the online attributes too.',
        'Save.',
      ],
    },
    prompt: {
      role: 'a Google Business Profile specialist',
      task: 'Help me fill in the attributes for {name}, a {typeLabel} in {city}. List the attributes Google commonly offers for this kind of business (accessibility, amenities, payments, service options, online services, ownership). For each one, ask me a yes/no question so I can answer quickly, then give me the final list to set.',
      constraints: [GUIDELINE_RULE, 'Only attributes that are true. Say that the exact list depends on my category.'],
      verify: 'Edit profile > More should show your answers saved.',
    },
  },
  // ---------------- Photos and videos ----------------
  {
    id: 'logo-cover',
    title: { fail: 'No logo or cover photo', warn: 'Not sure the logo and cover photo are set' },
    problem: 'The logo helps people recognise you; the cover photo is the first image many see.',
    why: 'Google’s photos page describes the logo as helping customers recognise your business and the cover photo as the one that best represents it. Photos need to be JPG or PNG, 10 KB to 5 MB.',
    sources: [S.photos, S.photoPolicy],
    steps: {
      default: [
        OPEN,
        'Click Photos (or Add photo) > Logo, and upload a square logo (Google recommends photos of 720 x 720 px; the minimum is 250 x 250 px).',
        'Click Photos > Cover photo, and upload a clear, well-lit photo of your shop front, clinic or best work.',
        'Wait 24 to 48 hours for them to appear. If the logo does not show, check that name, address, categories, phone and hours are complete.',
      ],
    },
    prompt: {
      role: 'a brand photographer who shoots for small local businesses on a phone',
      task: 'Help me choose and shoot the logo and cover photo for the Google profile of {name} ({typeLabel}, {city}). (1) Tell me how to export my logo as a square image that stays readable when small. (2) Give me 5 cover photo ideas that show what we do at a glance, with phone camera tips (light, angle, what to keep out of frame).',
      constraints: [GUIDELINE_RULE, 'Real photos only: no stock photos, no text-heavy banners, no collages.'],
      verify: 'Open your profile on Google Maps on a phone: the logo and cover photo should show.',
    },
  },
  {
    id: 'real-photos',
    title: { fail: 'Not enough real photos', warn: 'Not sure the photos show the business well' },
    problem: 'Customers want to see the place, the people and the work before they visit or call.',
    why: 'Google’s "Complete your Business Profile" page says to add photos or videos regularly "to promote engagement with your customers and boost your ranking in search results". Its photo policy does not allow stock or misleading images.',
    sources: [S.photos, S.complete, S.photoPolicy],
    steps: {
      default: [
        'Shoot on your phone in daylight: the outside (so people recognise the entrance), the inside, your team at work, and your products or finished work.',
        OPEN,
        'Click Photos > Add photos, and upload them (JPG or PNG, 10 KB to 5 MB, in focus and well lit).',
        'Do not add stock photos, photos with big text, or photos of other businesses.',
        'Check the Photos tab on Google Maps after 24 to 48 hours.',
      ],
    },
    prompt: {
      role: 'a local business photographer who shoots on a phone',
      task: 'Make a photo shot list for the Google profile of {name}, a {typeLabel} in {city}. Give me 20 shots, grouped as outside, inside, team, work or products, and "at work". For each: what to show, the best time of day, and one phone camera tip. Then give me a simple plan to add 4 new photos every month.',
      constraints: [GUIDELINE_RULE, 'Respect customers’ privacy: no faces of customers or patients without their written consent, no personal documents or screens in the frame.'],
      output: ['The shot list as a table: group, shot, time of day, tip.'],
      verify: 'Open the Photos tab of your profile on Google Maps: outside, inside, team and work should all be there.',
    },
  },
  {
    id: 'fresh-photos',
    title: { fail: 'No new photos in the last 30 days', warn: 'Not sure when photos were last added' },
    problem: 'Old photos can show a place that no longer looks the same, and an inactive profile.',
    why: 'Google’s "Complete your Business Profile" page says to add photos or videos regularly. Your newest uploads appear first on the profile.',
    sources: [S.complete, S.photos],
    steps: {
      default: [
        'Pick one day a month (for example the 1st) as your photo day and put a reminder on your phone.',
        'On that day, shoot 4 new photos: one new piece of work or product, one of the team, one of the place, one seasonal.',
        OPEN,
        'Upload them under Photos > Add photos.',
      ],
    },
    prompt: {
      role: 'a social media manager for local businesses',
      task: 'Make a 12-month photo calendar for the Google profile of {name} ({typeLabel}, {city}): 4 photo ideas a month, tied to seasons, festivals and what customers ask about. Mark which photo could also become a Google post that month.',
      constraints: [GUIDELINE_RULE, 'Real photos only, no stock images.'],
      verify: 'The Photos tab should show new photos from this month first.',
    },
  },
  {
    id: 'video',
    title: { fail: 'No video on the profile', warn: 'Not sure a video is on the profile' },
    problem: 'A short video shows the place and the work better than a photo.',
    why: 'Google’s ranking tips say you can "show customers what you offer and tell the story of your business with photos and videos". Videos must be up to 30 seconds, up to 75 MB, 720p or higher.',
    sources: [S.photos, S.ranking],
    steps: {
      default: [
        'Record a steady, 15 to 30 second video on your phone (720p or higher): walk in from the entrance, show the inside and the work.',
        OPEN,
        'Click Photos > Add photos and videos (Video tab), and upload it (up to 75 MB).',
        'Check it after 24 to 48 hours on the Photos tab.',
      ],
    },
    prompt: {
      role: 'a short-form video creator for local businesses',
      task: 'Plan 3 short videos (each 15 to 30 seconds) for the Google profile of {name} ({typeLabel}, {city}): a walk-through, a "how we work" video and a finished-work video. For each, give a shot-by-shot plan with seconds, and phone settings for clear, steady video.',
      constraints: [GUIDELINE_RULE, 'Videos must be up to 30 seconds and real footage of the business. No customer faces without consent.'],
      verify: 'The Videos tab on your profile should show the new video.',
    },
  },
  // ---------------- Services and products ----------------
  {
    id: 'services',
    title: { fail: 'Services not listed', warn: 'Not sure the services list is complete' },
    problem: 'The services list tells customers (and Google) everything you do, beyond your categories.',
    why: 'Google’s "Complete your Business Profile" page says to add the services you offer so customers know what you do; you can choose suggested services or add custom ones with a description.',
    sources: [S.services, S.complete],
    steps: {
      default: [
        OPEN,
        'Click Edit services (or Edit profile > Services).',
        'Tick the suggested services that you really offer, then click "Add custom service" for the rest.',
        'Open each service and add a short description (use the AI prompt below). Leave the price empty if you do not want to show one.',
        'Save.',
      ],
    },
    prompt: {
      role: 'a local SEO copywriter',
      task: 'Write the services list for the Google profile of {name}, a {typeLabel} in {city} that offers: {about}. Ask me for my full list of services first. Then, for each service, write a service name (the words customers use) and a short, plain description (2 to 3 sentences): what it is, who it is for and what the customer gets.',
      constraints: [GUIDELINE_RULE, 'No prices unless I give them, no claims I cannot prove, no links or phone numbers.'],
      output: ['A table: service name, description, character count.'],
      verify: 'Open your profile on Google and tap Services: every service should show with its description.',
    },
  },
  {
    id: 'products',
    title: { fail: 'Products not added', warn: 'Not sure the products are added' },
    problem: 'Products let nearby shoppers see what you sell before they visit.',
    why: 'Google’s "Complete your Business Profile" page says retailers can show nearby shoppers what they sell by adding products with the Product Editor or through a point-of-sale connection.',
    sources: [S.complete, S.photoPolicy],
    steps: {
      default: [
        OPEN,
        'Click Products (or Edit products) > Add product.',
        'Add your 10 best sellers first: product name, a real photo, category, a short description and, if you choose, the price.',
        'Add a button (for example Order online or Learn more) that links to the product page on your website.',
        'Save. Add more products over time.',
      ],
    },
    prompt: {
      role: 'a retail merchandiser who writes product listings',
      task: 'Write Google Business Profile product listings for {name} ({typeLabel}, {city}). I will paste my top products. For each, write a product name, a category to group it under, a short, plain description (what it is, who it is for, key details) and a photo idea.',
      constraints: [GUIDELINE_RULE, 'Only facts I give you; no invented features, prices, discounts or health claims.'],
      verify: 'Open your profile on Google and tap Products: the items should show with photos.',
    },
  },
  // ---------------- Posts ----------------
  {
    id: 'posts',
    title: { fail: 'No post in the last 14 days', warn: 'Not sure when the last post was' },
    problem: 'Posts share news, offers and events on your profile. Without them the profile looks inactive.',
    why: 'Google’s posts page lets you share updates, offers and events, schedule them and set them to repeat. Posts older than 6 months are archived unless a date range is set.',
    sources: [S.posts, S.photoPolicy],
    steps: {
      default: [
        OPEN,
        'Click Add update (or Posts > Add post) and choose Update, Offer or Event.',
        'Add a real photo, 2 to 4 short sentences and a button (Call now, Book, Learn more).',
        'Use "Schedule" to plan the next 4 weeks in one sitting.',
        'Click Post. Set a weekly reminder to keep it going.',
      ],
    },
    prompt: {
      role: 'a local social media manager who writes Google Business Profile posts',
      task: 'Write 4 weeks of Google Business Profile posts for {name}, a {typeLabel} in {city} that offers: {about}. One post a week: week 1 a service spotlight (Update), week 2 a common customer question answered (Update), week 3 an offer only if I confirm one (Offer, otherwise another Update), week 4 behind the scenes or an event. For each post: type, a title, 2 to 4 short sentences, the button to use, and the real photo I should take for it.',
      constraints: [GUIDELINE_RULE, 'No phone numbers in the post text (use the Call button), no invented offers, prices or results, no ALL CAPS.'],
      output: ['A table: week, post type, title, text, button, photo idea.'],
      verify: 'Open your profile on Google: the latest post should show with today’s date.',
    },
  },
  {
    id: 'post-quality',
    title: { fail: 'Posts have no photo or button', warn: 'Not sure the posts have a photo and button' },
    problem: 'A post without a photo is easy to skip, and one without a button gives people nothing to do next.',
    why: 'Google’s posts page lets you add photos and an optional button to each post; its tips ask for a descriptive title and clear details.',
    sources: [S.posts],
    steps: {
      default: [
        OPEN,
        'Open Posts and edit your latest post (or create a new one).',
        'Add a real photo of the product, service or team.',
        'Choose a button: Call now for calls, Book for appointments, Learn more or Order online with a link to the right page of your website.',
        'Save. Do the same for every future post.',
      ],
    },
    prompt: {
      role: 'a local social media manager',
      task: 'I will paste my last 3 Google posts for {name} ({typeLabel}, {city}). Rewrite each with a clear title, a first line that says what is in it for the customer, and the best button to use. Tell me which photo to add to each.',
      constraints: [GUIDELINE_RULE, 'No invented offers or prices.'],
      verify: 'Each post on your profile should show a photo and a button.',
    },
  },
  // ---------------- Reviews and replies ----------------
  {
    id: 'review-ask',
    title: { fail: 'Not asking every customer for a review', warn: 'Not sure reviews are asked for every time' },
    problem: 'Most happy customers never leave a review unless you ask, at the right moment, with a one-tap link.',
    why: 'Google says "More reviews and positive ratings can help your business’s local ranking" and that you can share a review link or QR code. Our free Google Review Link and QR tool makes the link and QR for you.',
    sources: [S.reviewLink, S.reviewTips, S.ranking],
    steps: {
      default: [
        OPEN,
        'Click Ask for reviews (or Get more reviews) and copy the review link. Or make the link and a printable QR code with the free Google Review Link and QR tool: veloxisglobal.com/tools/google-review-link.',
        'Save the link as a WhatsApp Business quick reply (for example /review).',
        'Send it to every customer the same day you finish the sale or visit, with one short line asking for honest feedback.',
        'Print the QR code for your counter or reception, and add the link to your invoices and email signature.',
      ],
    },
    prompt: {
      role: 'a customer-experience consultant for local businesses in India',
      task: 'Write the review request messages for {name}, a {typeLabel} in {city}. (1) A WhatsApp message (under 300 characters) to send the same day, with a [review link] placeholder. (2) A gentle reminder for 3 days later, sent once only. (3) A short line staff can say in person at the counter. (4) A line for invoices and email signatures. Give each in English and Hinglish.',
      constraints: [
        GUIDELINE_RULE,
        'Ask every customer for honest feedback, not only happy ones (no review gating).',
        'No discounts, gifts or rewards for reviews, and no asking for 5 stars.',
      ],
      verify: 'Open the review link on your phone: it should open the review box for {name} directly.',
    },
  },
  {
    id: 'review-reply',
    title: { fail: 'Reviews left without a reply', warn: 'Not sure every review gets a reply' },
    problem: 'Unanswered reviews, especially negative ones, look like nobody is listening.',
    why: 'Google says "When you reply to customer reviews, it shows that you value their feedback" and that helpful replies show you are responsive. Our free Review Reply Writer drafts polite replies for you.',
    sources: [S.reviews, S.ranking],
    steps: {
      default: [
        OPEN,
        'Click Read reviews (or Reviews).',
        'Next to each review without an owner reply, click Reply.',
        'Write a short, personal reply: thank them, mention what they liked (or say sorry and offer to fix it offline). Draft it with the free Review Reply Writer: veloxisglobal.com/tools/review-reply-writer.',
        'Click Reply. Do this at least twice a week.',
      ],
    },
    prompt: {
      role: 'a customer-care manager who writes replies to Google reviews',
      task: 'Write replies to the Google reviews of {name} ({typeLabel}, {city}). I will paste the reviews. For each: a reply under 500 characters that thanks the person by first name, mentions something specific from their review, and for a negative review says sorry, does not argue, and invites them to message us so we can fix it. Also give me 3 reusable reply templates for 5-star reviews with no text.',
      constraints: [
        GUIDELINE_RULE,
        'Never share private details about the customer (no order, treatment or medical details), never blame the customer, never offer anything in return for changing the review.',
        'Plain, warm English (Hinglish only if the review is in Hinglish).',
      ],
      verify: 'Open Reviews on your profile: every review should show "Response from the owner".',
    },
  },
  {
    id: 'review-rules',
    title: { fail: 'Review practices may break Google’s policy', warn: 'Not sure review practices follow Google’s policy' },
    problem: 'Paying for reviews, giving discounts for them or only asking happy customers can get reviews removed or the profile restricted.',
    why: 'Google’s "Complete your Business Profile" page warns that soliciting reviews through incentives or review stations at your location violates its review policies; the Maps content policy also bans fake engagement.',
    sources: [S.mapsPolicy, S.complete, S.reviewTips],
    steps: {
      default: [
        'Stop any discount, gift, cash or freebie linked to leaving a review, including ones staff offer on their own.',
        'Ask every customer the same way (not only the happy ones), with the same link.',
        'Do not post reviews yourself, from family, staff or a review seller, and do not set up a tablet or phone at your place for customers to review on.',
        'Tell your staff these rules in one short meeting and pin them on the staff WhatsApp group.',
      ],
    },
    prompt: {
      role: 'a compliance-minded local marketing consultant',
      task: 'Write a one-page review policy for the staff of {name} ({typeLabel}, {city}): what they may do to ask for reviews, what they must never do, and a 3-line script to ask in person. Then write a short WhatsApp message to share it with the team.',
      constraints: [GUIDELINE_RULE, 'Follow Google’s Maps user generated content policy: no incentives, no review gating, no fake or self-written reviews, no review stations on site.'],
      verify: 'Ask a staff member to explain how they ask for reviews: it should match the policy.',
    },
  },
  // ---------------- Messaging and booking ----------------
  {
    id: 'chat',
    title: { fail: 'No WhatsApp or text chat on the profile', warn: 'Not sure chat is set up' },
    problem: 'Many customers would rather message than call. Where Google offers it, you can add WhatsApp or text chat to your profile.',
    why: 'Google’s chat page says verified profiles can add a WhatsApp or text messaging option under Contact, in select regions. If you add both, only the text option shows.',
    sources: [S.chat],
    steps: {
      default: [
        OPEN,
        'Click Edit profile > Contact > Chat (if you do not see Chat, it is not offered for your profile yet).',
        'Choose WhatsApp and paste your click-to-chat link (https://wa.me/91XXXXXXXXXX with your WhatsApp Business number), or choose Text message and enter a number that receives texts.',
        'Save, then tap Chat on your live profile to test it.',
        'In the WhatsApp Business app, set a greeting message and quick replies, so people who message from Google get an answer fast.',
      ],
    },
    prompt: {
      role: 'a WhatsApp Business setup specialist for local businesses',
      task: 'Set up WhatsApp replies for people who message {name} ({typeLabel}, {city}) from Google. Write (1) a greeting message, (2) an away message for after hours, (3) 6 quick replies for the questions customers ask most (location, timings, prices on request, booking, services, review link), and (4) labels to sort chats (new enquiry, booked, follow up, done).',
      constraints: [GUIDELINE_RULE, 'Follow the WhatsApp Business Policy: reply to people who message us; no bulk or cold messages.'],
      verify: 'Tap Chat on your live Google profile from another phone and check the greeting arrives.',
    },
  },
  {
    id: 'booking',
    title: { fail: 'No booking link for a business that takes bookings', warn: 'Not sure a booking link is set' },
    problem: 'If customers book appointments, tables or visits, a booking link lets them do it straight from Google.',
    why: 'Google lets verified profiles add booking links, or connect a supported booking provider. Its link policy does not allow social media, messaging, app store links or link shorteners as booking links.',
    sources: [S.links, S.linkPolicy, S.bookings],
    steps: {
      default: [
        OPEN,
        'Click Edit profile > Bookings (or Booking links) > Add link.',
        'Paste the page on your website (or booking tool) where customers can book. Do not use a WhatsApp, Instagram or shortened link here.',
        'Save. If your booking software is a Google partner, you can connect it instead and get a Book button.',
        'Test the link from your phone.',
      ],
    },
    prompt: {
      role: 'a booking and appointment-flow consultant for local businesses',
      task: 'Help {name} ({typeLabel}, {city}) take bookings from Google. (1) Ask me how we take bookings today. (2) Suggest the simplest way to give customers a booking page (my own website page, or a booking tool), with the pros and cons of each. (3) Write the text for the booking page: what they can book, what happens next and what to bring.',
      constraints: [GUIDELINE_RULE, 'Do not invent features of booking tools; tell me to check each tool’s own site.'],
      verify: 'Tap the booking link on your live profile: it should open the booking page.',
    },
  },
  // ---------------- Website link and tracking ----------------
  {
    id: 'website-link',
    title: { fail: 'Website button does not open your own site', warn: 'Not sure where the website button goes' },
    problem: 'The website button should open your own website page for this business, not a social page, WhatsApp or a short link.',
    why: 'Google’s guidelines ask for "a website that represents your individual business location" and do not allow URLs that redirect users to other landing pages. Google also says Googlebot must not be blocked from the site.',
    sources: [S.guidelines, S.edit],
    steps: {
      default: [
        OPEN,
        'Click Edit profile > Contact > Website.',
        'Enter the full address of your own website starting with https:// (for example {website}). If you have several branches, use the page for this branch.',
        'Save, then tap Website on your live profile from a phone to check it opens fast and shows your phone and WhatsApp near the top.',
        'Check the page with our free Lead Leak Checker (veloxisglobal.com/tools/lead-leak-checker) so visitors from Google can reach you easily.',
      ],
    },
    prompt: {
      role: 'a local SEO and landing-page specialist',
      task: 'Help me decide which page of my website the Google profile of {name} ({typeLabel}, {city}) should link to, and improve it. Ask me for my website pages. Then (1) pick the best page and say why, (2) list what that page must show above the fold for visitors from Google (name, city, main services, call and WhatsApp buttons, directions), and (3) write the top section text for it.',
      constraints: [GUIDELINE_RULE, 'The link must be my own site, not a social page or short link.'],
      verify: 'Tap Website on your live profile: it should open your own page, fast, on mobile data.',
    },
  },
  {
    id: 'utm',
    title: { fail: 'Website link has no UTM tags', warn: 'Not sure the website link is tagged' },
    problem: 'Without UTM tags, visits from your profile can mix with other traffic in your analytics, so you cannot see what the profile brings.',
    why: 'Google Analytics reads UTM parameters (utm_source, utm_medium, utm_campaign) to show where visits come from. Tagging the profile link is our recommendation, not a Google Business Profile rule; the link must still open your own page.',
    sources: [S.utm, S.edit],
    steps: {
      default: [
        'Build the tagged link with the free UTM Builder (veloxisglobal.com/tools/utm-builder): source = google, medium = organic, campaign = gbp. For example {website}?utm_source=google&utm_medium=organic&utm_campaign=gbp.',
        'Open the tagged link once in your browser to check the page still loads.',
        OPEN,
        'Click Edit profile > Contact > Website, paste the tagged link and save.',
        'After a few days, in Google Analytics open Reports > Acquisition > Traffic acquisition and look for campaign "gbp".',
      ],
    },
    prompt: {
      role: 'a Google Analytics 4 specialist who explains things simply',
      task: 'Help me track visits from the Google Business Profile of {name} to my website {website}. (1) Write the exact tagged link to use, all lowercase. (2) Tell me, click by click, where to see these visits in GA4 and how to see which of them called, sent a WhatsApp or filled a form. (3) If I also use booking or product links on the profile, give me tagged versions with a different utm_content for each.',
      constraints: [GUIDELINE_RULE, 'Use lowercase UTM values only, and never put personal data (names, phones, emails) in a URL.'],
      verify: 'Open the tagged link, then check GA4 > Reports > Realtime: the visit should show source google and campaign gbp.',
    },
  },
];
