// llms.txt builder: reads a site's sitemap (or a list of URLs on one site)
// through the SSRF safe fetcher, collects titles and descriptions, and writes
// a file in the llmstxt.org format.
import { SITE_URL } from './site';
import { safeFetch, assertPublicHost } from './safe-fetch';
import { parseRobots } from './robots-txt';

const UA = `Mozilla/5.0 (compatible; FirstPartyTruth-LlmsTxt/1.0; +${SITE_URL}/llms-txt-generator)`;
export const MAX_PAGES = 40;
const FILE_EXT = /\.(json|txt|xml|gz|pdf|jpe?g|png|gif|webp|avif|svg|zip|mp4|mp3|csv|ico|css|js)(\?|$)/i;

export interface LlmsPage {
  url: string;
  status: number;
  title: string;
  description: string;
}

export interface LlmsResult {
  site: string;
  source: 'sitemap' | 'urls';
  site_name: string;
  summary: string;
  pages: LlmsPage[];
  skipped: { url: string; reason: string }[];
  notes: string[];
  llms_txt: string;
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

function meta(html: string, name: string): string {
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const n = tag.match(/\b(?:name|property)\s*=\s*["']([^"']+)["']/i);
    if (n && n[1].toLowerCase() === name) return decode((tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i) || [])[1] || '');
  }
  return '';
}

function titleOf(html: string): string {
  return decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
}

const stripHost = (h: string) => h.toLowerCase().replace(/^www\./, '');

function sameSite(u: string, host: string): boolean {
  try {
    return stripHost(new URL(u).host) === stripHost(host);
  } catch {
    return false;
  }
}

/** Remove a repeated " | Brand" style suffix shared by most titles. */
function trimBrand(pages: LlmsPage[], siteName: string): void {
  const seps = [' | ', ' · ', ' - ', ' \u2013 ', ' \u2014 ', ': '];
  for (const sep of seps) {
    const tails = pages.map((p) => (p.title.includes(sep) ? p.title.slice(p.title.lastIndexOf(sep) + sep.length) : null));
    const counts = new Map<string, number>();
    for (const t of tails) if (t) counts.set(t, (counts.get(t) || 0) + 1);
    const [top, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] || ['', 0];
    if (top && n >= Math.max(2, pages.length * 0.5) && (top === siteName || n >= 3)) {
      for (const p of pages) if (p.title.endsWith(sep + top)) p.title = p.title.slice(0, -(sep.length + top.length)).trim();
      return;
    }
  }
}

function sectionFor(url: string): string {
  let path = '/';
  try {
    path = new URL(url).pathname;
  } catch {
    /* ignore */
  }
  const segs = path.split('/').filter(Boolean);
  if (/privacy|terms|legal|cookie|imprint|disclaimer|sitemap/i.test(path)) return 'Optional';
  if (segs.length <= 1) return 'Pages';
  const s = segs[0].replace(/[-_]+/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function renderLlmsTxt(siteName: string, summary: string, pages: LlmsPage[]): string {
  const clean = (t: string) => t.replace(/[\[\]]/g, '').replace(/\s+/g, ' ').trim();
  const bySection = new Map<string, LlmsPage[]>();
  for (const p of pages) {
    const sec = sectionFor(p.url);
    if (!bySection.has(sec)) bySection.set(sec, []);
    bySection.get(sec)!.push(p);
  }
  const order = [...bySection.keys()].sort((a, b) => (a === 'Pages' ? -1 : b === 'Pages' ? 1 : a === 'Optional' ? 1 : b === 'Optional' ? -1 : a.localeCompare(b)));
  const out: string[] = [`# ${clean(siteName) || 'Website'}`, ''];
  if (summary) out.push(`> ${clean(summary)}`, '');
  for (const sec of order) {
    out.push(`## ${sec}`, '');
    for (const p of bySection.get(sec)!) {
      const name = clean(p.title) || p.url;
      out.push(`- [${name}](${p.url})${p.description ? `: ${clean(p.description)}` : ''}`);
    }
    out.push('');
  }
  return out.join('\n').trimEnd() + '\n';
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    }),
  );
  return out;
}

async function collectPages(urls: string[], deadline: number, skipped: LlmsResult['skipped']): Promise<LlmsPage[]> {
  const results = await mapLimit(urls, 6, async (u) => {
    const remaining = deadline - Date.now();
    if (remaining < 1500) {
      skipped.push({ url: u, reason: 'time limit reached' });
      return null;
    }
    const r = await safeFetch(u, { userAgent: UA, timeoutMs: Math.min(7000, remaining) });
    if (r.status !== 200) {
      skipped.push({ url: u, reason: r.error ? r.error.message : `status ${r.status}` });
      return null;
    }
    if (/noindex/i.test(r.headers['x-robots-tag'] || '') || /noindex/i.test(meta(r.body, 'robots'))) {
      skipped.push({ url: u, reason: 'marked noindex' });
      return null;
    }
    return {
      url: u,
      status: r.status,
      title: titleOf(r.body) || meta(r.body, 'og:title'),
      description: meta(r.body, 'description') || meta(r.body, 'og:description'),
    } satisfies LlmsPage;
  });
  return results.filter((p): p is LlmsPage => !!p);
}

export async function buildFromDomain(domain: string): Promise<LlmsResult> {
  await assertPublicHost(domain);
  const deadline = Date.now() + 28_000;
  const notes: string[] = [];
  const skipped: LlmsResult['skipped'] = [];
  const origin = `https://${domain}`;

  const [home, robots] = await Promise.all([
    safeFetch(`${origin}/`, { userAgent: UA, timeoutMs: 10_000 }),
    safeFetch(`${origin}/robots.txt`, { userAgent: UA, timeoutMs: 6_000, accept: 'text/plain,*/*;q=0.5' }),
  ]);
  if (home.status !== 200) {
    throw new Error(`The homepage returned ${home.status || home.error?.message || 'no response'}, so there is nothing to describe.`);
  }
  const host = new URL(home.finalUrl).host;
  const siteName = meta(home.body, 'og:site_name') || titleOf(home.body).split(/ [|·\u2013\u2014-] /)[0] || host;
  const summary = meta(home.body, 'description') || meta(home.body, 'og:description');

  const robotsIsText = robots.status === 200 && !/^\s*</.test(robots.body);
  const declared = robotsIsText ? parseRobots(robots.body).sitemaps : [];
  const sitemapUrl = declared.find((s) => sameSite(s, host)) || `https://${host}/sitemap.xml`;
  const sm = await safeFetch(sitemapUrl, { userAgent: UA, timeoutMs: 8_000, accept: 'application/xml,text/xml,*/*;q=0.5' });

  let locs: string[] = [];
  if (sm.status === 200 && /<(urlset|sitemapindex)[\s>]/i.test(sm.body)) {
    locs = [...sm.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => decode(m[1]));
    if (/<sitemapindex[\s>]/i.test(sm.body)) {
      const children = locs.filter((l) => sameSite(l, host)).slice(0, 3);
      const childBodies = await Promise.all(children.map((c) => safeFetch(c, { userAgent: UA, timeoutMs: 6_000, accept: 'application/xml,text/xml,*/*;q=0.5' })));
      locs = childBodies.flatMap((r) => (r.status === 200 ? [...r.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => decode(m[1])) : []));
      notes.push(`Read a sitemap index and ${children.length} child sitemap(s).`);
    }
  } else {
    notes.push(`No readable sitemap at ${sitemapUrl}. Only the homepage was included; paste URLs to add more.`);
  }

  const homeUrl = `https://${host}/`;
  const normalized = locs
    .filter((l) => sameSite(l, host) && !FILE_EXT.test(l))
    .map((l) => {
      try {
        const u = new URL(l);
        u.hash = '';
        return u.toString();
      } catch {
        return '';
      }
    })
    .filter(Boolean)
    .filter((u) => stripHost(new URL(u).host) + new URL(u).pathname !== stripHost(host) + '/');
  let urls = [...new Set([homeUrl, ...normalized])];
  if (urls.length > MAX_PAGES) {
    notes.push(`The sitemap lists ${urls.length} URLs. The first ${MAX_PAGES} were included; an llms.txt is meant to be a short, curated overview, so edit the list by hand.`);
    urls = urls.slice(0, MAX_PAGES);
  }

  const pages = await collectPages(urls.filter((u) => u !== homeUrl), deadline, skipped);
  const homePage: LlmsPage = { url: homeUrl, status: 200, title: titleOf(home.body) || siteName, description: summary };
  const all = [homePage, ...pages];
  trimBrand(all, siteName);
  return { site: host, source: 'sitemap', site_name: siteName, summary, pages: all, skipped, notes, llms_txt: renderLlmsTxt(siteName, summary, all) };
}

/** A request the caller should fix (bad scheme, no usable URLs). */
export class LlmsInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LlmsInputError';
  }
}

export async function buildFromUrls(rawUrls: string[]): Promise<LlmsResult> {
  const urls: string[] = [];
  let otherScheme = false;
  for (const raw of rawUrls.map((u) => u.trim()).filter(Boolean)) {
    // An explicit scheme other than http or https (file://, gopher://, ftp://) is refused, never rewritten.
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) && !/^https?:\/\//i.test(raw)) {
      otherScheme = true;
      continue;
    }
    try {
      const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') continue;
      u.hash = '';
      urls.push(u.toString());
    } catch {
      /* skip malformed */
    }
  }
  if (!urls.length) {
    throw new LlmsInputError(otherScheme ? 'Only public http and https URLs can be read.' : 'Paste at least one full URL.');
  }
  const host = new URL(urls[0]).host;
  const notes: string[] = [];
  const onSite = [...new Set(urls.filter((u) => sameSite(u, host)))];
  if (onSite.length < urls.length) notes.push(`URLs on other sites were ignored. All URLs must be on ${host}.`);
  if (onSite.length > MAX_PAGES) notes.push(`Only the first ${MAX_PAGES} URLs were used.`);
  await assertPublicHost(new URL(onSite[0]).hostname);

  const skipped: LlmsResult['skipped'] = [];
  const pages = await collectPages(onSite.slice(0, MAX_PAGES), Date.now() + 28_000, skipped);
  if (!pages.length) throw new Error('None of the URLs returned a readable 200 page.');
  const homeLike = pages.find((p) => new URL(p.url).pathname === '/') ?? pages[0];
  const siteName = homeLike.title.split(/ [|·\u2013\u2014-] /)[0] || host;
  const summary = homeLike.description;
  trimBrand(pages, siteName);
  return { site: host, source: 'urls', site_name: siteName, summary, pages, skipped, notes, llms_txt: renderLlmsTxt(siteName, summary, pages) };
}
