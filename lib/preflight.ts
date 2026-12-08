// AGENT-READY preflight: fetches a site without executing JavaScript and grades
// whether crawlers that do not render JavaScript can read it. It identifies
// itself honestly, never promises indexing or inclusion in any AI product, and
// discloses that its requests do not come from any AI vendor's IP ranges.
import { SITE_URL } from './site';
import { CORE_BOTS, AI_BOTS } from './bots';
import { parseRobots, evaluateRobots, type ParsedRobots } from './robots-txt';
import { safeFetch, assertPublicHost, BlockedTargetError, type SafeResponse } from './safe-fetch';
import { getGuide, guidePath } from './guides';

export const CHECKER_PATH = '/ai-visibility-checker';
export const HONEST_UA = `Mozilla/5.0 (compatible; FirstPartyTruth-Check/1.0; +${SITE_URL}${CHECKER_PATH})`;
// Second, clearly labeled fetch carrying AI crawler tokens, used only to detect
// user agent based blocking. It names this tool first and links to it.
export const COMPARISON_UA = `Mozilla/5.0 (compatible; FirstPartyTruth-Check/1.0 comparison fetch; tokens GPTBot ClaudeBot PerplexityBot; not operated by those vendors; +${SITE_URL}${CHECKER_PATH})`;

export const DISCLOSURE =
  'Requests come from this tool\'s servers on Vercel infrastructure, not from OpenAI, Anthropic, Perplexity, Google or Microsoft IP ranges. Platforms and CDNs that verify crawlers by IP address (for example prerendering served only to verified bots, or verified bot rules at a CDN) can treat real crawlers differently from this check. For ground truth, use URL Inspection in Google Search Console and URL Inspection in Bing Webmaster Tools.';

export const GROUND_TRUTH = [
  { name: 'Google Search Console URL Inspection', url: 'https://support.google.com/webmasters/answer/9012289' },
  { name: 'Bing Webmaster Tools URL Inspection', url: 'https://www.bing.com/webmasters/help/url-inspection-55a30305' },
];

export type Verdict = 'ready' | 'not-ready' | 'refused';

export const VERDICT_LABELS: Record<Verdict, string> = {
  ready: 'Readable',
  'not-ready': 'Needs fixes',
  refused: 'Not readable yet',
};

export interface PreflightCheck {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
  /** Plain English fix, present on warn and fail. */
  fix?: string;
  /** The guide that explains this fix. */
  guide?: { title: string; url: string };
}

export interface BotAccess {
  token: string;
  company: string;
  purpose: string;
  purpose_label: string;
  allowed: boolean;
  source: 'specific' | 'wildcard' | 'none' | 'no-robots-file' | 'robots-unreachable';
  rule: string | null;
  robots_behavior: string;
  docs: string | null;
}

export interface SampledPage {
  url: string;
  status: number;
  words: number;
  title: string;
  note?: string;
}

export interface PreflightReport {
  domain: string;
  fetched_as: string;
  verdict: Verdict;
  refusal_reason?: string;
  score: { pass: number; warn: number; fail: number };
  checks: PreflightCheck[];
  guidance: string;
  // Additive fields (the fields above are the original contract).
  verdict_label: string;
  checked_at: string;
  url: string;
  final_url: string;
  http_status: number;
  redirects: string[];
  user_agent: string;
  comparison_user_agent: string;
  detected_stack: string | null;
  title: string;
  word_count: number;
  no_js_text: string;
  no_js_text_truncated: boolean;
  robots_txt_status: number;
  bots: BotAccess[];
  comparison: { status: number; words: number; note: string } | null;
  sampled_pages: SampledPage[];
  disclosure: string;
  ground_truth: { name: string; url: string }[];
}

// ---------- text helpers ----------

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: ' ', ndash: ' ', hellip: '...', copy: '(c)', reg: '(R)', trade: '(TM)', rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"' };

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      if (!Number.isFinite(n) || n <= 0 || n > 0x10ffff) return ' ';
      // Dashes become spaces so crawler text excerpts stay readable.
      if (n === 0x2013 || n === 0x2014) return ' ';
      return String.fromCodePoint(n);
    }
    return ENTITIES[code.toLowerCase()] ?? ' ';
  });
}

export function visibleText(html: string): string {
  return decodeEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<(script|style|template|svg|iframe|object)\b[\s\S]*?<\/\1\s*>/gi, ' ')
      .replace(/<head\b[\s\S]*?<\/head\s*>/i, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

const words = (t: string) => (t ? t.split(' ').filter(Boolean).length : 0);

function extractTitle(html: string): string {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? decodeEntities(m[1]).replace(/\s+/g, ' ').trim() : '';
}

function metaContent(html: string, name: string): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const n = tag.match(/\b(?:name|property)\s*=\s*["']([^"']+)["']/i);
    if (n && n[1].toLowerCase() === name) {
      const c = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i);
      return c ? decodeEntities(c[1]) : '';
    }
  }
  return null;
}

// Titles that builders ship by default. A page carrying one of these has never
// been given a real title.
const DEFAULT_TITLES = ['lovable app', 'vite + react + ts', 'vite + react', 'vite + react + typescript', 'vite app', 'react app', 'v0 app', 'create next app', 'replit', 'bolt', 'my v0 project', 'my app', 'tanstack start starter'];

export function isDefaultTitle(title: string): boolean {
  const t = title.trim().toLowerCase();
  return !t || DEFAULT_TITLES.includes(t);
}

function detectStack(html: string, host: string, headers: Record<string, string>): string | null {
  if (/\.lovable\.app$/i.test(host) || /lovable-tagger|gpteng\.co|lovable\.dev\/opengraph|content=["']Lovable["']/i.test(html)) return 'lovable';
  if (/framerusercontent\.com|<meta[^>]+generator[^>]+Framer/i.test(html)) return 'framer';
  if (/\/_next\/static\/|__NEXT_DATA__|self\.__next_f/i.test(html) || /next\.js/i.test(headers['x-powered-by'] || '')) return 'nextjs';
  if (/\.replit\.app$|\.repl\.co$/i.test(host)) return 'replit';
  if (/\/@vite\/client|<script[^>]+type=["']module["'][^>]+src=["'][^"']*\/assets\/index-[^"']+\.js/i.test(html)) return 'vite';
  if (/\/static\/js\/main\.[a-z0-9]+\.js/i.test(html)) return 'create-react-app';
  if (/<meta[^>]+generator[^>]+WordPress|\/wp-content\/themes\/|\/wp-includes\/js\//i.test(html)) return 'wordpress';
  if (/data-wf-page|data-wf-site/i.test(html)) return 'webflow';
  if (/static\.wixstatic\.com|wix\.com/i.test(html) && /x-wix-request-id/i.test(Object.keys(headers).join(' '))) return 'wix';
  if (/cdn\.shopify\.com/i.test(html)) return 'shopify';
  if (/static1\.squarespace\.com/i.test(html)) return 'squarespace';
  return null;
}

function guide(slug: string): { title: string; url: string } {
  const g = getGuide(slug);
  return { title: g.title, url: `${SITE_URL}${guidePath(slug)}` };
}

function renderingGuide(stack: string | null) {
  if (stack === 'lovable') return guide('lovable-seo');
  if (stack === 'nextjs') return guide('nextjs-page-empty-without-javascript');
  if (stack === 'framer') return guide('framer-seo');
  return guide('react-seo');
}

function detectChallenge(res: SafeResponse): string | null {
  const h = res.headers;
  const b = res.body.slice(0, 200_000);
  if ((h['cf-mitigated'] || '').toLowerCase() === 'challenge') return 'a Cloudflare challenge page';
  if (/<title>\s*Just a moment\.\.\.\s*<\/title>|challenge-platform|cf-chl-/i.test(b)) return 'a Cloudflare challenge page';
  if (/Attention Required! \| Cloudflare/i.test(b)) return 'a Cloudflare block page';
  if (/Vercel Security Checkpoint/i.test(b)) return 'a Vercel Security Checkpoint challenge';
  if (/_Incapsula_Resource|Incapsula incident/i.test(b)) return 'an Imperva (Incapsula) challenge';
  if (/captcha-delivery\.com/i.test(b)) return 'a DataDome challenge';
  if (/px-captcha|perimeterx/i.test(b)) return 'a HUMAN (PerimeterX) challenge';
  if (/sgcaptcha/i.test(b)) return 'a SiteGround captcha';
  if (/awswaf|aws-waf-token/i.test(b)) return 'an AWS WAF challenge';
  if (res.status === 403 && /AkamaiGHost/i.test(h['server'] || '')) return 'an Akamai access denied page';
  return null;
}

function isVercelProtection(res: SafeResponse): boolean {
  const viaVercel = /vercel/i.test(res.headers['server'] || '') || !!res.headers['x-vercel-id'];
  const loginRedirect = [...res.redirects.map((r) => r.url), res.finalUrl].some((u) => /vercel\.com\/(login|sso-api)/i.test(u));
  return loginRedirect || (res.status === 401 && viaVercel) || (res.status === 401 && /Authentication Required|vercel\.com\/sso-api/i.test(res.body));
}

function sameSite(a: string, b: string): boolean {
  const strip = (h: string) => h.toLowerCase().replace(/^www\./, '');
  return strip(a) === strip(b);
}

// ---------- main ----------

export async function runPreflight(domain: string): Promise<PreflightReport> {
  const checks: PreflightCheck[] = [];
  const add = (c: PreflightCheck) => checks.push(c);
  const origin = `https://${domain}`;
  const checkedAt = new Date().toISOString();

  const base = {
    domain,
    fetched_as: 'FirstPartyTruth-Check, no JavaScript execution (not an AI vendor crawler)',
    checked_at: checkedAt,
    url: `${origin}/`,
    user_agent: HONEST_UA,
    comparison_user_agent: COMPARISON_UA,
    disclosure: DISCLOSURE,
    ground_truth: GROUND_TRUTH,
  };

  const finish = (partial: {
    final_url: string;
    http_status: number;
    redirects: string[];
    detected_stack: string | null;
    title: string;
    text: string;
    robots_txt_status: number;
    bots: BotAccess[];
    comparison: PreflightReport['comparison'];
    sampled_pages: SampledPage[];
    forceVerdict?: Verdict;
    guidance?: string;
  }): PreflightReport => {
    const score = {
      pass: checks.filter((c) => c.status === 'pass').length,
      warn: checks.filter((c) => c.status === 'warn').length,
      fail: checks.filter((c) => c.status === 'fail').length,
    };
    const contentFail = checks.some((c) => c.id === 'no-js-content' && c.status === 'fail');
    const navFail = checks.some((c) => c.id === 'anchors' && c.status === 'fail');
    let verdict: Verdict;
    let refusal_reason: string | undefined;
    let guidance: string;
    if (partial.forceVerdict) {
      verdict = partial.forceVerdict;
      guidance = partial.guidance ?? 'Fix the failed check above, then run the check again.';
    } else if (contentFail && navFail) {
      verdict = 'refused';
      refusal_reason =
        'A fetch without JavaScript found almost no text and no crawlable links. Crawlers that do not run JavaScript have nothing to read on this page yet.';
      guidance =
        'Serve the page as HTML from the server (server rendering or prerendering), use real <a href> links for navigation, then run the check again.';
    } else if (score.fail > 0) {
      verdict = 'not-ready';
      guidance = 'Fix the failed checks, then run the check again. Each one comes with a specific fix and a guide.';
    } else {
      verdict = 'ready';
      guidance =
        'The page is technically readable without JavaScript. That makes it eligible to be crawled and understood; whether any search engine or AI product indexes, cites or ranks it is their decision, and no tool can force it.';
    }
    const words600 = partial.text.split(' ').filter(Boolean);
    return {
      ...base,
      verdict,
      verdict_label: VERDICT_LABELS[verdict],
      refusal_reason,
      score,
      checks,
      guidance,
      final_url: partial.final_url,
      http_status: partial.http_status,
      redirects: partial.redirects,
      detected_stack: partial.detected_stack,
      title: partial.title,
      word_count: words600.length,
      no_js_text: words600.slice(0, 600).join(' '),
      no_js_text_truncated: words600.length > 600,
      robots_txt_status: partial.robots_txt_status,
      bots: partial.bots,
      comparison: partial.comparison,
      sampled_pages: partial.sampled_pages,
    };
  };

  // 0. Refuse non public targets before sending anything.
  try {
    await assertPublicHost(domain);
  } catch (err) {
    const blocked = err instanceof BlockedTargetError;
    add({
      id: 'reachable',
      label: 'Site reachable over HTTPS',
      status: 'fail',
      detail: blocked ? 'This hostname points at a private or internal network address, so this tool will not fetch it.' : 'The hostname did not resolve in DNS.',
      fix: blocked ? 'Check a public domain.' : 'Check the spelling, or confirm the DNS records for this domain are published.',
      guide: guide('website-not-showing-up-on-google'),
    });
    return finish({ final_url: `${origin}/`, http_status: 0, redirects: [], detected_stack: null, title: '', text: '', robots_txt_status: 0, bots: [], comparison: null, sampled_pages: [], forceVerdict: 'not-ready', guidance: blocked ? 'Only public websites can be checked.' : 'The domain must resolve in public DNS before anything else can be checked.' });
  }

  // 1. Fetch homepage, the comparison fetch and robots.txt concurrently.
  const [home, comparisonRes, robotsRes] = await Promise.all([
    safeFetch(`${origin}/`, { userAgent: HONEST_UA, timeoutMs: 10_000 }),
    safeFetch(`${origin}/`, { userAgent: COMPARISON_UA, timeoutMs: 10_000 }),
    safeFetch(`${origin}/robots.txt`, { userAgent: HONEST_UA, accept: 'text/plain,*/*;q=0.5', timeoutMs: 8_000 }),
  ]);

  const finalHost = (() => {
    try {
      return new URL(home.finalUrl).host;
    } catch {
      return domain;
    }
  })();
  const redirects = home.redirects.map((r) => `${r.status} ${r.url}`);
  const homeText = visibleText(home.body);
  const stack = detectStack(home.body, finalHost, home.headers);
  const title = extractTitle(home.body);

  // robots.txt evaluation happens even when the homepage fails, so the table is useful.
  let parsedRobots: ParsedRobots | null = null;
  const robotsIsHtml = /^\s*(<!doctype html|<html)/i.test(robotsRes.body) || /text\/html/i.test(robotsRes.headers['content-type'] || '');
  if (robotsRes.status === 200 && !robotsIsHtml) parsedRobots = parseRobots(robotsRes.body);
  const robotsUnreachable = robotsRes.status === 0 || robotsRes.status >= 500;

  const bots: BotAccess[] = CORE_BOTS.map((b) => {
    const common = { token: b.token, company: b.company, purpose: b.purpose, purpose_label: b.purposeLabel, robots_behavior: b.robots, docs: b.docs };
    if (robotsUnreachable) return { ...common, allowed: false, source: 'robots-unreachable', rule: null };
    if (!parsedRobots) return { ...common, allowed: true, source: 'no-robots-file', rule: null };
    const d = evaluateRobots(parsedRobots, b.token, '/', b.token === 'Applebot' ? 'Googlebot' : undefined);
    return { ...common, allowed: d.allowed, source: d.source, rule: d.rule };
  });

  const comparisonWords = words(visibleText(comparisonRes.body));

  // 2. Reachability, with the specific failure modes named.
  if (home.error || home.status !== 200) {
    let detail: string;
    let fix: string;
    let g = guide('website-not-showing-up-on-google');
    let id = 'reachable';
    const challenge = detectChallenge(home);
    if (home.error?.kind === 'timeout') {
      detail =
        'No complete response within 10 seconds. A serverless cold start or a free tier instance that sleeps when idle can cause this, and crawlers that hit the same delay may give up.';
      fix = 'Run the check again. If the second run is fast, the first was a cold start; keep the instance warm or move to hosting that serves static HTML.';
    } else if (home.error?.kind === 'blocked') {
      detail = 'A redirect pointed at a private or internal network address, so this tool stopped following it.';
      fix = 'Make sure every redirect points at a public URL.';
    } else if (home.error?.kind === 'redirects') {
      detail = `The homepage redirected more than 5 times or looped. Redirect chain: ${redirects.join(' then ') || 'none recorded'}.`;
      fix = 'Point the homepage at its final URL in one redirect at most.';
    } else if (home.error) {
      detail = `The request failed: ${home.error.message}`;
      fix = 'Confirm the domain serves HTTPS with a valid certificate and is not blocking outside requests.';
    } else if (isVercelProtection(home)) {
      id = 'deployment-protection';
      detail = `The homepage returned ${home.status === 401 ? '401 Unauthorized' : 'a redirect to a Vercel login'}, which is what Vercel Deployment Protection returns. Googlebot would get the same response and cannot index a page behind it.`;
      fix = 'Check the production domain instead of a preview or deployment URL, or change Deployment Protection so the production domain is public.';
      g = guide('vercel-seo');
    } else if (challenge) {
      id = 'bot-challenge';
      detail = `The homepage returned ${home.status} with ${challenge}. A crawler that cannot run JavaScript cannot pass a challenge, so it sees this page instead of your content. Verified crawlers may be let through by IP, which this tool cannot reproduce.`;
      fix = 'Review your bot protection or firewall settings and allow the crawlers you want, then confirm with URL Inspection in Search Console.';
      g = guide('ai-crawlers-robots-txt');
    } else if (home.status === 401 || home.status === 403) {
      detail = `The homepage returned ${home.status}. Crawlers never log in, so a page that requires authorization or blocks outside requests cannot be indexed.`;
      fix = 'Make the public pages reachable without login, and check firewall or bot protection rules.';
    } else if (home.status === 429) {
      detail = 'The homepage returned 429 Too Many Requests on the first request. Rate limiting this aggressive also throttles crawlers.';
      fix = 'Loosen rate limits for normal page views, or exempt verified crawlers.';
    } else if (home.status >= 500) {
      detail = `The homepage returned ${home.status}, a server error. Google treats repeated server errors as a reason to slow down crawling.`;
      fix = 'Fix the server error. Check your hosting logs for the failing request.';
    } else {
      detail = `The homepage returned status ${home.status} instead of 200.`;
      fix = 'Serve the homepage with a 200 status.';
    }
    add({ id, label: 'Site reachable over HTTPS', status: 'fail', detail, fix, guide: g });
    return finish({
      final_url: home.finalUrl,
      http_status: home.status,
      redirects,
      detected_stack: stack,
      title,
      text: homeText,
      robots_txt_status: robotsRes.status,
      bots,
      comparison: comparisonRes.status ? { status: comparisonRes.status, words: comparisonWords, note: 'Comparison fetch with AI crawler tokens in the user agent.' } : null,
      sampled_pages: [],
      forceVerdict: 'not-ready',
      guidance:
        id === 'deployment-protection'
          ? 'The page is behind Deployment Protection. Nothing else can be checked until the production domain is public.'
          : 'The homepage did not return a readable 200 response. Nothing else matters until it does.',
    });
  }
  add({
    id: 'reachable',
    label: 'Site reachable over HTTPS',
    status: 'pass',
    detail: `Homepage returned 200 in ${(home.ms / 1000).toFixed(1)}s${home.redirects.length ? ` after ${home.redirects.length} redirect(s) to ${home.finalUrl}` : ''}.`,
  });

  // 3. noindex in headers or meta.
  const xRobots = home.headers['x-robots-tag'] || '';
  if (/noindex|none/i.test(xRobots)) {
    const vercelPreview = !!home.headers['x-vercel-id'];
    add({
      id: 'noindex-header',
      label: 'No noindex header',
      status: 'fail',
      detail: `The X-Robots-Tag header says "${xRobots}". Search engines are told not to index this page.${vercelPreview ? ' If this is a Vercel preview or outdated deployment URL, Vercel adds that header automatically; on a production domain it comes from your own config.' : ''}`,
      fix: vercelPreview ? 'Check your production domain rather than a preview URL. If the production domain sends it, remove the header from your headers config or middleware.' : 'Remove noindex from the X-Robots-Tag header in your server, CDN or framework config.',
      guide: guide(vercelPreview ? 'vercel-seo' : 'website-not-showing-up-on-google'),
    });
  } else {
    add({ id: 'noindex-header', label: 'No noindex header', status: 'pass', detail: 'No X-Robots-Tag noindex header.' });
  }
  const metaRobots = [metaContent(home.body, 'robots'), metaContent(home.body, 'googlebot')].filter((v): v is string => v !== null);
  if (metaRobots.some((v) => /noindex|none/i.test(v))) {
    add({
      id: 'noindex-meta',
      label: 'No noindex meta tag',
      status: 'fail',
      detail: `A robots meta tag says "${metaRobots.join(', ')}", which keeps the page out of search indexes. It is often left over from development.`,
      fix: 'Remove noindex from the robots meta tag on pages you want indexed.',
      guide: guide('website-not-showing-up-on-google'),
    });
  } else {
    add({ id: 'noindex-meta', label: 'No noindex meta tag', status: 'pass', detail: 'No noindex robots meta tag.' });
  }

  // 4. What a fetch without JavaScript actually received.
  const wc = words(homeText);
  const lovableNote =
    stack === 'lovable'
      ? ' Lovable documents that older React + Vite apps get prerendered HTML only when a verified crawler asks, so this check can see the empty shell even when verified crawlers get full pages. Confirm with URL Inspection.'
      : '';
  if (wc < 30) {
    add({
      id: 'no-js-content',
      label: 'Content visible without JavaScript',
      status: 'fail',
      detail: `Only ${wc} words arrived in the HTML. Crawlers that do not execute JavaScript read only this. Vercel's published analysis found that OpenAI's and Anthropic's crawlers do not render JavaScript; Googlebot does, but it still has to queue the page for rendering.${lovableNote}`,
      fix: 'Render the page on the server or prerender it at build time, so the words are in the HTML response.',
      guide: renderingGuide(stack),
    });
  } else if (wc < 120) {
    add({
      id: 'no-js-content',
      label: 'Content visible without JavaScript',
      status: 'warn',
      detail: `${wc} words arrived in the HTML. That is thin: crawlers that skip JavaScript have little to work with.${lovableNote}`,
      fix: 'Move the main copy of the page into server rendered HTML rather than loading it after the page starts.',
      guide: renderingGuide(stack),
    });
  } else {
    add({ id: 'no-js-content', label: 'Content visible without JavaScript', status: 'pass', detail: `${wc} words arrived in the HTML before any JavaScript ran.` });
  }

  // 5. Hash routes and crawlable links.
  const anchorTags = home.body.match(/<a\b[^>]*\bhref\s*=\s*["'][^"']*["']/gi) || [];
  const hrefs = anchorTags.map((t) => (t.match(/href\s*=\s*["']([^"']*)["']/i) || [])[1] || '');
  const hashRoutes = hrefs.filter((h) => /^\/?#\//.test(h)).length;
  const realLinks = hrefs.filter((h) => h && !h.startsWith('#') && !/^\/#/.test(h) && !/^(javascript|mailto|tel):/i.test(h)).length;
  const onClickCount = (home.body.match(/<(?:button|div|span|li)\b[^>]*\bonclick/gi) || []).length;

  if (hashRoutes > 0) {
    add({
      id: 'hash-routes',
      label: 'No hash based routes',
      status: realLinks === 0 ? 'fail' : 'warn',
      detail: `${hashRoutes} link(s) use hash routes like href="#/page". Everything after # is never sent to the server, so crawlers treat all of those pages as the homepage.`,
      fix: 'Switch the router to path based URLs (BrowserRouter instead of HashRouter) and configure the host to serve those paths.',
      guide: guide('react-seo'),
    });
  }
  if (realLinks === 0) {
    add({
      id: 'anchors',
      label: 'Crawlable navigation',
      status: 'fail',
      detail: 'No real <a href> links in the HTML. Crawlers discover pages by following links, and navigation that only exists in JavaScript click handlers is invisible to them.',
      fix: 'Render navigation as <a href="/path"> links in the server HTML.',
      guide: guide('react-seo'),
    });
  } else if (onClickCount > realLinks) {
    add({
      id: 'anchors',
      label: 'Crawlable navigation',
      status: 'warn',
      detail: `${realLinks} real link(s) versus ${onClickCount} elements with inline click handlers. Pages reachable only through click handlers are hard for crawlers to find.`,
      fix: 'Use <a href> for anything that navigates to another page.',
      guide: guide('react-seo'),
    });
  } else {
    add({ id: 'anchors', label: 'Crawlable navigation', status: 'pass', detail: `${realLinks} crawlable <a href> link(s) in the HTML.` });
  }

  // 6. Title and description.
  if (isDefaultTitle(title)) {
    add({
      id: 'title',
      label: 'Page title',
      status: 'fail',
      detail: title ? `The title is "${title}", a builder or framework default. Search results and AI citations would show that text.` : 'There is no <title> in the HTML.',
      fix: 'Give the homepage a specific title: what the site is and who it is for, in about 50 to 60 characters.',
      guide: renderingGuide(stack),
    });
  } else if (/^(home|index|untitled|welcome)$/i.test(title) || /^welcome to /i.test(title)) {
    add({ id: 'title', label: 'Page title', status: 'warn', detail: `The title "${title}" says nothing about the site.`, fix: 'Rewrite the title to describe what the site offers.', guide: renderingGuide(stack) });
  } else {
    add({ id: 'title', label: 'Page title', status: 'pass', detail: `"${title.slice(0, 90)}"` });
  }
  const desc = metaContent(home.body, 'description');
  if (desc === null || !desc.trim()) {
    add({
      id: 'description',
      label: 'Meta description',
      status: 'warn',
      detail: 'No meta description in the HTML. Search engines will write their own snippet.',
      fix: 'Add a one or two sentence meta description to the server HTML.',
      guide: renderingGuide(stack),
    });
  } else {
    add({ id: 'description', label: 'Meta description', status: 'pass', detail: `"${desc.trim().slice(0, 140)}"` });
  }

  // 7. Canonical, including the preview URL trap.
  const canonTag = (home.body.match(/<link\b[^>]*rel\s*=\s*["']canonical["'][^>]*>/i) || [])[0];
  const canon = canonTag ? (canonTag.match(/href\s*=\s*["']([^"']+)["']/i) || [])[1] : undefined;
  if (!canon) {
    add({
      id: 'canonical',
      label: 'Canonical URL',
      status: 'warn',
      detail: 'No canonical link. Fine for a site reachable at one URL; risky when the same page is reachable at several hosts, such as a custom domain and a vercel.app address.',
      fix: 'Add <link rel="canonical"> pointing at the URL you want indexed.',
      guide: guide('vercel-seo'),
    });
  } else {
    let canonHost = '';
    try {
      canonHost = new URL(canon, home.finalUrl).host;
    } catch {
      /* malformed */
    }
    if (!canonHost) {
      add({ id: 'canonical', label: 'Canonical URL', status: 'fail', detail: `The canonical is malformed: "${canon}".`, fix: 'Use an absolute https URL in the canonical link.', guide: guide('vercel-seo') });
    } else if (!sameSite(canonHost, finalHost)) {
      add({
        id: 'canonical',
        label: 'Canonical URL',
        status: 'fail',
        detail: `The canonical points at ${canonHost}, not ${finalHost}. Search engines may index the other host instead. A canonical set to a preview or vercel.app URL is a common cause.`,
        fix: 'Build the canonical from your production domain, not from a deployment URL environment variable.',
        guide: guide('vercel-seo'),
      });
    } else if (canonHost !== finalHost) {
      add({ id: 'canonical', label: 'Canonical URL', status: 'warn', detail: `The canonical host is ${canonHost} but the page was served from ${finalHost}.`, fix: 'Pick www or non www and redirect the other to it.', guide: guide('vercel-seo') });
    } else {
      add({ id: 'canonical', label: 'Canonical URL', status: 'pass', detail: 'The canonical points at this host.' });
    }
  }

  // 8. robots.txt file and per bot access.
  if (robotsUnreachable) {
    add({
      id: 'robots',
      label: 'robots.txt',
      status: 'fail',
      detail: `robots.txt ${robotsRes.status ? `returned ${robotsRes.status}` : 'could not be fetched'}. Under RFC 9309, a robots.txt that is unreachable because of a server or network error means crawlers must assume everything is disallowed.`,
      fix: 'Serve robots.txt with a 200 (or a 404 if you have none). Never let it return a 5xx.',
      guide: guide('ai-crawlers-robots-txt'),
    });
  } else if (robotsRes.status === 200 && robotsIsHtml) {
    add({
      id: 'robots',
      label: 'robots.txt',
      status: 'warn',
      detail: '/robots.txt returns an HTML page, not a robots file. Single page apps often send every unknown path to index.html. Crawlers treat this as having no rules.',
      fix: 'Add a real robots.txt to the public or static folder so the host serves it before the app fallback.',
      guide: guide('react-seo'),
    });
  } else if (robotsRes.status !== 200) {
    add({
      id: 'robots',
      label: 'robots.txt',
      status: 'warn',
      detail: `No robots.txt (status ${robotsRes.status}). Crawlers treat that as permission to crawl everything, but you lose the Sitemap: line that points every engine at your URLs.`,
      fix: 'Add a robots.txt with a Sitemap: line.',
      guide: guide('ai-crawlers-robots-txt'),
    });
  } else {
    const sm = parsedRobots?.sitemaps[0];
    add({
      id: 'robots',
      label: 'robots.txt',
      status: sm ? 'pass' : 'warn',
      detail: sm ? `Present and declares a sitemap at ${sm}.` : 'Present, but declares no Sitemap: line.',
      fix: sm ? undefined : 'Add a line like "Sitemap: https://example.com/sitemap.xml".',
      guide: sm ? undefined : guide('ai-crawlers-robots-txt'),
    });
  }

  const blockedEngines = bots.filter((b) => ['Googlebot', 'Bingbot'].includes(b.token) && !b.allowed);
  const blockedAiSearch = bots.filter((b) => ['OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot'].includes(b.token) && !b.allowed);
  const blockedTraining = bots.filter((b) => b.purpose === 'training' && !b.allowed);
  if (!robotsUnreachable) {
    if (blockedEngines.length) {
      add({
        id: 'bot-access',
        label: 'Search and AI crawler access',
        status: 'fail',
        detail: `robots.txt disallows the homepage for ${blockedEngines.map((b) => b.token).join(' and ')}. That keeps the site out of those search engines, and Google's AI Overviews draw on the Google Search index.`,
        fix: 'Remove the Disallow rule that applies to these crawlers, unless blocking search engines is intentional.',
        guide: guide('ai-crawlers-robots-txt'),
      });
    } else if (blockedAiSearch.length) {
      add({
        id: 'bot-access',
        label: 'Search and AI crawler access',
        status: 'warn',
        detail: `robots.txt disallows ${blockedAiSearch.map((b) => b.token).join(', ')}. Those are the bots AI search products document for search results. If that is intentional, ignore this.`,
        fix: 'To be eligible for AI search results, allow the search bots. You can still block training bots separately.',
        guide: guide('ai-crawlers-robots-txt'),
      });
    } else {
      add({
        id: 'bot-access',
        label: 'Search and AI crawler access',
        status: 'pass',
        detail: blockedTraining.length
          ? `Search crawlers are allowed. Training crawlers blocked: ${blockedTraining.map((b) => b.token).join(', ')}.`
          : 'robots.txt allows every listed search, answer and training crawler to fetch the homepage.',
      });
    }
  }

  // 9. User agent based blocking: compare the honest fetch with the token fetch.
  let comparison: PreflightReport['comparison'] = null;
  if (comparisonRes.status || comparisonRes.error) {
    const cmpChallenge = detectChallenge(comparisonRes);
    const blockedStatus = comparisonRes.status !== 200;
    const dropped = wc >= 60 && comparisonWords < wc * 0.5;
    let note = 'Same response as the standard fetch.';
    if (blockedStatus || cmpChallenge || dropped) {
      note = cmpChallenge
        ? `Returned ${cmpChallenge}.`
        : blockedStatus
          ? `Returned ${comparisonRes.status || comparisonRes.error?.kind} instead of 200.`
          : `Returned ${comparisonWords} words instead of ${wc}.`;
      add({
        id: 'bot-blocking',
        label: 'No user agent blocking',
        status: 'warn',
        detail: `A second request with GPTBot, ClaudeBot and PerplexityBot tokens in its user agent was treated differently: ${note} A firewall or CDN rule is likely matching AI crawler names. Real crawlers verified by IP address may still be let through, which this tool cannot test.`,
        fix: 'Review firewall, bot protection and CDN AI crawler settings, and allow the crawlers you want.',
        guide: guide('ai-crawlers-robots-txt'),
      });
    } else {
      add({ id: 'bot-blocking', label: 'No user agent blocking', status: 'pass', detail: 'A labeled request carrying AI crawler tokens got the same response as the standard request.' });
    }
    comparison = { status: comparisonRes.status, words: comparisonWords, note };
  }

  // 10. Sitemap, then sample up to 3 URLs from it.
  const sitemapUrl = parsedRobots?.sitemaps[0] || `https://${finalHost}/sitemap.xml`;
  let sampleUrls: string[] = [];
  let sitemapHost = '';
  try {
    sitemapHost = new URL(sitemapUrl).host;
  } catch {
    /* ignore */
  }
  const sitemap = sitemapHost && sameSite(sitemapHost, finalHost) ? await safeFetch(sitemapUrl, { userAgent: HONEST_UA, accept: 'application/xml,text/xml,*/*;q=0.5', timeoutMs: 8_000 }) : null;
  if (!sitemap || sitemap.status !== 200) {
    add({
      id: 'sitemap',
      label: 'XML sitemap',
      status: 'fail',
      detail: sitemap
        ? `No sitemap at ${sitemapUrl} (status ${sitemap.status || sitemap.error?.kind}). A sitemap is the documented way to hand Google and Bing your full list of URLs.`
        : `The sitemap declared in robots.txt (${sitemapUrl}) is on a different host, so it was not fetched.`,
      fix: 'Publish /sitemap.xml listing every page you want indexed, declare it in robots.txt, and submit it in Search Console and Bing Webmaster Tools.',
      guide: guide('website-not-showing-up-on-google'),
    });
  } else if (!/<(urlset|sitemapindex)[\s>]/i.test(sitemap.body)) {
    add({
      id: 'sitemap',
      label: 'XML sitemap',
      status: 'fail',
      detail: `${sitemapUrl} returned 200 but is not sitemap XML${/<html/i.test(sitemap.body) ? ' (it is an HTML page, typically a single page app fallback)' : ''}.`,
      fix: 'Generate a real sitemap.xml file and make sure the host serves it before any app fallback.',
      guide: guide('react-seo'),
    });
  } else {
    let locs = [...sitemap.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => decodeEntities(m[1]));
    if (/<sitemapindex[\s>]/i.test(sitemap.body) && locs.length) {
      const child = locs.find((l) => {
        try {
          return sameSite(new URL(l).host, finalHost);
        } catch {
          return false;
        }
      });
      if (child) {
        const childRes = await safeFetch(child, { userAgent: HONEST_UA, accept: 'application/xml,text/xml,*/*;q=0.5', timeoutMs: 6_000 });
        locs = childRes.status === 200 ? [...childRes.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => decodeEntities(m[1])) : [];
      } else {
        locs = [];
      }
    }
    const onHost = locs.filter((l) => {
      try {
        return sameSite(new URL(l).host, finalHost);
      } catch {
        return false;
      }
    });
    if (locs.length && !onHost.length) {
      add({
        id: 'sitemap',
        label: 'XML sitemap',
        status: 'fail',
        detail: `The sitemap parses, but none of its URLs are on ${finalHost}. It was probably generated for another host, such as a preview URL or localhost.`,
        fix: 'Build sitemap URLs from your production domain.',
        guide: guide('vercel-seo'),
      });
    } else {
      add({ id: 'sitemap', label: 'XML sitemap', status: 'pass', detail: `Valid sitemap with ${onHost.length} URL(s) on this host.` });
    }
    const homeUrls = new Set([`https://${finalHost}/`, `https://${finalHost}`, `${origin}/`, origin]);
    const candidates = [...new Set(onHost)].filter(
      (u) => !homeUrls.has(u.replace(/^http:/, 'https:')) && !/\.(json|txt|xml|gz|pdf|jpe?g|png|gif|webp|svg|zip|mp4|csv)(\?|$)/i.test(u),
    );
    const picks = candidates.length <= 3 ? candidates : [candidates[0], candidates[Math.floor(candidates.length / 2)], candidates[candidates.length - 1]];
    sampleUrls = [...new Set(picks)];
  }

  const sampled_pages: SampledPage[] = await Promise.all(
    sampleUrls.map(async (u) => {
      const r = await safeFetch(u, { userAgent: HONEST_UA, timeoutMs: 8_000 });
      const t = visibleText(r.body);
      const note = r.error ? r.error.message : isVercelProtection(r) ? 'Behind Vercel Deployment Protection.' : detectChallenge(r) ? `Returned ${detectChallenge(r)}.` : undefined;
      return { url: u, status: r.status, words: words(t), title: extractTitle(r.body), note };
    }),
  );
  if (sampled_pages.length) {
    const thin = sampled_pages.filter((p) => p.status === 200 && p.words < 30);
    const broken = sampled_pages.filter((p) => p.status !== 200);
    if (thin.length) {
      add({
        id: 'sample-pages',
        label: 'Inner pages readable without JavaScript',
        status: 'fail',
        detail: `${thin.length} of ${sampled_pages.length} pages sampled from the sitemap had fewer than 30 words in their HTML: ${thin.map((p) => `${p.url} (${p.words})`).join(', ')}.`,
        fix: 'Server render or prerender every route, not only the homepage.',
        guide: renderingGuide(stack),
      });
    } else if (broken.length) {
      add({
        id: 'sample-pages',
        label: 'Inner pages readable without JavaScript',
        status: 'warn',
        detail: `${broken.length} of ${sampled_pages.length} sitemap URLs did not return 200: ${broken.map((p) => `${p.url} (${p.status || p.note})`).join(', ')}.`,
        fix: 'Keep only live, indexable 200 URLs in the sitemap.',
        guide: guide('crawled-currently-not-indexed'),
      });
    } else {
      add({
        id: 'sample-pages',
        label: 'Inner pages readable without JavaScript',
        status: 'pass',
        detail: `${sampled_pages.length} sitemap page(s) sampled, each with readable HTML (${sampled_pages.map((p) => p.words).join(', ')} words).`,
      });
    }
  }

  // 11. Structured data.
  const hasJsonLd = /<script[^>]+type\s*=\s*["']application\/ld\+json["']/i.test(home.body);
  add({
    id: 'structured-data',
    label: 'Structured data',
    status: hasJsonLd ? 'pass' : 'warn',
    detail: hasJsonLd ? 'JSON-LD present in the HTML.' : 'No JSON-LD in the HTML. Not required, but it states plainly what the page is.',
    fix: hasJsonLd ? undefined : 'Add JSON-LD (Organization, WebSite, or the type that matches the page) to the server HTML.',
    guide: hasJsonLd ? undefined : guide('view-page-as-googlebot'),
  });

  // 12. Page weight against Googlebot's documented 2MB HTML fetch limit.
  const headEnd = home.body.search(/<\/head>/i);
  if (home.truncated || home.bytes >= 2 * 1024 * 1024) {
    add({
      id: 'page-weight',
      label: 'HTML size within crawler limits',
      status: 'fail',
      detail: 'The homepage HTML is 2MB or more. Google documents that Googlebot crawls the first 2MB of an HTML file for Search; anything after that is not read.',
      fix: 'Stop inlining large data into the HTML and split very long pages.',
      guide: guide('view-page-as-googlebot'),
    });
  } else if (home.bytes > 1024 * 1024) {
    add({
      id: 'page-weight',
      label: 'HTML size within crawler limits',
      status: 'warn',
      detail: `The homepage HTML is ${(home.bytes / 1048576).toFixed(1)}MB, over half of Googlebot's documented 2MB limit.`,
      fix: 'Trim inlined JSON and markup, and keep the title, canonical and structured data early in the document.',
      guide: guide('view-page-as-googlebot'),
    });
  } else if (headEnd > 512 * 1024) {
    add({
      id: 'page-weight',
      label: 'HTML size within crawler limits',
      status: 'warn',
      detail: `The <head> does not close until ${(headEnd / 1024).toFixed(0)}KB into the document.`,
      fix: 'Keep title, canonical and structured data early in the document.',
      guide: guide('view-page-as-googlebot'),
    });
  } else {
    add({ id: 'page-weight', label: 'HTML size within crawler limits', status: 'pass', detail: `${Math.max(1, Math.round(home.bytes / 1024))}KB of HTML, well under Googlebot's documented 2MB limit.` });
  }

  return finish({
    final_url: home.finalUrl,
    http_status: home.status,
    redirects,
    detected_stack: stack,
    title,
    text: homeText,
    robots_txt_status: robotsRes.status,
    bots,
    comparison,
    sampled_pages,
  });
}

export { AI_BOTS };
