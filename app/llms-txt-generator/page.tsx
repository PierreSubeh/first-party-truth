import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/site';
import { guidePath } from '@/lib/guides';
import LlmsGenerator from '@/components/llms-generator';
import JsonLd from '@/components/json-ld';
import CodeBlock from '@/components/code-block';
import CheckerCta from '@/components/checker-cta';

const TITLE = 'llms.txt Generator: Create an llms.txt File From Your Sitemap';
const DESCRIPTION =
  'Free llms.txt generator that drafts the file from your sitemap or a list of URLs, plus an honest explanation of what llms.txt does, what it does not do, and how it differs from robots.txt.';
const PATH = '/llms-txt-generator';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: TITLE, description: DESCRIPTION, url: `${SITE_URL}${PATH}`, siteName: 'First Party Truth', type: 'website' },
};

const FAQ = [
  {
    q: 'Does llms.txt help SEO or rankings?',
    a: 'No, as far as anyone has confirmed. Google\'s guide to generative AI features in Search says you do not need machine readable files, AI text files or Markdown to appear in Google Search, and that an llms.txt file will neither harm nor help your visibility or rankings because Google Search ignores it. Lovable\'s SEO documentation also says an llms.txt is not required for AI search visibility. Treat it as an optional convenience for agents, not a ranking lever.',
  },
  {
    q: 'Does ChatGPT read llms.txt?',
    a: 'OpenAI\'s crawler documentation describes GPTBot, OAI-SearchBot and ChatGPT-User and how robots.txt controls them. It does not say that any of them read llms.txt. The same is true of the crawler documentation from Anthropic, Perplexity, Google and Apple, as checked in December 2026. An agent browsing on a user\'s behalf may still open the file if it looks for one.',
  },
  {
    q: 'Where do I put llms.txt?',
    a: 'At the root of your site, so it loads at https://yourdomain.com/llms.txt, served as plain text. The llmstxt.org proposal also allows a file at a subpath such as /docs/llms.txt that covers only the pages under that path.',
  },
  {
    q: 'Should llms.txt list every page on my site?',
    a: 'No. The proposal describes a short, curated overview that fits in a model\'s context, with the details behind links. The sitemap is the complete list. Keep llms.txt to the pages that best explain what you do, and put secondary links under an Optional section.',
  },
];

export default function LlmsTxtPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'llms.txt Generator',
    url: `${SITE_URL}${PATH}`,
    description: DESCRIPTION,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: { '@id': `${SITE_URL}/#organization` },
  };

  return (
    <main>
      <JsonLd data={appJsonLd} />
      <JsonLd data={faqJsonLd} />

      <section className="institution-hero" style={{ paddingBottom: 56 }}>
        <div className="wrap">
          <span className="kicker">Free tool · Follows the llmstxt.org format · Last checked December 2026</span>
          <h1 className="display">llms.txt generator: draft the file from your sitemap</h1>
          <p className="lede">
            Enter a domain and the generator reads your sitemap, collects each page&apos;s title and description, and drafts
            an llms.txt in the proposed format. Or paste the URLs you want listed.
          </p>
          <p className="honest-note">
            Read this first. No major search or answer engine has confirmed that it reads llms.txt. Google says Google
            Search ignores the file, and the crawler documentation from OpenAI, Anthropic, Perplexity and Apple does not
            mention it. It is cheap to add and harmless, so treat it as optional: it can help coding agents and assistants
            that look for it, and nothing more is promised. If your goal is being readable to AI crawlers, the{' '}
            <a href="/ai-visibility-checker" style={{ color: 'var(--accent)' }}>
              AI visibility checker
            </a>{' '}
            will tell you more.
          </p>
        </div>
      </section>

      <section className="band tint" style={{ paddingTop: 48 }}>
        <div className="wrap">
          <LlmsGenerator />
        </div>
      </section>

      <section className="band">
        <div className="wrap-narrow spec-doc" style={{ padding: 0 }}>
          <h2 style={{ marginTop: 0 }}>What llms.txt is</h2>
          <p>
            llms.txt is a proposal, published by Jeremy Howard in September 2024 at llmstxt.org, for a Markdown file
            at <code>/llms.txt</code> that gives language models and agents a short, curated map of a site. The only
            required part is an H1 with the site or project name. After that come an optional blockquote summary, optional
            notes, and sections headed with H2 that list links in the form <code>[name](url): notes</code>. A section named
            Optional marks links an agent can skip when it is short on context.
          </p>
          <CodeBlock
            label="Format"
            code={`# Site or project name\n\n> One or two sentences that explain what this is.\n\nOptional notes in plain Markdown, no headings.\n\n## Docs\n\n- [Getting started](https://example.com/start): First steps\n- [Pricing](https://example.com/pricing)\n\n## Optional\n\n- [Changelog](https://example.com/changelog)`}
          />
          <p>
            The proposal also suggests publishing Markdown versions of pages at the same URL with <code>.md</code> added,
            and linking to those from llms.txt. This generator links to your normal HTML pages, because that is what most
            sites have.
          </p>

          <h2>llms.txt vs robots.txt</h2>
          <p>They sit next to each other at the root of a site and are often confused. They do different jobs.</p>
          <div className="table-scroll">
            <table className="data">
              <thead>
                <tr>
                  <th> </th>
                  <th>robots.txt</th>
                  <th>llms.txt</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Job</td>
                  <td>Tells crawlers which paths they may fetch</td>
                  <td>Gives agents a curated summary and reading list</td>
                </tr>
                <tr>
                  <td>Status</td>
                  <td>IETF Proposed Standard, RFC 9309</td>
                  <td>Community proposal at llmstxt.org</td>
                </tr>
                <tr>
                  <td>Format</td>
                  <td>User-agent groups with Allow and Disallow rules</td>
                  <td>Markdown: H1, summary, H2 link lists</td>
                </tr>
                <tr>
                  <td>Who documents reading it</td>
                  <td>Google, Bing, OpenAI, Anthropic, Perplexity, Apple, Common Crawl and others</td>
                  <td>No AI search crawler documentation we checked; used by coding agents and documentation tools</td>
                </tr>
                <tr>
                  <td>Controls access</td>
                  <td>Yes, for crawlers that honor it</td>
                  <td>No</td>
                </tr>
                <tr>
                  <td>Effect if missing</td>
                  <td>Crawlers assume everything is allowed</td>
                  <td>Nothing; Chrome Lighthouse marks its llms.txt audit not applicable</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            If you want AI crawlers to be able to read your site, robots.txt and your server rendered HTML are what matter.
            Build the robots.txt with the <a href="/robots-txt-ai-bots">robots.txt generator for AI bots</a>.
          </p>

          <h2>Who uses llms.txt today</h2>
          <p>
            The clearest use is software documentation. OpenAI, Anthropic and Perplexity publish llms.txt files for their
            developer docs, as do Google&apos;s Gemini API docs, and coding agents follow those files to find API references. Documentation platforms can
            generate one automatically. Chrome&apos;s Lighthouse has an llms.txt audit in its agentic browsing checks, and it
            treats a missing file as not applicable because the file is optional.
          </p>
          <p>
            For a business website, an llms.txt is cheap to publish and harmless, so add it if you like and treat it as
            optional. Just do not expect it to change what search engines index or what AI assistants say about you.
            Spend the effort first on server rendered HTML and a robots.txt that lets the crawlers you want in.
          </p>

          <h2>How to publish the file</h2>
          <p>
            Save the draft as <code>llms.txt</code> in the folder your host serves from the root. In Next.js, Vite, Astro
            and most static hosts that is the <code>public</code> folder. Check that it loads as text, not as your app
            fallback page:
          </p>
          <CodeBlock label="Terminal" code={`curl -sI https://example.com/llms.txt | grep -i content-type\n# expect: content-type: text/plain`} />
          <p>
            Single page apps that send every unknown path to <code>index.html</code> will return HTML for a missing file with
            a 200 status. The same problem breaks robots.txt and sitemap.xml, which is covered in the{' '}
            <a href={guidePath('react-seo')}>React SEO guide</a>.
          </p>

          <h2>Questions</h2>
          {FAQ.map((f) => (
            <div className="faq-item" key={f.q}>
              <h3 style={{ marginTop: 0 }}>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}

          <h2>Sources</h2>
          <ul className="source-list">
            <li>
              <a href="https://llmstxt.org/" rel="noopener">The /llms.txt file proposal, llmstxt.org</a>
            </li>
            <li>
              <a href="https://developer.chrome.com/docs/lighthouse/agentic-browsing/llms-txt" rel="noopener">Lighthouse llms.txt audit, Chrome for Developers</a>
            </li>
            <li>
              <a href="https://docs.lovable.dev/features/seo-aeo" rel="noopener">Optimize your app for SEO and AI search, Lovable documentation</a>
            </li>
            <li>
              <a href="https://developers.google.com/search/docs/appearance/ai-features" rel="noopener">Google&apos;s guide to optimizing for generative AI features on Google Search, Google Search Central</a>
            </li>
            <li>
              <a href="https://developers.openai.com/api/docs/bots" rel="noopener">Overview of OpenAI crawlers</a>
            </li>
            <li>
              <a href="https://www.rfc-editor.org/rfc/rfc9309.html" rel="noopener">RFC 9309: Robots Exclusion Protocol</a>
            </li>
          </ul>

          <CheckerCta heading="Before llms.txt: can AI crawlers read your pages at all?" />
        </div>
      </section>
    </main>
  );
}
