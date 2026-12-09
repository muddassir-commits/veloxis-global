// Google Business Profile Score: the checklist. Each item is a yes / no / not sure question about the
// visitor's own profile, tied to Google's own help pages (links checked live on 9 Dec 2026).
// Weights are OUR OWN weighting of how much each item matters for being found and chosen; they are
// stated on the page as such and are not a Google score. Score = weight of "yes" answers / weight of
// the items that apply x 100. Pure data, safe in the browser.

export type GroupId = 'basics' | 'category' | 'description' | 'hours' | 'photos' | 'offer' | 'posts' | 'reviews' | 'contact' | 'website';

export const GROUPS: { id: GroupId; label: string }[] = [
  { id: 'basics', label: 'Basics and NAP (name, address, phone)' },
  { id: 'category', label: 'Categories' },
  { id: 'description', label: 'Description' },
  { id: 'hours', label: 'Hours and attributes' },
  { id: 'photos', label: 'Photos and videos' },
  { id: 'offer', label: 'Services and products' },
  { id: 'posts', label: 'Posts' },
  { id: 'reviews', label: 'Reviews and replies' },
  { id: 'contact', label: 'Messaging and booking' },
  { id: 'website', label: 'Website link and tracking' },
];

export interface GbpItem {
  id: string;
  group: GroupId;
  /** The question, answered yes / no / not sure. "Yes" is always the good answer. */
  q: string;
  /** One line on how to check it. */
  how: string;
  weight: number;
  /** Label for the "does not apply" choice; items without it always apply. */
  na?: string;
}

export const ITEMS: GbpItem[] = [
  // Basics and NAP: 23
  { id: 'verified', group: 'basics', weight: 6, q: 'Is your profile verified?', how: 'Search "my business" on Google while signed in. If you can edit the profile and see no "Verify" prompt, it is verified.' },
  { id: 'owner', group: 'basics', weight: 2, q: 'Is the business itself the primary owner, with its own Google account?', how: 'In the profile menu, open Business Profile settings > People and access. The primary owner should be your business account, not a staff member or an agency.' },
  { id: 'name', group: 'basics', weight: 5, q: 'Is the business name exactly your real-world name, with no city, keywords, "best" or taglines added?', how: 'Compare the name on Google with your signboard, letterhead and invoices.' },
  { id: 'address', group: 'basics', weight: 4, q: 'Is the address exact (if customers visit you), or hidden with service areas set (if you go to customers)?', how: 'Edit profile > Location. Customers who visit need the real address; home-based and on-site businesses hide it and set service areas.' },
  { id: 'phone', group: 'basics', weight: 4, q: 'Does the profile show a phone number your business controls and actually answers?', how: 'Edit profile > Contact. Call the number from another phone during working hours.' },
  { id: 'nap', group: 'basics', weight: 2, q: 'Are the name, phone and city written the same way on your website and on your profile?', how: 'Use the NAP check below, or compare your website footer and contact page with the profile.' },
  // Categories: 11
  { id: 'primary-category', group: 'category', weight: 8, q: 'Is your primary category the most specific one for your main business (for example "Dentist", not "Doctor")?', how: 'Edit profile > Business category. The first category is the primary one.' },
  { id: 'extra-categories', group: 'category', weight: 3, q: 'Are your extra categories few, and only for services you really offer?', how: 'Edit profile > Business category > Additional categories. Remove any added only as keywords.' },
  // Description: 6
  { id: 'description', group: 'description', weight: 3, q: 'Do you have a description that says what you offer, for whom and where (up to 750 characters)?', how: 'Edit profile > About > Description.' },
  { id: 'description-clean', group: 'description', weight: 2, q: 'Is the description free of links, prices, offers, phone numbers and ALL CAPS?', how: 'Read your description once: anything that looks like an ad or a link has to go.' },
  { id: 'opening-date', group: 'description', weight: 1, q: 'Have you added your opening date?', how: 'Edit profile > About > Opening date (month and year).' },
  // Hours and attributes: 10
  { id: 'hours', group: 'hours', weight: 5, q: 'Are your regular opening hours set and correct for every day?', how: 'Edit profile > Hours. Check each day, including the days you are closed.', na: 'No fixed hours (on call or by appointment only)' },
  { id: 'special-hours', group: 'hours', weight: 3, q: 'Do you set special hours for holidays and festivals before they come?', how: 'Edit profile > Hours > Special hours.', na: 'No fixed hours' },
  { id: 'attributes', group: 'hours', weight: 2, q: 'Have you set the attributes that apply to you (for example accessibility, payments, online appointments)?', how: 'Edit profile > More. The list depends on your category.' },
  // Photos and videos: 12
  { id: 'logo-cover', group: 'photos', weight: 3, q: 'Have you added a logo and a cover photo?', how: 'Open your profile > Photos > Add photos, then choose Logo and Cover photo.' },
  { id: 'real-photos', group: 'photos', weight: 4, q: 'Do you have real photos of the outside, the inside, your team and your work or products (no stock photos)?', how: 'Open your profile on Google Maps and look at the Photos tab as a customer would.' },
  { id: 'fresh-photos', group: 'photos', weight: 3, q: 'Have you added new photos in the last 30 days?', how: 'On the Photos tab, your newest uploads appear first. Check their dates.' },
  { id: 'video', group: 'photos', weight: 2, q: 'Have you added at least one short video (up to 30 seconds)?', how: 'Photos > Add photos and videos > choose a video file.' },
  // Services and products: 8
  { id: 'services', group: 'offer', weight: 5, q: 'Have you listed your main services, each with a short description?', how: 'Edit profile > Services (or "Edit services" on the profile).', na: 'I only sell products' },
  { id: 'products', group: 'offer', weight: 3, q: 'Have you added your main products, with a photo and description each?', how: 'Open your profile > Products > Add product.', na: 'I do not sell products' },
  // Posts: 6
  { id: 'posts', group: 'posts', weight: 4, q: 'Have you published a post (update, offer or event) in the last 14 days?', how: 'Open your profile > Posts (or Add update). Check the date of the latest one.' },
  { id: 'post-quality', group: 'posts', weight: 2, q: 'Do your posts have a real photo and a button (Call, Book, Learn more)?', how: 'Open your last 3 posts on Google and look for a photo and a button.' },
  // Reviews and replies: 13
  { id: 'review-ask', group: 'reviews', weight: 5, q: 'Do you send your Google review link or QR code to every customer after the sale or visit?', how: 'Open your profile > Ask for reviews (or Get more reviews) to find the link.' },
  { id: 'review-reply', group: 'reviews', weight: 5, q: 'Do you reply to every review, good and bad, within a few days?', how: 'Open your profile > Read reviews. Look for reviews with no reply from the owner.' },
  { id: 'review-rules', group: 'reviews', weight: 3, q: 'Do you avoid paying or giving discounts for reviews, and ask every customer (not only happy ones)?', how: 'Think about how reviews are asked for today, including by your staff.' },
  // Messaging and booking: 5
  { id: 'chat', group: 'contact', weight: 3, q: 'Have you added WhatsApp or text chat to the profile?', how: 'Edit profile > Contact > Chat. Google offers this in select regions only.', na: 'The Chat option is not shown for my profile' },
  { id: 'booking', group: 'contact', weight: 2, q: 'If customers book appointments, tables or visits, is there a booking link on the profile?', how: 'Edit profile > Bookings (or Booking links).', na: 'Customers do not book in advance' },
  // Website link and tracking: 6
  { id: 'website-link', group: 'website', weight: 4, q: 'Does the website button open your own website page for this location (not a social page, WhatsApp or a link shortener)?', how: 'Tap Website on your profile from a phone and see where it lands.' },
  { id: 'utm', group: 'website', weight: 2, q: 'Does the website link carry UTM tags, so your analytics can show visits from the profile?', how: 'Look at the link in Edit profile > Contact > Website. It should end with something like ?utm_source=google&utm_medium=organic&utm_campaign=gbp.' },
];

export type Answer = 'yes' | 'no' | 'unsure' | 'na';
export type Answers = Partial<Record<string, Answer>>;
export const ITEM_IDS = ITEMS.map((i) => i.id);
export const TOTAL_WEIGHT = ITEMS.reduce((s, i) => s + i.weight, 0);
