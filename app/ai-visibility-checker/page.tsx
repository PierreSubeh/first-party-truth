import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { SITE_URL } from '@/lib/site';
import { normalizeDomain } from '@/lib/scan';
import { clientIp } from '@/lib/limits';
import { preflightFor } from '@/lib/preflight-service';
import type { PreflightReport } from '@/lib/preflight';
import { GUIDES, guidePath } from '@/lib/guides';
import { CORE_BOTS } from '@/lib/bots';
import CheckerClient from '@/components/checker-client';
import JsonLd from '@/components/json-ld';

export const maxDuration = 60;

const TITLE = 'Free AI Visibility Checker: Can ChatGPT and AI Crawlers Read Your Site?';
const DESCRIPTION =
  `Free check of whether ChatGPT, Claude, Perplexity and Google crawlers can read your website: the exact text a fetch without JavaScript receives, robots.txt access for ${CORE_BOTS.length} bots, and a fix for every problem.`;
const PATH = '/ai-visibility-checker';

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const hasResult = typeof sp.url === 'string' && sp.url.trim().length > 0;
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: PATH },
    // Result states are shareable but never indexed; the base page is.
    robots: hasResult ? { index: false, follow: true } : undefined,
    openGraph: { title: TITLE, description: DESCRIPTION, url: `${SITE_URL}${PATH}`, siteName: 'First Party Truth', type: 'website' },
  };
}

const FAQ = [
  {
    q: 'Can ChatGPT see my website?',
    a: 'ChatGPT reaches websites through OpenAI crawlers: OAI-SearchBot for ChatGPT search and ChatGPT-User when a user asks something that needs a page. For either to use your content, robots.txt must allow them, your firewall or CDN must not block them, and the content must be in the HTML response, because Vercel\'s analysis of AI crawler traffic found that OpenAI\'s crawlers do not execute JavaScript. Being readable makes a page eligible; it does not guarantee that ChatGPT will show or cite it.',
  },
  {
    q: 'Is this the same as an AI visibility tracker?',
    a: 'No. AI visibility trackers ask AI assistants questions and record whether your brand is mentioned. This checker answers the technical question that comes first: can the crawlers behind those assistants fetch and read your pages at all. A site that fails here gives trackers little to find.',
  },
  {
    q: 'Does Googlebot run JavaScript?',
    a: 'Yes. Google documents that Googlebot queues pages for rendering and runs JavaScript in a headless Chromium once resources allow. Google\'s AI Overviews draw on the Search index, so a JavaScript heavy site can still be eligible for them. Google also notes that not all bots can run JavaScript, which is why server rendering remains the safer default.',
  },
  {
    q: 'Why does my Lovable site look empty in this check?',
    a: 'Lovable documents that apps built on its older React and Vite stack get prerendered HTML only when a verified crawler such as Googlebot or an AI search bot requests the page. This checker is not a verified crawler, so it can receive the empty app shell even when verified crawlers get full pages. Apps created from May 13, 2026 use server rendering and should show full text here. Confirm with URL Inspection in Google Search Console.',
  },
  {
    q: 'What user agent does the checker send?',
    a: 'It identifies itself honestly as FirstPartyTruth-Check with a link to this page. It does not pretend to be GPTBot. A second, labeled request adds AI crawler names to the user agent only to detect firewall rules that block those names, and the results say when the two responses differ.',
  },
  {
    q: 'Do you store or publish the domains I check?',
    a: 'No list of checked domains is stored or published. A result is kept in server memory for up to 10 minutes so repeat checks of the same domain do not hit the site again, and then it is discarded.',
  },
];

export default async function CheckerPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const rawUrl = typeof sp.url === 'string' ? sp.url.slice(0, 300) : '';
  const serverView = sp.view === 'html';

  // With JavaScript disabled, the form submits view=html and the report is rendered here on the server.
  let serverReport: PreflightReport | null = null;
  let serverError: string | null = null;
  if (rawUrl && serverView) {
    const domain = normalizeDomain(rawUrl);
    if (!domain) {
      serverError = 'Enter a bare domain, like example.com.';
    } else {
      const h = await headers();
      const outcome = await preflightFor(domain, clientIp(h));
      if (outcome.ok) serverReport = outcome.report;
      else serverError = outcome.error;
    }
  }

  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'AI Visibility Checker',
    url: `${SITE_URL}${PATH}`,
    description: DESCRIPTION,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: { '@id': `${SITE_URL}/#organization` },
  };
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };

  return (
    <main>
      <JsonLd data={appJsonLd} />
      <JsonLd data={faqJsonLd} />

      <section className="institution-hero" style={{ paddingBottom: 56 }}>
        <div className="wrap">
          <span className="kicker">Free tool · No account · Last checked December 2026</span>
          <h1 className="display">Free AI Visibility Checker: can ChatGPT and AI crawlers read your site?</h1>
          <p className="lede">
            Enter a domain. The checker fetches it the way crawlers that skip JavaScript do, shows you the exact text
            they would receive, reads robots.txt for {CORE_BOTS.length} AI and search bots, and gives every problem a plain fix.
          </p>
          <p className="honest-note">
            This checks technical readability: whether crawlers can fetch and read your pages. It does not track
            whether ChatGPT or any other assistant mentions your brand, and no tool can promise that they will.
          </p>
        </div>
      </section>

      <section className="band tint" style={{ paddingTop: 48 }}>
        <div className="wrap">
          <CheckerClient initialUrl={rawUrl} siteUrl={SITE_URL} serverReport={serverReport} serverError={serverError} />
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="two-col">
            <div>
              <span className="section-label">Definition</span>
              <h2 className="section-title">What is AI visibility?</h2>
            </div>
            <div className="spec-doc" style={{ padding: 0 }}>
              <p>
                AI visibility usually means how often AI assistants such as ChatGPT, Claude, Perplexity and Google&apos;s
                AI Overviews mention or cite a website or brand. Tools that measure it ask those assistants questions and
                count the mentions.
              </p>
              <p>
                For an assistant to read and cite your own pages, there is a mechanical requirement underneath: its
                crawler has to be allowed in, has to get a real response rather than a challenge page, and has to find
                the words in the HTML. That technical layer is what this checker measures. It is the part you fully
                control, and when it fails, your pages cannot be read however good they are.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="band tint">
        <div className="wrap">
          <span className="section-label">What it checks</span>
          <h2 className="section-title">What the checker reads, and why each one matters.</h2>
          <div className="grid-3">
            <div className="cell">
              <span className="num">01</span>
              <h3>Text without JavaScript</h3>
              <p>Words in the HTML response of the homepage and up to three sitemap pages, with the full text shown so you can read it yourself.</p>
            </div>
            <div className="cell">
              <span className="num">02</span>
              <h3>robots.txt, bot by bot</h3>
              <p>Proper group matching for GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, PerplexityBot, Googlebot, Bingbot and more.</p>
            </div>
            <div className="cell">
              <span className="num">03</span>
              <h3>Firewall and challenge pages</h3>
              <p>Cloudflare and other challenge pages, Vercel Deployment Protection 401s, and rules that treat AI crawler names differently.</p>
            </div>
            <div className="cell">
              <span className="num">04</span>
              <h3>Links and routes</h3>
              <p>Real anchor links versus click handlers, and hash routes like #/about that crawlers never see as separate pages.</p>
            </div>
            <div className="cell">
              <span className="num">05</span>
              <h3>Titles, noindex, canonicals</h3>
              <p>Builder default titles such as &quot;Lovable App&quot; or &quot;Vite + React + TS&quot;, leftover noindex tags and headers, and canonicals pointing at preview hosts.</p>
            </div>
            <div className="cell">
              <span className="num">06</span>
              <h3>Sitemap and page weight</h3>
              <p>A sitemap that parses and lists this host, structured data, and HTML size against Googlebot&apos;s documented 2MB limit.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap-narrow spec-doc" style={{ padding: 0 }}>
          <span className="section-label">Why this matters</span>
          <h2 style={{ marginTop: 0 }}>Why AI crawlers miss JavaScript sites</h2>
          <p>
            Many sites generated by AI app builders, and most plain React and Vite projects, start life as a single page
            app. The server sends an almost empty HTML file with one <code>&lt;div id=&quot;root&quot;&gt;</code>, and
            JavaScript builds the page in the browser. People never notice, because their browser runs the script.
          </p>
          <p>
            Crawlers that do not run JavaScript only get the empty file. In its December 2024 analysis of crawler traffic
            across its network, Vercel reported that the crawlers from OpenAI (GPTBot, OAI-SearchBot, ChatGPT-User),
            Anthropic, Meta, ByteDance and Perplexity did not render JavaScript. They fetched script files but did not
            execute them. Crawler behavior can change, which is why this tool tests your actual HTML instead of assuming.
          </p>
          <p>
            Google is the exception that confuses people. Googlebot does render JavaScript, in a queue, after the first
            crawl, and Google&apos;s AI Overviews use the Search index. So a JavaScript heavy site can be indexed by Google
            and still be unreadable to ChatGPT search. The fix is the same either way: put the content in the HTML the
            server sends, with server rendering, static generation or prerendering.
          </p>

          <h2>Honest limits</h2>
          <ul>
            <li>
              Requests come from this tool&apos;s servers on Vercel, not from OpenAI, Anthropic, Perplexity or Google IP
              ranges. Platforms that prerender only for verified crawlers, and CDN rules that let verified bots through,
              can serve real crawlers something different.
            </li>
            <li>
              It reads robots.txt rules for the homepage path. A rule that blocks one section of your site will not show
              up as blocked here.
            </li>
            <li>
              A passing result means the page is readable. Whether Google, ChatGPT, Claude or Perplexity indexes, cites
              or ranks it is their decision. For ground truth, use URL Inspection in Google Search Console and Bing
              Webmaster Tools.
            </li>
          </ul>

          <h2>Questions</h2>
          {FAQ.map((f) => (
            <div className="faq-item" key={f.q}>
              <h3 style={{ marginTop: 0 }}>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="band tint">
        <div className="wrap">
          <span className="section-label">Fix guides</span>
          <h2 className="section-title">Every failed check links to one of these.</h2>
          <div className="guide-list">
            {GUIDES.map((g, i) => (
              <a className="guide-card" href={guidePath(g.slug)} key={g.slug}>
                <span className="folio">No. {String(i + 1).padStart(2, '0')}</span>
                <span className="gc-title">{g.h1}</span>
                <p>{g.blurb}</p>
              </a>
            ))}
          </div>
          <div className="btn-row">
            <a className="btn" href="/robots-txt-ai-bots">
              robots.txt generator for AI bots
            </a>
            <a className="btn" href="/llms-txt-generator">
              llms.txt generator
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
