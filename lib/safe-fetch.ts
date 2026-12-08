// Outbound fetch for user supplied hosts, hardened against SSRF.
// Every hop (including redirects) resolves DNS through a lookup hook that
// refuses private, loopback, link local, metadata and other non public
// addresses at connect time, so a hostname cannot be re-pointed between the
// check and the connection. Redirects are followed manually (max 5), bodies
// are capped (2MB after decompression) and the whole fetch has a deadline.
import http from 'node:http';
import https from 'node:https';
import dns from 'node:dns';
import net from 'node:net';
import zlib from 'node:zlib';
import type { Readable } from 'node:stream';

export const MAX_BODY_BYTES = 2 * 1024 * 1024;
export const MAX_REDIRECTS = 5;
export const DEFAULT_TIMEOUT_MS = 10_000;

export type FetchErrorKind = 'timeout' | 'dns' | 'blocked' | 'connect' | 'tls' | 'redirects' | 'bad-url' | 'other';

export interface SafeResponse {
  ok: boolean;
  status: number;
  headers: Record<string, string>;
  body: string;
  bytes: number;
  truncated: boolean;
  url: string;
  finalUrl: string;
  redirects: { url: string; status: number }[];
  error?: { kind: FetchErrorKind; message: string };
  ms: number;
}

export class BlockedTargetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BlockedTargetError';
  }
}

// ---------- address policy ----------

function ipv4ToInt(ip: string): number {
  return ip.split('.').reduce((acc, oct) => (acc << 8) + Number(oct), 0) >>> 0;
}

const V4_BLOCKS: [string, number][] = [
  ['0.0.0.0', 8], // "this" network
  ['10.0.0.0', 8], // private
  ['100.64.0.0', 10], // carrier grade NAT
  ['127.0.0.0', 8], // loopback
  ['169.254.0.0', 16], // link local, cloud metadata
  ['172.16.0.0', 12], // private
  ['192.0.0.0', 24], // IETF protocol assignments
  ['192.0.2.0', 24], // documentation
  ['192.88.99.0', 24], // 6to4 relay anycast
  ['192.168.0.0', 16], // private
  ['198.18.0.0', 15], // benchmarking
  ['198.51.100.0', 24], // documentation
  ['203.0.113.0', 24], // documentation
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reserved and broadcast
];

function v4Blocked(ip: string): boolean {
  const n = ipv4ToInt(ip);
  return V4_BLOCKS.some(([base, bits]) => {
    const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
    return (n & mask) === (ipv4ToInt(base) & mask);
  });
}

function expandV6(ip: string): number[] | null {
  let addr = ip.toLowerCase().replace(/^\[|\]$/g, '').split('%')[0];
  // Embedded dotted IPv4 tail (::ffff:1.2.3.4)
  const v4tail = addr.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (v4tail) {
    const n = ipv4ToInt(v4tail[1]);
    addr = addr.replace(v4tail[1], `${((n >>> 16) & 0xffff).toString(16)}:${(n & 0xffff).toString(16)}`);
  }
  const halves = addr.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const fill = halves.length === 2 ? 8 - head.length - tail.length : 0;
  if (fill < 0) return null;
  const parts = [...head, ...Array(fill).fill('0'), ...tail].map((h) => parseInt(h || '0', 16));
  if (parts.length !== 8 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 0xffff)) return null;
  return parts;
}

function v6Blocked(ip: string): boolean {
  const p = expandV6(ip);
  if (!p) return true; // unparseable: refuse
  const allZeroUpTo = (n: number) => p.slice(0, n).every((x) => x === 0);
  const embeddedV4 = (hi: number, lo: number) =>
    `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;

  if (p.every((x) => x === 0)) return true; // ::
  if (allZeroUpTo(7) && p[7] === 1) return true; // ::1
  if (allZeroUpTo(5) && p[5] === 0xffff) return v4Blocked(embeddedV4(p[6], p[7])); // ::ffff:a.b.c.d
  if (allZeroUpTo(6)) return true; // deprecated IPv4 compatible
  if (p[0] === 0x64 && p[1] === 0xff9b) return v4Blocked(embeddedV4(p[6], p[7])); // NAT64
  if (p[0] === 0x2002) return v4Blocked(embeddedV4(p[1], p[2])); // 6to4
  if ((p[0] & 0xfe00) === 0xfc00) return true; // unique local fc00::/7 (includes fd00:ec2::254)
  if ((p[0] & 0xffc0) === 0xfe80) return true; // link local
  if ((p[0] & 0xffc0) === 0xfec0) return true; // site local (deprecated)
  if ((p[0] & 0xff00) === 0xff00) return true; // multicast
  if (p[0] === 0x2001 && p[1] === 0x0db8) return true; // documentation
  if (p[0] === 0x0100 && p[1] === 0 && p[2] === 0 && p[3] === 0) return true; // discard prefix
  return false;
}

export function isBlockedAddress(ip: string): boolean {
  const family = net.isIP(ip.replace(/^\[|\]$/g, ''));
  if (family === 4) return v4Blocked(ip);
  if (family === 6) return v6Blocked(ip);
  return true;
}

const BLOCKED_HOSTNAMES = /^(localhost|localhost\.localdomain|metadata|metadata\.google\.internal)$|\.(localhost|local|internal|intranet|lan|home|corp|localdomain)$/i;

function safeLookup(
  hostname: string,
  options: dns.LookupOptions,
  callback: (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void,
) {
  if (BLOCKED_HOSTNAMES.test(hostname)) {
    callback(new BlockedTargetError(`Refusing to connect to internal hostname ${hostname}.`), '');
    return;
  }
  dns.lookup(hostname, { ...options, all: true, verbatim: true }, (err, addresses) => {
    if (err) {
      callback(err, '');
      return;
    }
    const list = addresses as unknown as dns.LookupAddress[];
    if (!list.length) {
      callback(Object.assign(new Error(`No addresses for ${hostname}`), { code: 'ENOTFOUND' }), '');
      return;
    }
    const bad = list.find((a) => isBlockedAddress(a.address));
    if (bad) {
      callback(new BlockedTargetError(`${hostname} resolves to a non public address (${bad.address}).`), '');
      return;
    }
    if (options.all) callback(null, list);
    else callback(null, list[0].address, list[0].family);
  });
}

/** Resolve a hostname up front so callers get a clean refusal before any request. */
export async function assertPublicHost(hostname: string): Promise<void> {
  const bare = hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(bare)) {
    if (isBlockedAddress(bare)) throw new BlockedTargetError(`Refusing to connect to non public address ${bare}.`);
    return;
  }
  await new Promise<void>((resolve, reject) => {
    safeLookup(bare, { all: true }, (err) => (err ? reject(err) : resolve()));
  });
}

function validateUrl(raw: string): URL {
  const u = new URL(raw);
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error(`Unsupported protocol ${u.protocol}`);
  if (u.username || u.password) throw new Error('URLs with credentials are not allowed');
  if (u.port && u.port !== '80' && u.port !== '443') throw new Error(`Port ${u.port} is not allowed`);
  return u;
}

// ---------- the fetch ----------

interface HopResult {
  status: number;
  headers: Record<string, string>;
  body: Buffer;
  truncated: boolean;
}

function requestOnce(u: URL, headers: Record<string, string>, deadline: number, readBody: boolean): Promise<HopResult> {
  return new Promise((resolve, reject) => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      reject(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' }));
      return;
    }
    const bare = u.hostname.replace(/^\[|\]$/g, '');
    if (net.isIP(bare) && isBlockedAddress(bare)) {
      reject(new BlockedTargetError(`Refusing to connect to non public address ${bare}.`));
      return;
    }
    const lib = u.protocol === 'https:' ? https : http;
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn();
    };
    const req = lib.request(
      u,
      {
        method: 'GET',
        headers,
        lookup: safeLookup as unknown as net.LookupFunction,
        agent: false,
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const hdrs: Record<string, string> = {};
        for (const [k, v] of Object.entries(res.headers)) {
          if (v !== undefined) hdrs[k.toLowerCase()] = Array.isArray(v) ? v.join(', ') : String(v);
        }
        if (!readBody) {
          res.resume();
          finish(() => resolve({ status, headers: hdrs, body: Buffer.alloc(0), truncated: false }));
          req.destroy();
          return;
        }
        let stream: Readable = res;
        const enc = (hdrs['content-encoding'] || '').toLowerCase();
        try {
          if (enc.includes('br')) stream = res.pipe(zlib.createBrotliDecompress());
          else if (enc.includes('gzip')) stream = res.pipe(zlib.createGunzip());
          else if (enc.includes('deflate')) stream = res.pipe(zlib.createInflate());
        } catch {
          stream = res;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        let truncated = false;
        stream.on('data', (chunk: Buffer) => {
          if (truncated) return;
          const room = MAX_BODY_BYTES - size;
          if (chunk.length > room) {
            chunks.push(chunk.subarray(0, room));
            size += room;
            truncated = true;
            finish(() => resolve({ status, headers: hdrs, body: Buffer.concat(chunks), truncated }));
            req.destroy();
            return;
          }
          chunks.push(chunk);
          size += chunk.length;
        });
        stream.on('end', () => finish(() => resolve({ status, headers: hdrs, body: Buffer.concat(chunks), truncated })));
        stream.on('error', (err) => {
          // A corrupt compressed stream still gives us whatever decoded so far.
          if (chunks.length) finish(() => resolve({ status, headers: hdrs, body: Buffer.concat(chunks), truncated }));
          else finish(() => reject(err));
        });
      },
    );
    const timer = setTimeout(() => {
      finish(() => reject(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' })));
      req.destroy();
    }, remaining);
    req.on('error', (err) => finish(() => reject(err)));
    req.end();
  });
}

function classify(err: unknown): { kind: FetchErrorKind; message: string } {
  if (err instanceof BlockedTargetError) return { kind: 'blocked', message: err.message };
  const e = err as NodeJS.ErrnoException;
  const code = e?.code || '';
  if (code === 'ETIMEDOUT' || /timeout/i.test(e?.message || '')) return { kind: 'timeout', message: 'No complete response before the time limit.' };
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN' || code === 'ENODATA') return { kind: 'dns', message: 'The hostname did not resolve in DNS.' };
  if (code === 'ECONNREFUSED' || code === 'ECONNRESET' || code === 'EHOSTUNREACH' || code === 'ENETUNREACH')
    return { kind: 'connect', message: `The connection failed (${code}).` };
  if (/CERT|SSL|TLS|self.signed|DEPTH_ZERO/i.test(code + ' ' + (e?.message || '')))
    return { kind: 'tls', message: `The HTTPS certificate or handshake failed (${code || e?.message}).` };
  return { kind: 'other', message: e?.message || 'Unknown network error.' };
}

export interface SafeFetchOptions {
  userAgent: string;
  accept?: string;
  timeoutMs?: number;
  /** Skip reading the body (status and headers only). */
  headOnly?: boolean;
}

export async function safeFetch(rawUrl: string, opts: SafeFetchOptions): Promise<SafeResponse> {
  const started = Date.now();
  const deadline = started + (opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const redirects: { url: string; status: number }[] = [];
  const base: Omit<SafeResponse, 'ok' | 'status' | 'headers' | 'body' | 'bytes' | 'truncated' | 'finalUrl' | 'ms'> = {
    url: rawUrl,
    redirects,
  };
  const headers: Record<string, string> = {
    'User-Agent': opts.userAgent,
    Accept: opts.accept ?? 'text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.5',
    'Accept-Encoding': 'gzip, deflate, br',
    'Accept-Language': 'en',
  };

  let current: URL;
  try {
    current = validateUrl(rawUrl);
  } catch (err) {
    return {
      ...base,
      ok: false,
      status: 0,
      headers: {},
      body: '',
      bytes: 0,
      truncated: false,
      finalUrl: rawUrl,
      ms: 0,
      error: { kind: 'bad-url', message: err instanceof Error ? err.message : 'Invalid URL' },
    };
  }

  const seen = new Set<string>();
  for (let hop = 0; ; hop++) {
    let result: HopResult;
    try {
      result = await requestOnce(current, headers, deadline, !opts.headOnly);
    } catch (err) {
      return {
        ...base,
        ok: false,
        status: 0,
        headers: {},
        body: '',
        bytes: 0,
        truncated: false,
        finalUrl: current.toString(),
        ms: Date.now() - started,
        error: classify(err),
      };
    }

    const location = result.headers['location'];
    if ([301, 302, 303, 307, 308].includes(result.status) && location) {
      redirects.push({ url: current.toString(), status: result.status });
      let next: URL;
      try {
        next = validateUrl(new URL(location, current).toString());
      } catch (err) {
        return {
          ...base,
          ok: false,
          status: result.status,
          headers: result.headers,
          body: '',
          bytes: 0,
          truncated: false,
          finalUrl: current.toString(),
          ms: Date.now() - started,
          error: { kind: 'bad-url', message: `Redirect to a disallowed location: ${err instanceof Error ? err.message : location}` },
        };
      }
      seen.add(current.toString());
      if (hop + 1 > MAX_REDIRECTS || seen.has(next.toString())) {
        return {
          ...base,
          ok: false,
          status: result.status,
          headers: result.headers,
          body: '',
          bytes: 0,
          truncated: false,
          finalUrl: next.toString(),
          ms: Date.now() - started,
          error: { kind: 'redirects', message: `More than ${MAX_REDIRECTS} redirects, or a redirect loop.` },
        };
      }
      current = next;
      continue;
    }

    return {
      ...base,
      ok: result.status >= 200 && result.status < 300,
      status: result.status,
      headers: result.headers,
      body: result.body.toString('utf8'),
      bytes: result.body.length,
      truncated: result.truncated,
      finalUrl: current.toString(),
      ms: Date.now() - started,
    };
  }
}
