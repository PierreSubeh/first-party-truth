import GuideShell from '@/components/guide-shell';
import CodeBlock from '@/components/code-block';
import { guideMetadata, guidePath } from '@/lib/guides';
import { OPENAI_DOCS, ANTHROPIC_DOCS, PERPLEXITY_DOCS } from '@/lib/bots';

const SLUG = 'how-to-rank-in-chatgpt';
export const metadata = guideMetadata(SLUG);

const FAQS = [
  {
    q: 'Can I submit my website to ChatGPT?',
    a: 'No. OpenAI\'s crawler documentation describes OAI-SearchBot and how robots.txt controls it, and does not describe any form, API or paid program for submitting a site to ChatGPT search. The same is true of Anthropic\'s and Perplexity\'s crawler documentation. What you can do is make sure their search crawlers are allowed and can read your pages.',
  },
  {
    q: 'How long does it take for ChatGPT to show my website?',
    a: 'OpenAI does not publish a timeline for inclusion. The one number it gives is that changes to robots.txt can take about 24 hours to reach its systems, which is about access, not about being shown. Perplexity gives the same 24 hour figure for its crawlers. Whether and when a page appears in an answer depends on the question and on what else is available.',
  },
  {
    q: 'Does blocking GPTBot remove my site from ChatGPT search?',
    a: 'No. OpenAI says GPTBot crawls content that may be used for training, and that its settings are separate from OAI-SearchBot, which surfaces sites in ChatGPT search. You can block GPTBot and allow OAI-SearchBot. Blocking OAI-SearchBot is what keeps a site out of ChatGPT search answers.',
  },
  {
    q: 'Will schema markup or llms.txt help me rank in ChatGPT?',
    a: 'OpenAI\'s crawler documentation does not mention either one. Structured data is still useful for Google rich results, and an llms.txt file is cheap to publish, but neither is a documented ChatGPT ranking factor. Treat anyone who promises otherwise with caution.',
  },
];

const SOURCES = [
  { title: 'Overview of OpenAI crawlers, OpenAI', url: OPENAI_DOCS },
  { title: 'Introducing ChatGPT search, OpenAI (October 2024)', url: 'https://openai.com/index/introducing-chatgpt-search/' },
  { title: 'Does Anthropic crawl data from the web, and how can site owners block the crawler?, Claude Help Center', url: ANTHROPIC_DOCS },
  { title: 'Perplexity crawlers, Perplexity documentation', url: PERPLEXITY_DOCS },
  { title: 'The rise of the AI crawler, Vercel (December 2024)', url: 'https://vercel.com/blog/the-rise-of-the-ai-crawler' },
  { title: 'Optimizing your website for generative AI features on Google Search, Google Search Central', url: 'https://developers.google.com/search/docs/appearance/ai-features' },
  { title: 'Spam policies for Google web search, Google Search Central', url: 'https://developers.google.com/search/docs/essentials/spam-policies' },
];

export default function Page() {
  return (
    <GuideShell
      slug={SLUG}
      minutes={8}
      faqs={FAQS}
      sources={SOURCES}
      answer="There is no form, API or paid program for submitting a website to ChatGPT, Claude or Perplexity, and no tactic guarantees that an assistant will mention you. What you control is narrower and more useful: let OAI-SearchBot and the other AI search crawlers fetch your pages, put the answer in the HTML because those crawlers do not run JavaScript, stay indexed in ordinary search engines, which OpenAI says ChatGPT search draws on, and be described accurately on the other pages that answer your customers' questions, because ChatGPT search reads and cites pages across the web, not only yours."
    >
      <h2>What ranking in ChatGPT actually means</h2>
      <p>
        ChatGPT can answer in two ways. It can answer from what the model learned in training, or it can search the web and
        answer with linked sources. Only the second is something a website can influence in weeks rather than years, and
        it is the part this guide covers.
      </p>
      <p>
        When ChatGPT searches, OpenAI says it uses its own crawler, OAI-SearchBot, and, according to its launch
        announcement, third party search providers and content from partners. There is no position one in the sense of a
        results page. An answer cites a handful of pages that the system judged useful for that particular question.
      </p>

      <h2>There is no submit button</h2>
      <p>
        Google has Search Console and Bing has Webmaster Tools. AI assistants have nothing equivalent. The crawler
        documentation from OpenAI, Anthropic and Perplexity explains how to allow or block their bots, and none of it
        describes a way to submit a site, request a crawl or pay for placement. Services that sell submission to ChatGPT
        are selling something the vendors do not offer.
      </p>

      <h2>The crawlers that matter, and which one is which</h2>
      <p>
        Each of these companies separates its search crawler from its training crawler, so you can allow one without the
        other.
      </p>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Assistant</th>
              <th>Search crawler</th>
              <th>Training crawler</th>
              <th>Fetches for a user</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>ChatGPT</td>
              <td className="mono">OAI-SearchBot</td>
              <td className="mono">GPTBot</td>
              <td className="mono">ChatGPT-User</td>
            </tr>
            <tr>
              <td>Claude</td>
              <td className="mono">Claude-SearchBot</td>
              <td className="mono">ClaudeBot</td>
              <td className="mono">Claude-User</td>
            </tr>
            <tr>
              <td>Perplexity</td>
              <td className="mono">PerplexityBot</td>
              <td>None; Perplexity says PerplexityBot is not used for training</td>
              <td className="mono">Perplexity-User</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        OpenAI says sites opted out of OAI-SearchBot will not be shown in ChatGPT search answers, though they can still
        appear as navigational links. Anthropic says disabling Claude-SearchBot may reduce your visibility in search
        results for Claude users. Perplexity recommends allowing PerplexityBot and its published IP ranges for your site to
        appear in its results.
      </p>

      <h2>What you can control, in order</h2>
      <h3>1. Let the search crawlers in</h3>
      <p>
        Check robots.txt first. A group that names a bot replaces the <code>User-agent: *</code> group for that bot, so
        a forgotten rule can block one crawler and not the others. This allows search crawlers and opts out of training:
      </p>
      <CodeBlock
        label="robots.txt"
        code={`User-agent: OAI-SearchBot\nUser-agent: Claude-SearchBot\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: https://example.com/sitemap.xml`}
      />
      <p>
        Then check the layer in front of robots.txt. A CDN, firewall or bot protection product can block these crawlers
        before they ever read the file. OpenAI and Perplexity publish IP ranges for their crawlers so you can allow them
        specifically. The <a href={guidePath('ai-crawlers-robots-txt')}>robots.txt guide for AI crawlers</a> covers
        group matching and the Cloudflare settings in detail, and the{' '}
        <a href="/robots-txt-ai-bots">robots.txt generator</a> writes the file for you.
      </p>

      <h3>2. Put the answer in the HTML</h3>
      <p>
        Vercel&apos;s December 2024 analysis of crawler traffic found that none of the major AI crawlers it studied render
        JavaScript. If your page builds its text in the browser, OAI-SearchBot collects an empty shell. Check with the{' '}
        <a href={guidePath('view-page-as-googlebot')}>methods for viewing a page without JavaScript</a>, and fix it with
        prerendering or server rendering as described in the <a href={guidePath('react-seo')}>React SEO guide</a>.
      </p>

      <h3>3. Stay indexed in ordinary search engines</h3>
      <p>
        OpenAI&apos;s announcement of ChatGPT search said it leverages third party search providers alongside its own
        systems. OpenAI has not said which providers it uses today or how results are weighted. Being properly indexed in
        the major search engines is the cheapest way to be in whatever pool those providers draw from, and it is worth
        doing for its own sake. If you are not showing up on Google at all, start with{' '}
        <a href={guidePath('website-not-showing-up-on-google')}>this checklist</a>.
      </p>

      <h3>4. Answer real questions in plain words on your own pages</h3>
      <p>
        An assistant can only cite a page that says the thing the person asked. Write the specific facts people ask
        about: what you sell, where you operate, what it costs, who it is for, how it compares, what the policies are. A
        page that states a clear answer in its first lines is easier to quote than one that hides it in a slider or a PDF.
        This raises the chance of being useful for a question. It does not guarantee being chosen.
      </p>

      <h3>5. Be accurately described on the pages that answer your category</h3>
      <p>
        For many questions, the pages ChatGPT search cites are not the business&apos;s own site but reviews, directories,
        comparison articles, forums and local news. You cannot control those pages, and buying placement on them can break
        their rules or the law where you operate. You can claim your listings, correct wrong facts, and earn coverage
        honestly. If those pages describe you accurately, an answer built from them is more likely to be accurate too.
      </p>

      <h3>6. Keep your facts consistent everywhere</h3>
      <p>
        Use the same business name, address, hours and prices on your site and your listings. When sources disagree, an
        assistant has to pick one, and it may pick the outdated one.
      </p>

      <h3>7. Measure what you can</h3>
      <p>
        Visits that arrive from chatgpt.com, perplexity.ai or claude.ai show up as referrals in most analytics tools.
        Server logs show which AI crawlers fetched which pages. Neither tells you how often you were mentioned without a
        click, and no vendor publishes that.
      </p>

      <h2>What to be skeptical of</h2>
      <ul>
        <li>
          <strong>Guaranteed rankings or mentions.</strong> No vendor documents a way to buy or force inclusion in answers.
        </li>
        <li>
          <strong>Serving AI crawlers different content from people.</strong> Google&apos;s spam policies define
          cloaking as presenting different content to users and search engines to manipulate rankings. Beyond the risk, it is a poor foundation for a source
          you want assistants to trust.
        </li>
        <li>
          <strong>Hundreds of near identical pages built for every question.</strong> Google&apos;s spam policies name
          this scaled content abuse: many pages generated mainly to manipulate rankings rather than to help people.
        </li>
        <li>
          <strong>Single files that promise visibility.</strong> No major search or answer engine has confirmed that it
          reads llms.txt. It is cheap and optional; see the <a href="/llms-txt-generator">llms.txt generator</a> for an
          honest take.
        </li>
      </ul>

      <h2>A five minute audit</h2>
      <ol>
        <li>Open <code>https://yourdomain.com/robots.txt</code> and find the group that applies to OAI-SearchBot.</li>
        <li>Run the checker below. It reads robots.txt for each major AI crawler and shows the text a fetch without JavaScript receives.</li>
        <li>Ask ChatGPT, with search on, the three questions customers most often ask before buying from you. Note which pages it cites.</li>
        <li>Fix what you can on those cited pages and on your own, then repeat in a month.</li>
      </ol>
    </GuideShell>
  );
}
