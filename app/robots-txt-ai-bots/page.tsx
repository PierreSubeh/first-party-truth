import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/site';
import { AI_BOTS } from '@/lib/bots';
import { guidePath } from '@/lib/guides';
import RobotsGenerator from '@/components/robots-generator';
import JsonLd from '@/components/json-ld';
import CodeBlock from '@/components/code-block';
import CheckerCta from '@/components/checker-cta';

const TITLE = 'robots.txt for AI Bots: Generator and Full List of AI Crawler User Agents';
const DESCRIPTION =
  'Generate a robots.txt that allows or blocks GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended and other AI crawlers, with a sourced list of every AI crawler user agent and what it does.';
const PATH = '/robots-txt-ai-bots';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: TITLE, description: DESCRIPTION, url: `${SITE_URL}${PATH}`, siteName: 'First Party Truth', type: 'website' },
};

const FAQ = [
  {
    q: 'What is OAI-SearchBot?',
    a: 'OAI-SearchBot is the OpenAI crawler used to surface websites in ChatGPT search features. OpenAI says sites that disallow it will not be shown in ChatGPT search answers, though they can still appear as navigational links. It is separate from GPTBot, which crawls content that may be used for model training, so you can allow one and block the other.',
  },
  {
    q: 'What is the PerplexityBot user agent?',
    a: 'Perplexity documents the full PerplexityBot user agent as: Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot). In robots.txt you only need the token PerplexityBot. Perplexity-User is a separate agent for fetches a user asks for, and Perplexity says it generally ignores robots.txt.',
  },
  {
    q: 'Can I allow AI search but block AI training?',
    a: 'Mostly, yes. OpenAI, Anthropic and Perplexity use separate user agents for search and for training, so you can allow OAI-SearchBot, Claude-SearchBot and PerplexityBot while disallowing GPTBot and ClaudeBot. Google and Apple use control tokens instead: disallow Google-Extended or Applebot-Extended to opt out of training while Googlebot and Applebot keep crawling for search.',
  },
  {
    q: 'Does blocking Google-Extended remove my site from Google Search or AI Overviews?',
    a: 'No. Google says Google-Extended is not a ranking signal and does not affect inclusion in Google Search, so a site that disallows it stays in Search, including AI Overviews and AI Mode. To keep content out of those features, Google points to the Search generative AI control in Search Console, or nosnippet and max-snippet rules on individual pages.',
  },
  {
    q: 'Does robots.txt override Cloudflare or my firewall?',
    a: 'No. robots.txt is a request that crawlers read and choose to follow. If Cloudflare, another CDN, or a firewall blocks a crawler first, the crawler never gets to your page, whatever robots.txt says. Check both layers.',
  },
];

export default function RobotsPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'robots.txt Generator for AI Bots',
    url: `${SITE_URL}${PATH}`,
    description: DESCRIPTION,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: { '@id': `${SITE_URL}/#organization` },
  };
  const withUa = AI_BOTS.filter((b) => b.uaExample);

  return (
    <main>
      <JsonLd data={appJsonLd} />
      <JsonLd data={faqJsonLd} />

      <section className="institution-hero" style={{ paddingBottom: 56 }}>
        <div className="wrap">
          <span className="kicker">Free tool · Sourced from vendor documentation · Last checked December 2026</span>
          <h1 className="display">robots.txt for AI bots: generator and full list of AI crawler user agents</h1>
          <p className="lede">
            Pick a preset or set each bot yourself, copy the file, and read exactly what every AI crawler is for, in the
            words of the company that runs it.
          </p>
          <p className="honest-note">
            robots.txt does not override Cloudflare, your CDN or your firewall. If one of those blocks a crawler, it never
            reads this file. And some user initiated fetchers say they may not follow robots.txt at all.
          </p>
        </div>
      </section>

      <section className="band tint" style={{ paddingTop: 48 }}>
        <div className="wrap">
          <RobotsGenerator />
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <span className="section-label">Reference</span>
          <h2 className="section-title">Every AI crawler user agent, with what the vendor says it does.</h2>
          <div className="table-scroll" style={{ marginTop: 28 }}>
            <table className="data" style={{ minWidth: 880 }}>
              <thead>
                <tr>
                  <th>User agent token</th>
                  <th>Company</th>
                  <th>Purpose</th>
                  <th>What it does</th>
                  <th>robots.txt, per vendor docs</th>
                  <th>Docs</th>
                </tr>
              </thead>
              <tbody>
                {AI_BOTS.map((b) => (
                  <tr key={b.token}>
                    <td className="mono">{b.token}</td>
                    <td>{b.company}</td>
                    <td>{b.purposeLabel}</td>
                    <td>{b.description}</td>
                    <td>{b.robots}</td>
                    <td>{b.docs ? <a href={b.docs} rel="noopener">Official docs</a> : 'None found'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="stat-mono" style={{ marginTop: 12 }}>
            Scroll the table sideways on small screens. Descriptions paraphrase each vendor&apos;s page as read in December 2026.
          </p>
        </div>
      </section>

      <section className="band tint">
        <div className="wrap-narrow spec-doc" style={{ padding: 0 }}>
          <h2 style={{ marginTop: 0 }}>Full user agent strings</h2>
          <p>
            robots.txt only needs the token, but logs and firewall rules see the full string. These are the examples the
            vendors publish. Version numbers change, so match on the token, and verify real traffic against the published
            IP ranges rather than trusting the string: anyone can send it.
          </p>
          <div className="table-scroll">
            <table className="data narrow">
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Documented user agent string</th>
                </tr>
              </thead>
              <tbody>
                {withUa.map((b) => (
                  <tr key={b.token}>
                    <td className="mono">{b.token}</td>
                    <td className="mono" style={{ whiteSpace: 'normal', overflowWrap: 'anywhere', minWidth: 360 }}>
                      {b.uaExample}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>Search bots, answer fetchers and training crawlers</h2>
          <p>
            The major AI companies now split their crawlers by job. A <strong>search</strong> bot such as OAI-SearchBot,
            Claude-SearchBot or PerplexityBot builds the index their assistant searches. A <strong>user request</strong>{' '}
            fetcher such as ChatGPT-User, Claude-User or Perplexity-User visits one page because a person asked about it. A{' '}
            <strong>training</strong> crawler such as GPTBot, ClaudeBot or CCBot collects content that may end up in model
            training data.
          </p>
          <p>
            Google and Apple do it differently. Googlebot and Applebot crawl once for everything, and the tokens
            Google-Extended and Applebot-Extended are switches you set in robots.txt to say whether that content may be used
            for training. They never show up in your logs as their own crawler.
          </p>

          <h2>The rule most generated files get wrong</h2>
          <p>
            A crawler obeys only the most specific group that names it. If you write a group for OAI-SearchBot, it stops
            reading the <code>User-agent: *</code> group completely, including any <code>Disallow: /admin</code> you put
            there. That is why the generator repeats your private paths inside every named group.
          </p>
          <CodeBlock
            label="Example"
            code={`User-agent: *\nDisallow: /admin\n\n# This bot now ignores the * group above,\n# so /admin must be repeated here.\nUser-agent: OAI-SearchBot\nDisallow: /admin\nAllow: /`}
          />
          <p>
            Within a group, the longest matching path wins, and when an Allow and a Disallow match with the same length,
            Allow wins. That is how Google documents it, and it follows RFC 9309, the robots.txt standard.
          </p>

          <h2>robots.txt versus Cloudflare and firewalls</h2>
          <p>
            robots.txt is read by crawlers that choose to follow it. A CDN or firewall decides before any of that happens.
            Cloudflare has changed its AI crawler defaults more than once: in July 2025 it announced a default of blocking
            AI crawlers, in July 2026 it split its controls into Search, Agent and Training and announced new defaults for
            domains onboarding from September 15, 2026, in August 2026 it added a feature that writes your choices into
            robots.txt, and in September 2026 it changed how its Training setting treats Googlebot, Bingbot and Applebot.
            Its current documentation says new domains start with Allow for Search, Agents and Training. Settings differ
            per account and date, so check your own dashboard rather than any summary, including this one.
          </p>
          <p>
            The details, with links to Cloudflare&apos;s own posts, are in the guide{' '}
            <a href={guidePath('ai-crawlers-robots-txt')}>How to Allow or Block AI Crawlers in robots.txt</a>. To see whether
            a firewall treats AI crawler names differently on your site, run the{' '}
            <a href="/ai-visibility-checker">AI visibility checker</a>, which compares a normal request with one carrying
            crawler tokens.
          </p>

          <h2>Questions</h2>
          {FAQ.map((f) => (
            <div className="faq-item" key={f.q}>
              <h3 style={{ marginTop: 0 }}>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}

          <CheckerCta heading="Check what robots.txt actually allows on your live site." />
        </div>
      </section>
    </main>
  );
}
