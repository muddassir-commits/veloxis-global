// Data for the Google Business Profile Post Writer (/tools/gbp-post-writer): phrase banks in English, Hinglish and
// Hindi, post themes with photo ideas and best-practice notes, and the real Google post button names.
// All text is written by us (no AI API, no invented numbers). Placeholders: {biz} {svc} {city} {inCity} {title}
// {start} {end} {terms}. Texts never contain phone numbers, e-mail addresses or links: Google's posts help page says
// posts with a phone number may be rejected, and a "Call now" button uses the verified profile number instead.

export type Lang = 'en' | 'hinglish' | 'hi';
export const LANGS: { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'hinglish', label: 'Hinglish' },
  { value: 'hi', label: 'Hindi' },
];

export type PostType = 'update' | 'offer' | 'event';

/** Button names as Google shows them when you add a post (Business Profile > Posts > Add post > Add a button). */
export const CTAS = [
  { value: 'book', label: 'Book' },
  { value: 'order', label: 'Order online' },
  { value: 'buy', label: 'Buy' },
  { value: 'learn', label: 'Learn more' },
  { value: 'signup', label: 'Sign up' },
  { value: 'call', label: 'Call now' },
] as const;
export type CtaKey = (typeof CTAS)[number]['value'];

/** Starting button for each business type (the visitor can change it). */
export const DEFAULT_CTA: Record<string, CtaKey> = {
  ecommerce: 'buy',
  clinic: 'book',
  'real-estate': 'learn',
  'local-service': 'call',
  coaching: 'signup',
  restaurant: 'order',
  agency: 'learn',
  other: 'learn',
};

/** Google lets post text run to 1,500 characters in the post box; shorter reads better on a phone. */
export const POST_LIMIT = 1500;
export const POST_TARGET = 300;

/** Closing line that points at the button (never a phone number). Two variants per language. */
export const CLOSERS: Record<CtaKey, Record<Lang, string[]>> = {
  book: {
    en: ['Tap Book to pick a time that suits you.', 'Use the Book button below to reserve your slot.'],
    hinglish: ['Apna time chunne ke liye Book button dabayein.', 'Niche Book button se apna slot pakka karein.'],
    hi: ['अपना समय चुनने के लिए Book बटन दबाएँ।', 'नीचे Book बटन से अपना स्लॉट पक्का करें।'],
  },
  order: {
    en: ['Tap Order online to place your order.', 'Order online with the button below.'],
    hinglish: ['Order karne ke liye Order online button dabayein.', 'Niche ke button se online order karein.'],
    hi: ['ऑर्डर करने के लिए Order online बटन दबाएँ।', 'नीचे के बटन से ऑनलाइन ऑर्डर करें।'],
  },
  buy: {
    en: ['Tap Buy to see it in our store.', 'Find it in our online store with the Buy button.'],
    hinglish: ['Hamare store mein dekhne ke liye Buy button dabayein.', 'Buy button se ise online dekhein.'],
    hi: ['हमारे स्टोर में देखने के लिए Buy बटन दबाएँ।', 'Buy बटन से इसे ऑनलाइन देखें।'],
  },
  learn: {
    en: ['Tap Learn more for the details.', 'Learn more with the button below.'],
    hinglish: ['Poori jankari ke liye Learn more dabayein.', 'Niche Learn more button se details dekhein.'],
    hi: ['पूरी जानकारी के लिए Learn more दबाएँ।', 'नीचे Learn more बटन से विवरण देखें।'],
  },
  signup: {
    en: ['Tap Sign up to join.', 'Sign up with the button below.'],
    hinglish: ['Judne ke liye Sign up button dabayein.', 'Niche Sign up button se register karein.'],
    hi: ['जुड़ने के लिए Sign up बटन दबाएँ।', 'नीचे Sign up बटन से रजिस्टर करें।'],
  },
  call: {
    en: ['Tap Call now to talk to us.', 'Questions? Tap Call now.'],
    hinglish: ['Baat karne ke liye Call now dabayein.', 'Koi sawal ho to Call now dabayein.'],
    hi: ['बात करने के लिए Call now दबाएँ।', 'कोई सवाल हो तो Call now दबाएँ।'],
  },
};

export interface Theme {
  id: string;
  label: string;
  /** What to shoot (real photo of the real business; no stock). {svc} {biz} filled in. */
  photo: string;
  /** One-line best-practice note, from Google's posts help or plain posting sense. */
  note: string;
  en: string[];
  hinglish: string[];
  hi: string[];
}

export const THEMES: Theme[] = [
  {
    id: 'spotlight',
    label: 'Service / product spotlight',
    photo: 'A clear, bright photo of {svc} as customers really get it. Daylight, nothing cluttered, taken this month.',
    note: 'Name one thing per post. A post about one service reads better than a list of ten.',
    en: [
      '{biz} {inCity}: this week we are putting {svc} in the spotlight. Ask us what is included and what suits you best.',
      'Looking for {svc} {inCity}? {biz} can help, and we are happy to answer your questions first.',
    ],
    hinglish: [
      '{biz} {inCity}: is hafte hamara focus {svc} par hai. Kya-kya shamil hai aur aapke liye kya sahi rahega, humse poochiye.',
      '{svc} dhoondh rahe hain {inCity}? {biz} aapki madad kar sakta hai. Pehle apne sawal poochiye.',
    ],
    hi: [
      '{biz} {inCity}: इस हफ़्ते हमारा फोकस {svc} पर है। क्या-क्या शामिल है और आपके लिए क्या सही रहेगा, हमसे पूछिए।',
      '{svc} ढूँढ रहे हैं {inCity}? {biz} आपकी मदद कर सकता है। पहले अपने सवाल पूछिए।',
    ],
  },
  {
    id: 'behind',
    label: 'Behind the scenes',
    photo: 'A real photo of your team or workspace while {svc} is being done. Natural light, no posed stock look.',
    note: 'Real photos of your own place build more trust than stock images, and Google wants photos that show your business.',
    en: [
      'A quick look behind the scenes at {biz}: this is how we prepare {svc} every day.',
      'Ever wondered how {svc} happens at {biz}? Here is a peek at a normal day {inCity}.',
    ],
    hinglish: [
      '{biz} ke andar ek jhalak: hum roz {svc} kaise taiyaar karte hain.',
      'Kabhi socha hai {biz} mein {svc} kaise hota hai? Ye rahi {inCity} ke ek normal din ki jhalak.',
    ],
    hi: [
      '{biz} के अंदर एक झलक: हम रोज़ {svc} कैसे तैयार करते हैं।',
      'कभी सोचा है {biz} में {svc} कैसे होता है? ये रही {inCity} के एक आम दिन की झलक।',
    ],
  },
  {
    id: 'tip',
    label: 'Helpful tip',
    photo: 'A simple photo that shows the tip in action, for example the product or tool you mention, in your own space.',
    note: 'A useful tip makes people save and share the post. Keep it to one tip.',
    en: [
      'Tip from {biz}: before you choose {svc}, write down what you need it for and your usual budget. It makes the choice much easier. Ask us if you want a second opinion.',
      'One simple tip on {svc}: ask questions before you decide. At {biz} we are happy to explain everything {inCity}.',
    ],
    hinglish: [
      '{biz} ki taraf se tip: {svc} chunne se pehle likh lijiye ki aapko kis kaam ke liye chahiye aur budget kitna hai. Faisla aasan ho jata hai. Dusri raay chahiye to humse poochiye.',
      '{svc} par ek simple tip: faisla karne se pehle sawal poochiye. {biz} mein hum sab kuch samjhane ko taiyaar hain.',
    ],
    hi: [
      '{biz} की तरफ़ से टिप: {svc} चुनने से पहले लिख लीजिए कि आपको किस काम के लिए चाहिए और बजट कितना है। फ़ैसला आसान हो जाता है। दूसरी राय चाहिए तो हमसे पूछिए।',
      '{svc} पर एक सरल टिप: फ़ैसला करने से पहले सवाल पूछिए। {biz} में हम सब कुछ समझाने को तैयार हैं।',
    ],
  },
  {
    id: 'faq',
    label: 'Customer question answered',
    photo: 'A photo of {svc}, or of you or a team member explaining something to a customer (with their permission).',
    note: 'Use the questions customers really ask you on calls and WhatsApp. They are also the questions people type into Google.',
    en: [
      'A question we hear a lot {inCity}: "What should I know before starting with {svc}?" The short answer: tell us what you need and we will explain the options in plain words.',
      'Customers often ask us about {svc}. Our answer is simple: we explain it clearly first, then you decide. No pressure at {biz}.',
    ],
    hinglish: [
      '{inCity} mein hum ye sawal bahut sunte hain: "{svc} shuru karne se pehle kya jaanna chahiye?" Seedha jawab: aapko kya chahiye bataiye, hum options saaf shabdon mein samjha denge.',
      'Customers aksar {svc} ke baare mein poochte hain. Hamara jawab simple hai: pehle hum saaf samjhate hain, phir aap faisla karte hain. {biz} mein koi pressure nahi.',
    ],
    hi: [
      '{inCity} में हम ये सवाल अक्सर सुनते हैं: "{svc} शुरू करने से पहले क्या जानना चाहिए?" सीधा जवाब: आपको क्या चाहिए बताइए, हम विकल्प आसान शब्दों में समझा देंगे।',
      'ग्राहक अक्सर {svc} के बारे में पूछते हैं। हमारा जवाब सरल है: पहले हम साफ़ समझाते हैं, फिर आप फ़ैसला करते हैं। {biz} में कोई दबाव नहीं।',
    ],
  },
  {
    id: 'how',
    label: 'How it works',
    photo: 'Three quick photos or one photo of the main step of {svc}, so a new customer knows what to expect.',
    note: 'Say what happens first, next and last. People act when they know what to expect.',
    en: [
      'How {svc} works at {biz}: 1) you tell us what you need, 2) we explain the options, 3) you choose and we take care of the rest.',
      'New to {svc}? At {biz} it is simple: tell us what you need, get clear options, and decide at your own pace.',
    ],
    hinglish: [
      '{biz} mein {svc} aise hota hai: 1) aap bataiye kya chahiye, 2) hum options samjhate hain, 3) aap chunte hain aur baaki hum sambhal lete hain.',
      '{svc} aapke liye naya hai? {biz} mein sab simple hai: bataiye kya chahiye, saaf options paiye, aur apni raftaar se faisla kijiye.',
    ],
    hi: [
      '{biz} में {svc} ऐसे होता है: 1) आप बताइए क्या चाहिए, 2) हम विकल्प समझाते हैं, 3) आप चुनते हैं और बाकी हम संभाल लेते हैं।',
      '{svc} आपके लिए नया है? {biz} में सब सरल है: बताइए क्या चाहिए, साफ़ विकल्प पाइए, और अपनी रफ़्तार से फ़ैसला कीजिए।',
    ],
  },
  {
    id: 'team',
    label: 'Meet the team',
    photo: 'A photo of a team member at work, smiling, with their permission. Real faces, not stock.',
    note: 'Ask the person before posting their photo. Use first names only if they agree.',
    en: [
      'Meet the people behind {biz}. We look after {svc} {inCity} and we are always happy to help you personally.',
      'Behind every order at {biz} is a real team. Say hello when you visit, and ask us anything about {svc}.',
    ],
    hinglish: [
      '{biz} ke peeche ke logon se miliye. Hum {inCity} mein {svc} sambhalte hain aur aapki personally madad karke khushi hoti hai.',
      '{biz} ke har kaam ke peeche ek asli team hai. Aayein to hello kahiye aur {svc} ke baare mein kuch bhi poochiye.',
    ],
    hi: [
      '{biz} के पीछे के लोगों से मिलिए। हम {inCity} में {svc} संभालते हैं और आपकी व्यक्तिगत मदद करके हमें ख़ुशी होती है।',
      '{biz} के हर काम के पीछे एक असली टीम है। आएँ तो नमस्ते कहिए और {svc} के बारे में कुछ भी पूछिए।',
    ],
  },
  {
    id: 'local',
    label: 'Local area',
    photo: 'A photo of your shopfront, entrance or a landmark close to you, so people can recognise the place.',
    note: 'Mention your area once, in a natural way. Repeating the city name many times can look spammy.',
    en: [
      '{biz} is here for customers {inCity} and nearby areas. Come and see us, or message us if you want to know whether {svc} is right for you.',
      'Serving {inCity} with {svc}. If you are nearby, we would be glad to meet you at {biz}.',
    ],
    hinglish: [
      '{biz} {inCity} aur aas-paas ke customers ke liye hai. Aayein, ya message karein agar jaanna ho ki {svc} aapke liye sahi hai ya nahi.',
      '{inCity} mein {svc} ki seva. Paas mein hain to {biz} mein aapse milkar khushi hogi.',
    ],
    hi: [
      '{biz} {inCity} और आसपास के ग्राहकों के लिए है। आइए, या मैसेज कीजिए अगर जानना हो कि {svc} आपके लिए सही है या नहीं।',
      '{inCity} में {svc} की सेवा। पास में हैं तो {biz} में आपसे मिलकर ख़ुशी होगी।',
    ],
  },
  {
    id: 'reminder',
    label: 'Gentle reminder',
    photo: 'A photo of {svc} ready to use, or of your counter or reception looking tidy and welcoming.',
    note: 'A calm reminder works better than pressure. Say what to do next, once.',
    en: [
      'A small reminder from {biz}: if {svc} is on your list, it is a good time to ask us about it. We will reply as soon as we can.',
      'Still thinking about {svc}? Send us your questions and the team at {biz} will help.',
    ],
    hinglish: [
      '{biz} ki taraf se ek chhoti yaad: agar {svc} aapki list mein hai to ab humse poochne ka accha time hai. Hum jaldi se jaldi jawab denge.',
      '{svc} ke baare mein abhi soch rahe hain? Apne sawal bhejiye, {biz} ki team madad karegi.',
    ],
    hi: [
      '{biz} की तरफ़ से एक छोटी याद: अगर {svc} आपकी लिस्ट में है तो अब हमसे पूछने का अच्छा समय है। हम जल्द से जल्द जवाब देंगे।',
      '{svc} के बारे में अभी सोच रहे हैं? अपने सवाल भेजिए, {biz} की टीम मदद करेगी।',
    ],
  },
  {
    id: 'choose',
    label: 'How to choose',
    photo: 'A neat photo comparing two real options of {svc}, or the things a customer should bring or check.',
    note: 'Help people decide instead of selling. They remember who helped them choose.',
    en: [
      'How to choose {svc}: think about what you will use it for, how often, and what you are comfortable spending. Not sure? Ask {biz}; we will tell you honestly what fits.',
      'Choosing {svc} does not have to be confusing. Share what you need with {biz} and we will keep it simple.',
    ],
    hinglish: [
      '{svc} kaise chunein: socho kis kaam ke liye, kitni baar, aur kitna kharch sahi lagta hai. Pata nahi? {biz} se poochiye, hum imandari se batayenge kya fit baithta hai.',
      '{svc} chunna confusing nahi hona chahiye. {biz} ko bataiye aapko kya chahiye, hum sab simple rakhenge.',
    ],
    hi: [
      '{svc} कैसे चुनें: सोचिए किस काम के लिए, कितनी बार, और कितना ख़र्च ठीक लगता है। पता नहीं? {biz} से पूछिए, हम ईमानदारी से बताएँगे क्या फिट बैठता है।',
      '{svc} चुनना उलझन भरा नहीं होना चाहिए। {biz} को बताइए आपको क्या चाहिए, हम सब सरल रखेंगे।',
    ],
  },
  {
    id: 'myth',
    label: 'Myth or common mistake',
    photo: 'A photo of {svc} with a short on-image line, or a simple before-you-start checklist you wrote by hand.',
    note: 'Do not exaggerate or promise results. Keep claims plain and true.',
    en: [
      'A common mistake with {svc}: deciding in a hurry. Take a little time, compare, and ask questions. {biz} is happy to help you do that.',
      'One thing we often tell customers {inCity} about {svc}: there is no single answer for everyone. Tell us your situation and we will guide you.',
    ],
    hinglish: [
      '{svc} mein ek aam galti: jaldbazi mein faisla lena. Thoda time lijiye, compare kijiye aur sawal poochiye. {biz} isme madad karega.',
      '{svc} ke baare mein hum {inCity} ke customers ko aksar kehte hain: sabke liye ek hi jawab nahi hota. Apni sthiti bataiye, hum guide karenge.',
    ],
    hi: [
      '{svc} में एक आम ग़लती: जल्दबाज़ी में फ़ैसला लेना। थोड़ा समय लीजिए, तुलना कीजिए और सवाल पूछिए। {biz} इसमें मदद करेगा।',
      '{svc} के बारे में हम {inCity} के ग्राहकों को अक्सर कहते हैं: सबके लिए एक ही जवाब नहीं होता। अपनी स्थिति बताइए, हम मार्गदर्शन करेंगे।',
    ],
  },
  {
    id: 'new',
    label: 'What is new / seasonal',
    photo: 'A photo of whatever is new or in season at {biz} this month. Take it fresh; do not reuse an old one.',
    note: 'Only post "new" when it really is new. Date-stamped posts help people see you are active.',
    en: [
      'Something fresh at {biz} this month: {svc}. Come and have a look, or message us with your questions.',
      'Now at {biz}: {svc}. We would love to show you around {inCity}.',
    ],
    hinglish: [
      'Is mahine {biz} mein kuch naya: {svc}. Aakar dekhiye, ya sawal ke saath message kijiye.',
      'Ab {biz} mein: {svc}. {inCity} mein aapko dikhane mein humein khushi hogi.',
    ],
    hi: [
      'इस महीने {biz} में कुछ नया: {svc}। आकर देखिए, या सवाल के साथ मैसेज कीजिए।',
      'अब {biz} में: {svc}। {inCity} में आपको दिखाने में हमें ख़ुशी होगी।',
    ],
  },
  {
    id: 'thanks',
    label: 'Thank you to the community',
    photo: 'A photo of your place on a normal busy day, or a handwritten thank-you note on your counter.',
    note: 'Do not offer anything in return for reviews: Google prohibits it. A thank-you is fine, a reward is not.',
    en: [
      'Thank you to everyone {inCity} who has visited {biz} and trusted us with {svc}. We appreciate you.',
      'A big thank you from the {biz} team. It means a lot that you choose us for {svc}.',
    ],
    hinglish: [
      '{inCity} ke un sabhi logon ka shukriya jo {biz} aaye aur {svc} ke liye humpar bharosa kiya. Hum aapki kadar karte hain.',
      '{biz} team ki taraf se dil se shukriya. {svc} ke liye aap humein chunte hain, ye hamare liye bahut matlab rakhta hai.',
    ],
    hi: [
      '{inCity} के उन सभी लोगों का शुक्रिया जो {biz} आए और {svc} के लिए हम पर भरोसा किया। हम आपकी क़द्र करते हैं।',
      '{biz} टीम की तरफ़ से दिल से शुक्रिया। {svc} के लिए आप हमें चुनते हैं, ये हमारे लिए बहुत मायने रखता है।',
    ],
  },
];

/** Offer post text. Dates are shown as "14 Dec". Terms are the visitor's own (cleaned). */
export const OFFER_TEXT: Record<'launch' | 'reminder', Record<Lang, string[]>> = {
  launch: {
    en: ['New at {biz}: {title}. Valid from {start} to {end}.{terms}', '{title} at {biz} {inCity}, from {start} until {end}.{terms}'],
    hinglish: ['{biz} mein naya: {title}. {start} se {end} tak valid.{terms}', '{inCity} mein {biz} par {title}, {start} se {end} tak.{terms}'],
    hi: ['{biz} में नया: {title}। {start} से {end} तक मान्य।{terms}', '{inCity} में {biz} पर {title}, {start} से {end} तक।{terms}'],
  },
  reminder: {
    en: ['Last few days: {title} at {biz} ends on {end}.{terms}', 'A reminder from {biz}: {title} is available until {end}.{terms}'],
    hinglish: ['Aakhri kuch din: {biz} par {title} {end} ko khatam ho raha hai.{terms}', '{biz} ki taraf se yaad: {title} {end} tak hi hai.{terms}'],
    hi: ['आख़िरी कुछ दिन: {biz} पर {title} {end} को ख़त्म हो रहा है।{terms}', '{biz} की तरफ़ से याद: {title} {end} तक ही है।{terms}'],
  },
};

export const EVENT_TEXT: Record<'announce' | 'reminder', Record<Lang, string[]>> = {
  announce: {
    en: ['Join us at {biz}: {title} on {start}. We would love to see you there.', '{title}: {start} at {biz} {inCity}. Everyone is welcome.'],
    hinglish: ['{biz} mein hamare saath judiye: {title}, {start} ko. Aapko dekhkar khushi hogi.', '{title}: {start} ko {biz} {inCity}. Sabka swagat hai.'],
    hi: ['{biz} में हमारे साथ जुड़िए: {title}, {start} को। आपको देखकर ख़ुशी होगी।', '{title}: {start} को {biz} {inCity}। सबका स्वागत है।'],
  },
  reminder: {
    en: ['Tomorrow or very soon: {title} at {biz} on {start}. See you there.', 'Just a reminder: {title} happens on {start} at {biz}.'],
    hinglish: ['Bas kuch hi din mein: {biz} mein {title}, {start} ko. Milte hain.', 'Ek yaad: {title} {start} ko {biz} mein hai.'],
    hi: ['बस कुछ ही दिन में: {biz} में {title}, {start} को। मिलते हैं।', 'एक याद: {title} {start} को {biz} में है।'],
  },
};

export const OFFER_PHOTO = 'A real photo of what the offer is for ({title}), in your own place. Show the product or service, not a text poster.';
export const OFFER_NOTE = 'Google needs a title, start and end dates (and times) for an Offer post; the "View offer" button is added automatically. Coupon code, link and terms are optional.';
export const EVENT_PHOTO = 'A real photo of the venue, the host or last time\'s event ({title}). Faces only with permission.';
export const EVENT_NOTE = 'Google needs a title and start and end dates and times for an Event post. If you give no times, it shows as lasting 24 hours on those dates.';

/** Defaults when the visitor lists no services: a neutral wording per business type. */
export const DEFAULT_SERVICES: Record<string, Record<Lang, string[]>> = {
  ecommerce: { en: ['our latest products', 'our best sellers'], hinglish: ['hamare naye products', 'hamare best sellers'], hi: ['हमारे नए प्रोडक्ट', 'हमारे बेस्ट सेलर'] },
  clinic: { en: ['our consultations', 'our clinic services'], hinglish: ['hamari consultations', 'hamari clinic services'], hi: ['हमारी कंसल्टेशन', 'हमारी क्लिनिक सेवाएँ'] },
  'real-estate': { en: ['our current projects', 'our property listings'], hinglish: ['hamare current projects', 'hamari property listings'], hi: ['हमारे मौजूदा प्रोजेक्ट', 'हमारी प्रॉपर्टी लिस्टिंग'] },
  restaurant: { en: ['our menu', 'our chef\'s favourites'], hinglish: ['hamara menu', 'hamare chef ke favourites'], hi: ['हमारा मेन्यू', 'हमारे शेफ़ के पसंदीदा'] },
  coaching: { en: ['our classes', 'our courses'], hinglish: ['hamari classes', 'hamare courses'], hi: ['हमारी क्लासेस', 'हमारे कोर्स'] },
  other: { en: ['our services', 'what we do'], hinglish: ['hamari services', 'hamara kaam'], hi: ['हमारी सेवाएँ', 'हमारा काम'] },
};

/** Words that Google's policies or plain law make risky in a business post. */
export const RISKY_WORDS = /\b(guarantee[ds]?|100\s?%|cure[sd]?|miracle|risk[- ]free|no side effects?|best in (the )?(city|india|world)|number one|#1|free .{0,20}(review|rating)|(review|rating).{0,20}free)\b/i;
export const PHONE_IN_TEXT = /(\+?\d[\d\s().-]{7,}\d)/;
export const EMAIL_IN_TEXT = /[\w.+-]+@[\w-]+\.[\w.]+/;
export const LINK_IN_TEXT = /(https?:\/\/|www\.|\b[\w-]+\.(com|in|co|net|org|io|shop|store)\b)/i;
