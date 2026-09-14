// AGENT-READY preflight: fetches a site the way AI crawlers actually do
// (no JavaScript execution) and grades whether machines can read it.
// The gate refuses sites that are not ready; the refusal is the product's
// integrity. It never promises indexing, because no API can.

const BOT_UA = 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; agent-ready preflight via firstpartytruth.vercel.app';

export interface PreflightCheck {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface PreflightReport {
  domain: string;
  fetched_as: string;
  verdict: 'ready' | 'not-ready' | 'refused';
  refusal_reason?: string;
  score: { pass: number; warn: number; fail: number };
  checks: PreflightCheck[];
  guidance: string;
}

interface Fetched {
  status: number;
  headers: Headers | null;
  body: string;
}

async function fetchAsBot(url: string): Promise<Fetched> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: { 'User-Agent': BOT_UA, Accept: 'text/html,application/xhtml+xml,application/xml,text/plain' },
      redirect: 'follow',
    });
    return { status: res.status, headers: res.headers, body: await res.text() };
  } catch {
    return { status: 0, headers: null, body: '' };
  }
}

function stripToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function runPreflight(domain: string): Promise<PreflightReport> {
  const checks: PreflightCheck[] = [];
  const add = (id: string, label: string, status: PreflightCheck['status'], detail: string) =>
    checks.push({ id, label, status, detail });

  const origin = `https://${domain}`;
  const home = await fetchAsBot(origin);

  // 1. Reachability
  if (home.status !== 200) {
    add('reachable', 'Site reachable over HTTPS', 'fail', `Homepage returned status ${home.status || 'network error'} to a crawler user agent.`);
    return {
      domain,
      fetched_as: 'non-JavaScript AI crawler (GPTBot-class)',
      verdict: 'not-ready',
      score: { pass: 0, warn: 0, fail: 1 },
      checks,
      guidance: 'The site is not reachable to crawlers at all. Fix hosting or DNS before anything else matters.',
    };
  }
  add('reachable', 'Site reachable over HTTPS', 'pass', 'Homepage returns 200 to a crawler user agent.');

  // 2. Robots headers and meta noindex
  const xRobots = home.headers?.get('x-robots-tag') || '';
  if (/noindex/i.test(xRobots)) {
    add('noindex-header', 'No noindex header', 'fail', `X-Robots-Tag contains "${xRobots}". Search engines are being told to ignore this site. Common cause: deployed on a preview URL or preview branch.`);
  } else {
    add('noindex-header', 'No noindex header', 'pass', 'No X-Robots-Tag noindex present.');
  }
  if (/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(home.body)) {
    add('noindex-meta', 'No noindex meta tag', 'fail', 'A <meta name="robots" content="noindex"> tag is present, likely left over from development.');
  } else {
    add('noindex-meta', 'No noindex meta tag', 'pass', 'No noindex meta tag found.');
  }

  // 3. The empty-shell test: what does a no-JS crawler actually see?
  const visibleText = stripToText(home.body);
  const wordCount = visibleText.split(' ').filter(Boolean).length;
  if (wordCount < 30) {
    add('no-js-content', 'Content visible without JavaScript', 'fail', `Only ${wordCount} words are readable without executing JavaScript. GPTBot, ClaudeBot, and PerplexityBot execute none: to them this site is empty. Fix: server-side rendering or prerendering.`);
  } else if (wordCount < 120) {
    add('no-js-content', 'Content visible without JavaScript', 'warn', `${wordCount} words readable without JavaScript. Thin for answer engines; consider server-rendering more of the page.`);
  } else {
    add('no-js-content', 'Content visible without JavaScript', 'pass', `${wordCount} words readable without JavaScript execution.`);
  }

  // 4. Real links vs script navigation
  const anchorCount = (home.body.match(/<a\s[^>]*href=["'](?!#|javascript:)[^"']+["']/gi) || []).length;
  const onClickCount = (home.body.match(/<(?:button|div|span)[^>]+onclick/gi) || []).length;
  if (anchorCount === 0) {
    add('anchors', 'Crawlable navigation', 'fail', 'Zero real <a href> links found on the homepage. Crawlers cannot discover any other page. Script-driven navigation (onClick handlers) is invisible to them.');
  } else if (onClickCount > anchorCount) {
    add('anchors', 'Crawlable navigation', 'warn', `${anchorCount} real link(s) vs ${onClickCount} script-driven click handlers. Navigation that only exists in onClick is invisible to crawlers.`);
  } else {
    add('anchors', 'Crawlable navigation', 'pass', `${anchorCount} crawlable <a href> link(s) found.`);
  }

  // 5. Title and description
  const titleMatch = home.body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : '';
  if (!title) add('title', 'Page title', 'fail', 'No <title> tag. Every result surface uses it.');
  else if (/vite|react app|create next app|welcome to/i.test(title)) add('title', 'Page title', 'warn', `Title is boilerplate: "${title}". Replace it with what the site actually is.`);
  else add('title', 'Page title', 'pass', `"${title.slice(0, 80)}"`);
  if (!/<meta[^>]+name=["']description["']/i.test(home.body)) {
    add('description', 'Meta description', 'warn', 'No meta description. Engines will improvise one.');
  } else {
    add('description', 'Meta description', 'pass', 'Meta description present.');
  }

  // 6. Canonical sanity, incl. the preview-URL trap
  const canonMatch = home.body.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
  if (!canonMatch) {
    add('canonical', 'Canonical URL', 'warn', 'No canonical link. Fine for a single-URL site, risky once URLs vary.');
  } else {
    const canon = canonMatch[1];
    let canonHost = '';
    try { canonHost = new URL(canon, origin).host; } catch { /* malformed */ }
    if (!canonHost) {
      add('canonical', 'Canonical URL', 'fail', `Canonical is malformed: "${canon}".`);
    } else if (canonHost !== domain && canonHost.endsWith('.vercel.app') !== domain.endsWith('.vercel.app')) {
      add('canonical', 'Canonical URL', 'fail', `Canonical points at ${canonHost}, not ${domain}. Engines may index the wrong host entirely; this is the classic preview-URL trap.`);
    } else if (canonHost !== domain) {
      add('canonical', 'Canonical URL', 'warn', `Canonical host is ${canonHost}, page host is ${domain}. Confirm which one you want indexed.`);
    } else {
      add('canonical', 'Canonical URL', 'pass', `Canonical resolves to this host.`);
    }
  }

  // 7. robots.txt
  const robots = await fetchAsBot(`${origin}/robots.txt`);
  let sitemapFromRobots: string | null = null;
  if (robots.status !== 200) {
    add('robots', 'robots.txt', 'warn', 'No robots.txt. Not fatal, but a Sitemap: line in it is the one submission channel that works for every engine.');
  } else if (/^\s*user-agent:\s*\*\s*[\r\n]+\s*disallow:\s*\/\s*$/im.test(robots.body)) {
    add('robots', 'robots.txt', 'fail', 'robots.txt disallows everything for all user agents. The site is closed to crawlers.');
  } else {
    const sm = robots.body.match(/^sitemap:\s*(\S+)/im);
    sitemapFromRobots = sm ? sm[1] : null;
    add('robots', 'robots.txt', sm ? 'pass' : 'warn', sm ? `Present, declares sitemap at ${sm[1]}.` : 'Present, but declares no Sitemap: line.');
  }

  // 8. Sitemap exists and parses
  const sitemapUrl = sitemapFromRobots || `${origin}/sitemap.xml`;
  const sitemap = await fetchAsBot(sitemapUrl);
  let sitemapUrls = 0;
  if (sitemap.status !== 200) {
    add('sitemap', 'XML sitemap', 'fail', `No sitemap at ${sitemapUrl}. Every engine's documented discovery path starts here, and no platform submits one for you.`);
  } else if (!/<(urlset|sitemapindex)[\s>]/i.test(sitemap.body)) {
    add('sitemap', 'XML sitemap', 'fail', `${sitemapUrl} exists but is not valid sitemap XML.`);
  } else {
    sitemapUrls = (sitemap.body.match(/<loc>/gi) || []).length;
    const wrongHost = sitemap.body.includes('<loc>') && !sitemap.body.includes(domain);
    if (wrongHost) {
      add('sitemap', 'XML sitemap', 'fail', `Sitemap parses but its URLs do not reference ${domain}. It was likely generated for a different (preview) host.`);
    } else {
      add('sitemap', 'XML sitemap', 'pass', `Valid, ${sitemapUrls} URL entrie(s).`);
    }
  }

  // 9. Structured data presence
  const hasJsonLd = /application\/ld\+json/i.test(home.body);
  add('structured-data', 'Structured data', hasJsonLd ? 'pass' : 'warn', hasJsonLd ? 'JSON-LD present.' : 'No JSON-LD found. Not required, but engines and answer engines use it heavily.');

  // 10. Page weight vs Googlebot's 2MB fetch cap (announced March 2026:
  // bytes past 2MB are not fetched, not rendered, not indexed).
  const pageBytes = Buffer.byteLength(home.body, 'utf8');
  const headEnd = home.body.search(/<\/head>/i);
  if (pageBytes > 2 * 1024 * 1024) {
    add('page-weight', 'Page weight under crawler byte cap', 'fail', `Homepage HTML is ${(pageBytes / 1048576).toFixed(1)}MB. Googlebot stops reading at 2MB; everything after that is invisible to it. Trim inlined data or split the page.`);
  } else if (pageBytes > 1024 * 1024) {
    add('page-weight', 'Page weight under crawler byte cap', 'warn', `Homepage HTML is ${(pageBytes / 1048576).toFixed(1)}MB, over half of Googlebot's 2MB fetch cap. Keep critical head elements early in the document.`);
  } else if (headEnd > 512 * 1024) {
    add('page-weight', 'Page weight under crawler byte cap', 'warn', `The <head> does not close until ${(headEnd / 1024).toFixed(0)}KB into the document. Keep title, canonical, and structured data early; crawlers weight early bytes.`);
  } else {
    add('page-weight', 'Page weight under crawler byte cap', 'pass', `${(pageBytes / 1024).toFixed(0)}KB homepage, head elements early. Well under Googlebot's 2MB cap.`);
  }

  // Score and verdict
  const score = {
    pass: checks.filter((c) => c.status === 'pass').length,
    warn: checks.filter((c) => c.status === 'warn').length,
    fail: checks.filter((c) => c.status === 'fail').length,
  };

  // The refusal: a site whose no-JS text is trivial has nothing for engines to
  // select. Submitting it helps nobody and can harm the domain's standing.
  const contentFail = checks.find((c) => c.id === 'no-js-content' && c.status === 'fail');
  const navFail = checks.find((c) => c.id === 'anchors' && c.status === 'fail');
  let verdict: PreflightReport['verdict'];
  let refusal_reason: string | undefined;
  let guidance: string;

  if (contentFail && navFail) {
    verdict = 'refused';
    refusal_reason =
      'To a non-JavaScript crawler this site has effectively no content and no crawlable navigation. Submitting it to search engines in this state will not produce indexing and can lower the domain standing that future submissions depend on. Fix rendering first; the gate will pass you the moment machines can read you.';
    guidance = 'Enable server-side rendering or prerendering, replace onClick navigation with real <a href> links, then run preflight again.';
  } else if (score.fail > 0) {
    verdict = 'not-ready';
    guidance = 'Fix the failed checks, then rerun. Every fail above is a specific, mechanical fix; none require an SEO consultant.';
  } else {
    verdict = 'ready';
    guidance =
      'Machine readability checks pass. Submission compresses discovery from weeks to hours; indexing itself remains a quality decision by each engine that no tool can force, and new domains typically wait weeks regardless.';
  }

  return { domain, fetched_as: 'non-JavaScript AI crawler (GPTBot-class)', verdict, refusal_reason, score, checks, guidance };
}
