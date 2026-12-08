// SSRF-safe page fetcher for the free tools (/tools/*). Strangers paste any address, so:
// - only http/https on the standard ports, no user:password@ in the address, no raw IP addresses;
// - the address is checked when the connection is made (inside the DNS lookup the socket uses), so a
//   domain that resolves to a private or internal IP is refused even if its DNS changes between calls
//   (DNS rebinding), and every redirect hop goes through the same check;
// - 10 s timeout per request, max 5 redirects, max 3 MB of (decompressed) body.
// Server-only.
import http from 'node:http';
import https from 'node:https';
import dns from 'node:dns';
import net from 'node:net';
import zlib from 'node:zlib';
import type { Readable } from 'node:stream';

export class ToolError extends Error {}

export const MAX_BYTES = 3_000_000;
const UA = 'Mozilla/5.0 (compatible; VeloxisTools/1.0; +https://www.veloxisglobal.com/tools)';

function v4Private(ip: string): boolean {
  const [a, b, c] = ip.split('.').map(Number);
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113)
  );
}

/** true for loopback, private, link-local, CGNAT, multicast, documentation and other non-public ranges. */
export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) return v4Private(ip);
  if (!net.isIPv6(ip)) return true;
  const v = ip.toLowerCase();
  const mapped = v.match(/^(?:::ffff:|64:ff9b::|::)(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return v4Private(mapped[1]);
  if (v.startsWith('::ffff:') || v.startsWith('64:ff9b:')) return true; // hex-form mapped/NAT64: refuse
  return (
    v === '::' || v === '::1' ||
    /^f[cd]/.test(v) ||          // fc00::/7 unique local
    /^fe[89ab]/.test(v) ||       // fe80::/10 link-local
    v.startsWith('ff') ||        // multicast
    v.startsWith('2001:db8') ||  // documentation
    v.startsWith('100::')        // discard
  );
}

/** DNS lookup used by the socket itself: refuses private answers at connect time. */
function safeLookup(
  hostname: string,
  options: dns.LookupOptions,
  callback: (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void,
) {
  dns.lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
    if (err) return callback(err, '');
    const list = addresses as dns.LookupAddress[];
    if (!list.length || list.some((a) => isPrivateIp(a.address))) {
      const e: NodeJS.ErrnoException = new ToolError('That address is not a public website.');
      e.code = 'EPRIVATE';
      return callback(e, '');
    }
    if (options?.all) return callback(null, list);
    callback(null, list[0].address, list[0].family);
  });
}

/** Turns what a visitor typed into a checked URL, or throws ToolError with a plain message. */
export function normaliseUrl(input: string): URL {
  let raw = String(input || '').trim().slice(0, 500);
  if (!raw) throw new ToolError('Enter a website address.');
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = `https://${raw}`;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ToolError('That doesn’t look like a website address.');
  }
  assertAllowedUrl(url);
  url.hash = '';
  return url;
}

function assertAllowedUrl(url: URL) {
  if (!['http:', 'https:'].includes(url.protocol)) throw new ToolError('Only http and https addresses can be checked.');
  if (url.username || url.password) throw new ToolError('Remove the username or password from the address.');
  if (url.port && !['80', '443'].includes(url.port)) throw new ToolError('Only standard web ports can be checked.');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(host)) throw new ToolError('Enter a domain name, not an IP address.');
  if (!host.includes('.') || /(^|\.)(localhost|local|internal|intranet|lan|home|corp|localdomain)$/i.test(host)) {
    throw new ToolError('That address is not a public website.');
  }
}

export interface Fetched {
  url: string;
  status: number;
  headers: http.IncomingHttpHeaders;
  body: string;
  ms: number;
  redirects: number;
}

function decode(res: http.IncomingMessage): Readable {
  const enc = String(res.headers['content-encoding'] || '').toLowerCase();
  if (enc === 'gzip' || enc === 'x-gzip') return res.pipe(zlib.createGunzip());
  if (enc === 'deflate') return res.pipe(zlib.createInflate());
  if (enc === 'br') return res.pipe(zlib.createBrotliDecompress());
  return res;
}

function requestOnce(url: URL, timeoutMs: number, accept: string): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string }> {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === 'https:' ? https : http;
    let settled = false;
    const done = (fn: () => void) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        fn();
      }
    };
    const req = lib.request(
      url,
      {
        method: 'GET',
        lookup: safeLookup as unknown as net.LookupFunction,
        headers: { 'User-Agent': UA, Accept: accept, 'Accept-Encoding': 'gzip, deflate, br', 'Accept-Language': 'en-IN,en;q=0.9' },
      },
      (res) => {
        const status = res.statusCode || 0;
        if (status >= 300 && status < 400) {
          res.resume();
          return done(() => resolve({ status, headers: res.headers, body: '' }));
        }
        const chunks: Buffer[] = [];
        let total = 0;
        let stream: Readable;
        try {
          stream = decode(res);
        } catch (e) {
          return done(() => reject(e));
        }
        stream.on('data', (c: Buffer) => {
          total += c.length;
          if (total > MAX_BYTES) {
            req.destroy();
            done(() => resolve({ status, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
            return;
          }
          chunks.push(c);
        });
        stream.on('end', () => done(() => resolve({ status, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') })));
        stream.on('error', (e) => done(() => (chunks.length ? resolve({ status, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }) : reject(e))));
      },
    );
    const timer = setTimeout(() => {
      req.destroy();
      done(() => reject(new ToolError('The website didn’t respond within 10 seconds. Check the address or try again.')));
    }, timeoutMs);
    req.on('error', (e: NodeJS.ErrnoException) => {
      done(() => {
        if (e instanceof ToolError || e.code === 'EPRIVATE') return reject(new ToolError('That address is not a public website.'));
        if (e.code === 'ENOTFOUND' || e.code === 'EAI_AGAIN') return reject(new ToolError(`Couldn’t find the website ${url.hostname}. Check the spelling.`));
        if (/certificate|SSL|TLS/i.test(e.message)) return reject(new ToolError('The website’s security certificate (SSL) is broken, so it can’t be checked safely.'));
        reject(new ToolError('Couldn’t connect to that website. Check the address or try again.'));
      });
    });
    req.end();
  });
}

/** Fetches a public page safely, following up to 5 redirects, each one re-checked. */
export async function safeFetch(start: string | URL, opts: { timeoutMs?: number; accept?: string } = {}): Promise<Fetched> {
  let url = typeof start === 'string' ? normaliseUrl(start) : start;
  const t0 = Date.now();
  const accept = opts.accept ?? 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5';
  for (let redirects = 0; redirects <= 5; redirects++) {
    assertAllowedUrl(url);
    const res = await requestOnce(url, opts.timeoutMs ?? 10_000, accept);
    const loc = res.headers.location;
    if (res.status >= 300 && res.status < 400 && loc) {
      try {
        url = new URL(String(loc), url);
      } catch {
        throw new ToolError('The page redirects to an invalid address.');
      }
      continue;
    }
    return { url: url.toString(), status: res.status, headers: res.headers, body: res.body, ms: Date.now() - t0, redirects };
  }
  throw new ToolError('The page redirects too many times.');
}

/** Same as safeFetch but returns null on any failure (for optional extra pages). */
export async function tryFetch(url: string | URL, opts: { timeoutMs?: number; accept?: string } = {}): Promise<Fetched | null> {
  try {
    const r = await safeFetch(url, opts);
    return r.status >= 200 && r.status < 300 ? r : null;
  } catch {
    return null;
  }
}
