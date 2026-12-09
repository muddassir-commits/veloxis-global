// Review Reply Writer (/tools/review-reply-writer): word lists and phrase banks. Pure data, safe in the browser.
// Replies are built by rules from these banks (no paid AI API). Every bank has several options so replies to
// different reviews do not read the same. Rules behind the wording (Google Business Profile Help, checked 9 Dec 2026):
// be short, specific, polite and conversational; apologise where fair; no deals or promotions in replies; never
// share a reviewer's private information. Apologies here express regret, never fault ("sorry to hear", not "we failed").

export type Lang = 'en' | 'hi' | 'hinglish';
export type Tone = 'warm' | 'professional' | 'short';
export type Sentiment = 'positive' | 'mixed' | 'negative';

export const LANGS: { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi (हिंदी)' },
  { value: 'hinglish', label: 'Hinglish' },
];
export const TONES: { value: Tone; label: string; hint: string }[] = [
  { value: 'warm', label: 'Warm', hint: 'Friendly and personal' },
  { value: 'professional', label: 'Professional', hint: 'Polite and formal' },
  { value: 'short', label: 'Short', hint: 'One or two lines' },
];

/** Our own length guide (not a Google limit; Google only asks for short replies). */
export const LENGTH_GUIDE: Record<Tone, number> = { warm: 450, professional: 450, short: 200 };

// ---------------- Topics ----------------

export interface Topic {
  id: string;
  label: string;
  re: RegExp;
  /** Business types where this topic is checked; empty = all. */
  types?: string[];
  /** Clinical topic: never mentioned in a reply (it would confirm someone is a patient). */
  clinical?: boolean;
  pos: Record<Lang, string>;
  neg: Record<Lang, string>;
}

export const TOPICS: Topic[] = [
  {
    id: 'staff', label: 'Staff and behaviour',
    re: /\b(staff|team|reception(ist)?|front desk|behaviou?r|polite|rude|friendly|helpful|manager|employee|stylist|trainer|waiter|technician|sales ?(man|person|executive)|attitude|courteous)\b|स्टाफ|व्यवहार|बर्ताव/i,
    pos: { en: 'the way our team looked after you', hi: 'हमारी टीम का व्यवहार', hinglish: 'hamari team ka behaviour' },
    neg: { en: 'the behaviour of our staff', hi: 'हमारे स्टाफ के व्यवहार', hinglish: 'staff ke behaviour' },
  },
  {
    id: 'wait', label: 'Wait time and speed',
    re: /\b(wait(ed|ing)?|late|delay(ed)?|slow|queue|on time|punctual|quick(ly)?|fast|prompt(ly)?|hours?|der|intezaar|jaldi)\b|इंतज़ार|इंतजार|देर|जल्दी/i,
    pos: { en: 'how quickly we could help you', hi: 'हमारी तेज़ सेवा', hinglish: 'fast service' },
    neg: { en: 'the waiting time', hi: 'इंतज़ार के समय', hinglish: 'waiting time' },
  },
  {
    id: 'price', label: 'Price and value',
    re: /\b(price[sd]?|pricing|cost(ly)?|expensive|cheap|overpriced|value for money|affordable|charges?|charged|bill(ing)?|fees?|mehe?nga|sasta|paise)\b|महंगा|सस्ता|कीमत|पैसे/i,
    pos: { en: 'the value you got', hi: 'सही कीमत', hinglish: 'value for money' },
    neg: { en: 'our pricing and charges', hi: 'कीमत और चार्जेस', hinglish: 'pricing aur charges' },
  },
  {
    id: 'clean', label: 'Cleanliness',
    re: /\b(clean(liness)?|hygien(e|ic)|dirty|neat|tidy|smell(y|s)?|unhygienic|saaf|safai|ganda|gandagi)\b|साफ|सफाई|गंदा|गंदगी/i,
    pos: { en: 'how clean and tidy we keep the place', hi: 'साफ़-सफ़ाई', hinglish: 'saaf-safai' },
    neg: { en: 'cleanliness', hi: 'साफ़-सफ़ाई', hinglish: 'saaf-safai' },
  },
  {
    id: 'quality', label: 'Quality',
    re: /\b(quality|finish(ing)?|durable|broke(n)?|defect(ive)?|damaged|original|genuine|workmanship|stitching|material)\b|क्वालिटी|गुणवत्ता/i,
    pos: { en: 'the quality you received', hi: 'क्वालिटी', hinglish: 'quality' },
    neg: { en: 'the quality issue you faced', hi: 'क्वालिटी की समस्या', hinglish: 'quality issue' },
  },
  {
    id: 'delivery', label: 'Delivery and packaging',
    re: /\b(deliver(y|ed)?|courier|shipping|shipped|parcel|packag(e|ing)|arrived|dispatch(ed)?|tracking)\b|डिलीवरी|पैकिंग/i,
    pos: { en: 'the delivery and packaging', hi: 'डिलीवरी और पैकिंग', hinglish: 'delivery aur packing' },
    neg: { en: 'the delivery problem', hi: 'डिलीवरी की समस्या', hinglish: 'delivery problem' },
  },
  {
    id: 'booking', label: 'Booking and reaching us',
    re: /\b(appointment|booking|booked|slot|reschedul\w*|cancel\w*|call ?back|no response|not respond\w*|didn'?t (pick|answer|reply)|unreachable|reply|replied)\b|अपॉइंटमेंट|बुकिंग/i,
    pos: { en: 'how easy it was to book and reach us', hi: 'आसान बुकिंग', hinglish: 'easy booking' },
    neg: { en: 'the trouble you had booking or reaching us', hi: 'बुकिंग या हमसे संपर्क में आई दिक्कत', hinglish: 'booking ya humse contact karne mein dikkat' },
  },
  {
    id: 'refund', label: 'Returns and refunds',
    re: /\b(refund(ed)?|return(ed)?|exchange|replace(ment)?|money back|wapas)\b|रिफंड|वापस/i,
    pos: { en: 'how we handled your return', hi: 'रिटर्न की प्रक्रिया', hinglish: 'return process' },
    neg: { en: 'your return or refund request', hi: 'रिटर्न या रिफंड के अनुरोध', hinglish: 'return ya refund request' },
  },
  {
    id: 'communication', label: 'Communication',
    re: /\b(explain(ed)?|inform(ed)?|updates?|follow[ -]?up|transparent|communication|clear(ly)?|guided|bataya|samjhaya)\b|समझाया|बताया/i,
    pos: { en: 'how clearly we kept you informed', hi: 'साफ़ जानकारी', hinglish: 'clear communication' },
    neg: { en: 'how we kept you informed', hi: 'जानकारी देने के तरीके', hinglish: 'communication' },
  },
  {
    id: 'food', label: 'Food and taste', types: ['restaurant'],
    re: /\b(food|taste|tasty|delicious|dish(es)?|meal|biryani|portion|menu|starter|dessert|coffee|khana|swad)\b|खाना|स्वाद/i,
    pos: { en: 'our food', hi: 'हमारा खाना', hinglish: 'hamara khana' },
    neg: { en: 'the food', hi: 'खाने', hinglish: 'khane' },
  },
  {
    id: 'ambience', label: 'Place and ambience', types: ['restaurant', 'local-service', 'clinic', 'coaching'],
    re: /\b(ambien(c|s)e|atmosphere|music|seating|decor|vibe|parking|location|space|interior|comfortable)\b|माहौल|पार्किंग/i,
    pos: { en: 'the place and its atmosphere', hi: 'हमारा माहौल', hinglish: 'ambience' },
    neg: { en: 'the comfort of the place', hi: 'जगह की सुविधा', hinglish: 'jagah ki suvidha' },
  },
  {
    id: 'product', label: 'Product', types: ['ecommerce'],
    re: /\b(product|size|fit(ting)?|colou?r|fabric|item|order(ed)?|smell|works?)\b|प्रोडक्ट|साइज़/i,
    pos: { en: 'the product', hi: 'हमारा प्रोडक्ट', hinglish: 'product' },
    neg: { en: 'the product you received', hi: 'मिले हुए प्रोडक्ट', hinglish: 'mila hua product' },
  },
  {
    id: 'teaching', label: 'Teachers and classes', types: ['coaching'],
    re: /\b(teach(er|ers|ing)|faculty|sir|ma'?am|classes?|batch|notes|doubts?|lectures?|mentor)\b|पढ़ाई|टीचर/i,
    pos: { en: 'our teachers and classes', hi: 'हमारी पढ़ाई और टीचर', hinglish: 'teachers aur classes' },
    neg: { en: 'the classes and teaching', hi: 'क्लास और पढ़ाई', hinglish: 'classes aur teaching' },
  },
  {
    id: 'project', label: 'Project, site visit and handover', types: ['real-estate'],
    re: /\b(site visit|possession|project|flat|apartment|construction|builder|documents?|registry|rera|handover|plot)\b|पज़ेशन|प्रोजेक्ट/i,
    pos: { en: 'the project and the site visit', hi: 'प्रोजेक्ट और साइट विज़िट', hinglish: 'project aur site visit' },
    neg: { en: 'the project updates and handover', hi: 'प्रोजेक्ट की जानकारी और हैंडओवर', hinglish: 'project updates aur handover' },
  },
  {
    id: 'doctor', label: 'Doctor and treatment', types: ['clinic'], clinical: true,
    re: /\b(doctor|dr\.?|dentist|treatment|consult(ation)?|surgeon|therapy|procedure)\b|डॉक्टर|इलाज/i,
    pos: { en: '', hi: '', hinglish: '' },
    neg: { en: '', hi: '', hinglish: '' },
  },
];

// ---------------- Risk words ----------------

export const HEALTH_RE = /\b(diagnos\w*|surger(y|ies)|operation|treatment|medicine|medication|prescri\w*|pregnan\w*|ivf|fertility|cancer|diabet\w*|depress\w*|anxiety|therapy|root canal|implant|braces|test reports?|blood test|scan|mri|x-?ray|disease|infection|transplant|tooth|teeth|skin|acne|pimples?|allerg\w*|bp|sugar|thyroid|fracture|physio\w*|stitches|injection|hiv|std)\b|इलाज|दवा|ऑपरेशन|बीमारी/i;
export const LEGAL_RE = /\b(lawyers?|advocate|legal(ly)?|court|consumer (forum|court|commission)|sue|suing|police|fir|legal notice|cyber ?cell|fraud|scam(mer|mers)?|cheat(ed|ing|ers)?|dhokha|thug|chor)\b|धोखा|वकील|कोर्ट|पुलिस|ठग/i;
export const PROFANITY_RE = /\b(f+u+c+k\w*|shit\w*|bastards?|idiots?|stupid|bloody|chutiya|harami|kamine?|saala|bc|mc)\b/i;
export const SPAM_RE = /(https?:\/\/|www\.|\b(earn money|crypto|bitcoin|followers|click here|dm me|whatsapp me|loan offer|work from home|investment plan)\b)/i;
export const PHONE_RE = /(?:\+?\d[\d\s-]{8,}\d)/;
export const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.]+/;

// ---------------- Sentiment ----------------

export const POS_WORDS = /\b(good|great|excellent|amazing|awesome|best|love[d]?|loving|nice|friendly|helpful|recommend(ed)?|happy|satisfied|perfect|wonderful|fantastic|superb|outstanding|professional|polite|smooth|delicious|tasty|thank(s| you)|kind|caring|brilliant|top|fabulous|pleasant|clean|quick|fast|on time|value for money|accha|achha|acha|acchi|achhi|badhiya|badiya|mast|zabardast|shandaar|shandar|behtareen)\b|बढ़िया|अच्छा|अच्छी|अच्छे|शानदार|धन्यवाद|बेहतरीन/gi;
export const NEG_WORDS = /\b(bad|worst|terrible|horrible|poor|rude|dirty|late|delay(ed)?|slow|disappoint\w*|waste|useless|pathetic|awful|overpriced|expensive|cheat(ed)?|fraud|scam|broken|damaged|unprofessional|careless|wrong|issue|problem|complain\w*|never again|not happy|unhappy|worse|avoid|irresponsible|misbehav\w*|bekar|bekaar|ghatiya|bakwas|faltu|kharab|bura|lootna|loot)\b|बेकार|खराब|घटिया|बुरा|धोखा|बकवास/gi;
export const STRONG_NEG = /\b(worst|pathetic|fraud|scam|never again|horrible|terrible|disgusting|ghatiya|bakwas)\b|घटिया|बकवास/i;
export const NEGATION = /\b(not|never|no|nahi|nahin|nhi|na)\s+(\w+\s+)?$/i;

// ---------------- Phrase banks ----------------
// {name} first name, {business}, {topic}, {contact}. Each bank is rotated per review and per variant.

export interface Bank {
  greetName: Record<'warm' | 'professional', string[]>;
  greetNone: Record<'warm' | 'professional', string[]>;
  thanksPos: Record<'warm' | 'professional', string[]>;
  thanksNeg: string[];
  topicPos: string[];
  noTopicPos: string[];
  privatePos: string[];
  mixedOpen: string[];
  apology: string[];
  privateApology: string[];
  topicNeg: string[];
  offline: string[];
  offlineNoContact: string[];
  legal: string[];
  notFound: string[];
  closePos: Record<string, string[]>;
  closeNeg: string[];
  short: { pos: string[]; mixed: string[]; neg: string[]; private: string[] };
  and: string;
}

export const BANKS: Record<Lang, Bank> = {
  en: {
    greetName: { warm: ['Hi {name},', 'Hello {name},', 'Dear {name},', 'Hi {name}!'], professional: ['Dear {name},', 'Hello {name},'] },
    greetNone: { warm: ['Hi there,', 'Hello,', 'Hi,'], professional: ['Hello,', 'Dear reviewer,'] },
    thanksPos: {
      warm: ['Thank you so much for taking the time to write this!', 'This made our day, thank you!', 'Thanks a lot for the kind words!', 'We really appreciate you sharing this!', 'Thank you for such lovely feedback!', 'What a nice review to read, thank you!'],
      professional: ['Thank you for taking the time to share your feedback.', 'We appreciate your review.', 'Thank you for your kind words.', 'Many thanks for sharing your experience.', 'Thank you for your positive feedback.', 'We are grateful for your review.'],
    },
    thanksNeg: ['Thank you for telling us about this.', 'Thank you for taking the time to share this feedback.', 'We appreciate you letting us know.', 'Thank you for your honest feedback.', 'Thanks for raising this with us.', 'We are glad you told us about this.'],
    topicPos: ['We are so glad you liked {topic}.', 'It is great to hear you noticed {topic}.', 'Hearing about {topic} means a lot to the whole team.', 'We will share what you said about {topic} with the team.', '{topic} is something we work hard on, so this is great to hear.', 'Your words about {topic} made the team smile.'],
    noTopicPos: ['We are glad everything went well.', 'It is great to know we got it right for you.', 'Feedback like this keeps our team going.', 'We are happy we could help.', 'It means a lot that you took a moment to write this.', 'Our team will be happy to read this.'],
    privatePos: ['Kind words like these mean a lot to our whole team.', 'We will pass your words on to the team.', 'Feedback like this keeps our team going.', 'It means a lot that you took a moment to write this.'],
    mixedOpen: ['We are glad some things went well, and we hear you on the rest.', 'Thank you for the balanced feedback; it helps us improve.', 'We appreciate you sharing both what worked and what did not.', 'It is useful to hear what we can do better.'],
    apology: ['We are sorry to hear this was not the experience you expected.', 'We are sorry you were disappointed.', 'We are sorry to hear you felt this way.', 'We regret that this left you unhappy.', 'We are sorry this did not meet your expectations.', 'It is disappointing to read this, and we are sorry.'],
    privateApology: ['We are sorry to read about your concern.', 'We are sorry to hear you are unhappy.', 'We regret that you feel this way.'],
    topicNeg: ['We take what you said about {topic} seriously.', 'We want to look into {topic} properly.', 'Your point about {topic} has been shared with the right person on our team.', 'We would like to understand more about {topic}.', 'We are looking at {topic} so it does not happen again.', 'Thank you for pointing out {topic}; we are looking into it.'],
    offline: ['Please message us at {contact} so we can understand what happened and help.', 'Could you please reach us at {contact}? We would like to look into this with you directly.', 'Please get in touch at {contact} and mention this review, so we can follow up personally.', 'We would like to make this right: please contact us at {contact}.'],
    offlineNoContact: ['Please contact us directly so we can look into this with you.', 'Please reach out to us directly so we can understand what happened.', 'We would like to talk to you about this directly; please get in touch.'],
    legal: ['We take concerns like this seriously and would like to understand what happened.', 'We want to look into this carefully and properly.', 'We would like to hear the details so we can review this.'],
    notFound: ['We could not find a record that matches this review, but we take all feedback seriously.', 'We were unable to match this review to our records, and we would like to understand it.'],
    closePos: {
      default: ['We look forward to seeing you again.', 'Hope to see you again soon!', 'Thanks again for choosing {business}.', 'See you next time!'],
      ecommerce: ['We hope you enjoy your order.', 'Thanks again for shopping with {business}.', 'We look forward to your next order.'],
      restaurant: ['We hope to serve you again soon.', 'Come back soon, your table is waiting!', 'Thanks again for dining with {business}.'],
      clinic: ['Wishing you good health.', 'Our team is here if you need anything.'],
      'real-estate': ['Thank you for trusting {business}.', 'We are here if you need anything else.'],
      coaching: ['All the best for what is next!', 'Thank you for learning with {business}.'],
    },
    closeNeg: ['We hope to have the chance to do better.', 'Thank you for helping us improve.', 'We hope to hear from you.'],
    short: {
      pos: ['Thank you{nameComma}! So glad you liked {topic}.', 'Thanks a lot{nameComma}! Great to hear about {topic}.', 'Thank you{nameComma}, this means a lot to the team!', 'Many thanks{nameComma}! See you again soon.'],
      mixed: ['Thank you{nameComma}. We hear you on {topic} and are working on it.', 'Thanks for the honest feedback{nameComma}. We will improve {topic}.'],
      neg: ['Sorry to hear this{nameComma}. Please reach us at {contact} so we can help.', 'We are sorry{nameComma}. Please contact us at {contact} so we can look into this.', 'Thank you for telling us{nameComma}. Please message {contact} so we can follow up.'],
      private: ['Thank you{nameComma}, we appreciate your feedback.', 'Thanks for your feedback{nameComma}. Please reach us at {contact} if you would like to talk.'],
    },
    and: 'and',
  },
  hi: {
    greetName: { warm: ['नमस्ते {name} जी,', 'प्रिय {name} जी,', 'हैलो {name} जी,'], professional: ['प्रिय {name} जी,', 'नमस्ते {name} जी,'] },
    greetNone: { warm: ['नमस्ते,', 'नमस्कार,'], professional: ['नमस्कार,', 'नमस्ते,'] },
    thanksPos: {
      warm: ['इतनी अच्छी समीक्षा के लिए दिल से धन्यवाद!', 'आपके प्यारे शब्दों के लिए बहुत-बहुत धन्यवाद!', 'आपकी बात पढ़कर हमारा दिन बन गया, धन्यवाद!', 'समय निकालकर लिखने के लिए बहुत धन्यवाद!'],
      professional: ['आपकी समीक्षा के लिए धन्यवाद।', 'अपना अनुभव साझा करने के लिए धन्यवाद।', 'आपके सकारात्मक शब्दों के लिए आभार।', 'आपकी प्रतिक्रिया के लिए धन्यवाद।'],
    },
    thanksNeg: ['यह बात हमें बताने के लिए धन्यवाद।', 'अपनी प्रतिक्रिया देने के लिए धन्यवाद।', 'आपने हमें बताया, इसके लिए आभार।', 'आपकी ईमानदार राय के लिए धन्यवाद।'],
    topicPos: ['हमें खुशी है कि आपको {topic} पसंद आई।', '{topic} के बारे में सुनकर पूरी टीम खुश है।', 'आपकी {topic} वाली बात हम टीम तक ज़रूर पहुँचाएँगे।', '{topic} पर हम बहुत मेहनत करते हैं, यह सुनकर अच्छा लगा।'],
    noTopicPos: ['हमें खुशी है कि सब अच्छा रहा।', 'आपकी मदद करके हमें खुशी हुई।', 'ऐसे शब्द हमारी टीम का हौसला बढ़ाते हैं।', 'हमारी टीम यह पढ़कर बहुत खुश होगी।'],
    privatePos: ['आपके शब्द हमारी पूरी टीम के लिए बहुत मायने रखते हैं।', 'हम आपकी बात टीम तक पहुँचाएँगे।', 'ऐसे शब्द हमारी टीम का हौसला बढ़ाते हैं।'],
    mixedOpen: ['हमें खुशी है कि कुछ चीज़ें अच्छी रहीं, और बाकी बातों पर हम ध्यान देंगे।', 'आपकी संतुलित राय से हमें सुधार करने में मदद मिलती है।', 'क्या अच्छा रहा और क्या नहीं, यह बताने के लिए धन्यवाद।'],
    apology: ['हमें खेद है कि आपका अनुभव आपकी उम्मीद के मुताबिक नहीं रहा।', 'हमें अफ़सोस है कि आप निराश हुए।', 'यह पढ़कर हमें दुख हुआ।', 'हमें खेद है कि आप संतुष्ट नहीं हैं।'],
    privateApology: ['आपकी चिंता के बारे में पढ़कर हमें खेद है।', 'हमें अफ़सोस है कि आप नाखुश हैं।'],
    topicNeg: ['{topic} के बारे में आपकी बात को हम गंभीरता से ले रहे हैं।', 'हम {topic} की ठीक से जाँच करना चाहते हैं।', '{topic} वाली बात हमने सही व्यक्ति तक पहुँचा दी है।', 'हम {topic} के बारे में और समझना चाहेंगे।'],
    offline: ['कृपया हमें {contact} पर संपर्क करें, ताकि हम समझ सकें और मदद कर सकें।', 'कृपया {contact} पर हमसे बात करें, हम खुद इसे देखना चाहते हैं।', 'कृपया इस समीक्षा का ज़िक्र करते हुए {contact} पर संपर्क करें।'],
    offlineNoContact: ['कृपया हमसे सीधे संपर्क करें, ताकि हम इसे देख सकें।', 'कृपया सीधे हमसे बात करें, हम समझना चाहते हैं कि क्या हुआ।'],
    legal: ['हम ऐसी चिंताओं को गंभीरता से लेते हैं और समझना चाहते हैं कि क्या हुआ।', 'हम इस मामले को ध्यान से देखना चाहते हैं।'],
    notFound: ['हमें इस समीक्षा से जुड़ा कोई रिकॉर्ड नहीं मिला, फिर भी हम हर राय को गंभीरता से लेते हैं।'],
    closePos: {
      default: ['आपसे फिर मिलने का इंतज़ार रहेगा।', '{business} चुनने के लिए फिर से धन्यवाद।', 'जल्द फिर मिलेंगे!'],
      ecommerce: ['उम्मीद है आपको अपना ऑर्डर पसंद आएगा।', '{business} से खरीदारी के लिए धन्यवाद।'],
      restaurant: ['जल्द ही फिर से आपकी सेवा का मौका दीजिए।', '{business} आने के लिए धन्यवाद।'],
      clinic: ['आपके अच्छे स्वास्थ्य की शुभकामनाएँ।', 'आपके शब्दों के लिए फिर से धन्यवाद।'],
      'real-estate': ['{business} पर भरोसा करने के लिए धन्यवाद।'],
      coaching: ['आगे के लिए ढेर सारी शुभकामनाएँ!'],
    },
    closeNeg: ['हम बेहतर करने का मौका चाहते हैं।', 'सुधार में मदद करने के लिए धन्यवाद।'],
    short: {
      pos: ['धन्यवाद{nameComma}! खुशी है कि आपको {topic} पसंद आई।', 'बहुत धन्यवाद{nameComma}! फिर मिलेंगे।', 'धन्यवाद{nameComma}, यह हमारी टीम के लिए बहुत मायने रखता है!'],
      mixed: ['धन्यवाद{nameComma}। {topic} पर हम ज़रूर काम करेंगे।'],
      neg: ['हमें खेद है{nameComma}। कृपया {contact} पर संपर्क करें, हम मदद करेंगे।', 'बताने के लिए धन्यवाद{nameComma}। कृपया {contact} पर हमसे बात करें।'],
      private: ['धन्यवाद{nameComma}, आपकी राय हमारे लिए मायने रखती है।'],
    },
    and: 'और',
  },
  hinglish: {
    greetName: { warm: ['Hi {name} ji,', 'Hello {name} ji,', 'Namaste {name} ji,'], professional: ['Dear {name} ji,', 'Namaste {name} ji,'] },
    greetNone: { warm: ['Hi,', 'Namaste,'], professional: ['Namaste,', 'Hello,'] },
    thanksPos: {
      warm: ['Itne pyaare review ke liye dil se thank you!', 'Aapke kind words ke liye bahut bahut shukriya!', 'Aapka review padh ke hamara din ban gaya, thank you!', 'Time nikaal ke likhne ke liye bahut thanks!'],
      professional: ['Aapke review ke liye dhanyavaad.', 'Apna experience share karne ke liye thank you.', 'Aapke positive feedback ke liye shukriya.', 'Aapke feedback ke liye dhanyavaad.'],
    },
    thanksNeg: ['Yeh baat humein batane ke liye thank you.', 'Apna feedback dene ke liye shukriya.', 'Aapne humein bataya, iske liye thanks.', 'Aapke honest feedback ke liye thank you.'],
    topicPos: ['Khushi hui ki aapko {topic} pasand aaya.', '{topic} ke baare mein sun ke poori team khush hai.', 'Aapki {topic} wali baat hum team tak zaroor pahunchayenge.', '{topic} par hum bahut mehnat karte hain, sun ke accha laga.'],
    noTopicPos: ['Khushi hui ki sab accha raha.', 'Aapki help karke humein khushi hui.', 'Aise words hamari team ka josh badhate hain.', 'Hamari team yeh padh ke bahut khush hogi.'],
    privatePos: ['Aapke words hamari poori team ke liye bahut maayne rakhte hain.', 'Hum aapki baat team tak pahunchayenge.', 'Aise words hamari team ka josh badhate hain.'],
    mixedOpen: ['Khushi hai ki kuch cheezein acchi rahi, baaki par hum dhyan denge.', 'Aapke balanced feedback se humein improve karne mein help milti hai.', 'Kya accha raha aur kya nahi, yeh batane ke liye thanks.'],
    apology: ['Sorry ki aapka experience aapki umeed jaisa nahi raha.', 'Humein afsos hai ki aap disappoint hue.', 'Yeh padh ke humein bura laga, sorry.', 'Sorry ki aap satisfied nahi hain.'],
    privateApology: ['Aapki concern ke baare mein padh ke humein afsos hai.', 'Sorry ki aap khush nahi hain.'],
    topicNeg: ['{topic} ke baare mein aapki baat hum seriously le rahe hain.', 'Hum {topic} ko theek se check karna chahte hain.', '{topic} wali baat humne sahi person tak pahuncha di hai.', 'Hum {topic} ke baare mein aur samajhna chahenge.'],
    offline: ['Please humein {contact} par message karein, taaki hum samajh ke help kar sakein.', 'Please {contact} par humse baat karein, hum khud isse dekhna chahte hain.', 'Please is review ka mention karke {contact} par contact karein.'],
    offlineNoContact: ['Please humse seedha contact karein, taaki hum isse dekh sakein.', 'Please directly humse baat karein, hum samajhna chahte hain kya hua.'],
    legal: ['Hum aisi concerns ko seriously lete hain aur samajhna chahte hain ki kya hua.', 'Hum is matter ko dhyan se dekhna chahte hain.'],
    notFound: ['Humein is review se juda koi record nahi mila, phir bhi hum har feedback ko seriously lete hain.'],
    closePos: {
      default: ['Aapse phir milne ka intezaar rahega.', '{business} choose karne ke liye phir se thanks.', 'Jaldi milte hain!'],
      ecommerce: ['Umeed hai aapko apna order pasand aayega.', '{business} se shopping ke liye thank you.'],
      restaurant: ['Jaldi phir aaiye!', '{business} aane ke liye thank you.'],
      clinic: ['Aapki acchi sehat ke liye shubhkaamnayein.', 'Aapke words ke liye phir se thank you.'],
      'real-estate': ['{business} par bharosa karne ke liye thank you.'],
      coaching: ['Aage ke liye all the best!'],
    },
    closeNeg: ['Hum behtar karne ka mauka chahte hain.', 'Improve karne mein help ke liye thank you.'],
    short: {
      pos: ['Thank you{nameComma}! Khushi hui ki {topic} pasand aaya.', 'Bahut shukriya{nameComma}! Phir milte hain.', 'Thanks{nameComma}, team ke liye yeh bahut maayne rakhta hai!'],
      mixed: ['Thank you{nameComma}. {topic} par hum zaroor kaam karenge.'],
      neg: ['Sorry{nameComma}. Please {contact} par contact karein, hum help karenge.', 'Batane ke liye thanks{nameComma}. Please {contact} par humse baat karein.'],
      private: ['Thank you{nameComma}, aapka feedback hamare liye important hai.'],
    },
    and: 'aur',
  },
};

/** Words for "WhatsApp" / "email" / "or" in the contact line. */
export const CONTACT_WORDS: Record<Lang, { whatsapp: string; call: string; email: string; or: string; team: string }> = {
  en: { whatsapp: 'WhatsApp', call: '', email: 'email', or: 'or', team: 'Team' },
  hi: { whatsapp: 'व्हाट्सऐप', call: '', email: 'ईमेल', or: 'या', team: 'टीम' },
  hinglish: { whatsapp: 'WhatsApp', call: '', email: 'email', or: 'ya', team: 'Team' },
};
