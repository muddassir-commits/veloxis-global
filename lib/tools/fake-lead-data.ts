// Fake Lead Checker word lists. Pure data, no imports, safe in the browser.
// Kept short and well known on purpose: a lead is only flagged when the reason is easy to explain.

/** Throwaway inbox services (anyone can read the inbox, it expires, nobody checks it again). */
export const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com', 'mailinator.net', 'guerrillamail.com', 'guerrillamail.net', 'guerrillamail.org', 'guerrillamailblock.com',
  'sharklasers.com', 'grr.la', 'spam4.me', '10minutemail.com', '10minutemail.net', '10minutemail.co.uk', '20minutemail.com',
  'temp-mail.org', 'temp-mail.io', 'tempmail.com', 'tempmail.net', 'tempmailo.com', 'tempmail.dev', 'tmpmail.org', 'tmpmail.net',
  'tempail.com', 'tempr.email', 'temp-mail.us', 'yopmail.com', 'yopmail.net', 'yopmail.fr', 'cool.fr.nf', 'jetable.org',
  'trashmail.com', 'trashmail.net', 'trashmail.de', 'trash-mail.com', 'getnada.com', 'nada.email', 'dispostable.com',
  'maildrop.cc', 'mailnesia.com', 'mintemail.com', 'mohmal.com', 'emailondeck.com', 'throwawaymail.com', 'fakeinbox.com',
  'fakemail.net', 'discard.email', 'discardmail.com', 'mytemp.email', 'burnermail.io', 'spamgourmet.com', 'inboxkitten.com',
  'moakt.com', 'mail.tm', 'mailcatch.com', 'mailpoof.com', 'getairmail.com', 'emailfake.com', 'fakemailgenerator.com',
  'tempinbox.com', 'spambox.us', 'spamex.com', 'mvrht.net', 'byom.de', 'mailforspam.com', 'anonbox.net', 'emltmp.com',
  'linshiyouxiang.net', 'mail7.io', 'mailsac.com', 'instaddr.com', 'harakirimail.com', 'tempmailaddress.com', 'mailtemp.net',
]);

/** Domains reserved for examples (example.com/.org/.net, RFC 2606) plus domains people type as a placeholder. */
export const EXAMPLE_DOMAINS = new Set(['example.com', 'example.org', 'example.net', 'test.com', 'test.in', 'domain.com', 'abc.com', 'xyz.com', 'asdf.com']);

/** Common misspellings of big mail providers -> the likely right domain. */
export const TYPO_DOMAINS: Record<string, string> = {
  'gmial.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com',
  'gmaill.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.om': 'gmail.com',
  'gmail.cpm': 'gmail.com', 'gmail.comm': 'gmail.com', 'gmail.in': 'gmail.com', 'gmali.com': 'gmail.com', 'gimal.com': 'gmail.com',
  'gmil.com': 'gmail.com', 'gmaul.com': 'gmail.com', 'gmsil.com': 'gmail.com', 'gmeil.com': 'gmail.com', 'gemail.com': 'gmail.com',
  'g.mail.com': 'gmail.com', 'gmail.co.in': 'gmail.com', 'gmail.vom': 'gmail.com', 'gmail.xom': 'gmail.com',
  'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'yhoo.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'yaoo.com': 'yahoo.com',
  'yahoo.cm': 'yahoo.com', 'yahho.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'yaho.co.in': 'yahoo.co.in', 'yahoo.in.com': 'yahoo.in',
  'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'hotmil.com': 'hotmail.com',
  'outlok.com': 'outlook.com', 'outllook.com': 'outlook.com', 'outlook.con': 'outlook.com', 'outloo.com': 'outlook.com',
  'rediffmai.com': 'rediffmail.com', 'redifmail.com': 'rediffmail.com', 'rediffmail.con': 'rediffmail.com', 'rediff.com': 'rediffmail.com',
  'iclod.com': 'icloud.com', 'icloud.co': 'icloud.com', 'icoud.com': 'icloud.com', 'icloud.con': 'icloud.com',
};

/** Names people type when they do not want to give a name, or when testing a form. Compared lower-case. */
export const PLACEHOLDER_NAMES = new Set([
  'test', 'testing', 'test test', 'test lead', 'test user', 'tester', 'testt', 'asd', 'asdf', 'asdfg', 'asdfgh', 'qwe', 'qwer', 'qwerty',
  'abc', 'abcd', 'abcde', 'abc abc', 'abc xyz', 'xyz', 'xyz xyz', 'aaa', 'bbb', 'xxx', 'xx', 'na', 'n/a', 'n.a', 'none', 'null', 'nil',
  'undefined', 'dummy', 'fake', 'sample', 'demo', 'no name', 'noname', 'name', 'my name', 'your name', 'full name', 'first last',
  'firstname lastname', 'user', 'admin', 'hello', 'hi', 'hii', 'hey', 'unknown', 'anonymous', 'nobody', 'someone', 'lead', 'customer',
  'john doe', 'jane doe', 'mr', 'mrs', 'ms', 'sir', 'madam', 'ok', 'okay', 'yes', 'no', 'nothing', 'not interested', 'spam', 'bot',
]);

/** Local parts of an email that mean "not a real address" when paired with a junk name or domain. */
export const PLACEHOLDER_EMAIL_USERS = new Set(['test', 'testing', 'asdf', 'abc', 'xyz', 'qwerty', 'dummy', 'fake', 'sample', 'demo', 'noemail', 'no-email', 'none', 'na', 'null', 'aaa', 'a', 'x', 'example', 'email', 'mail', 'user']);

/** Keyboard rows, used to spot "asdfgh" style mashing. */
export const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890'];

/** City name variants that mean the same place. */
export const CITY_ALIASES: string[][] = [
  ['bengaluru', 'bangalore'], ['gurugram', 'gurgaon'], ['mumbai', 'bombay'], ['kolkata', 'calcutta'], ['chennai', 'madras'],
  ['puducherry', 'pondicherry'], ['thiruvananthapuram', 'trivandrum'], ['kochi', 'cochin'], ['mysuru', 'mysore'],
  ['vadodara', 'baroda'], ['prayagraj', 'allahabad'], ['varanasi', 'banaras', 'benares'], ['delhi', 'new delhi'],
  ['visakhapatnam', 'vizag'], ['mangaluru', 'mangalore'], ['belagavi', 'belgaum'], ['kozhikode', 'calicut'],
  ['dubai', 'dxb'], ['abu dhabi', 'abudhabi'], ['new york', 'nyc'], ['london', 'greater london'],
];
