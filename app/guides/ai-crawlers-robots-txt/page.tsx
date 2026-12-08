import GuideShell from '@/components/guide-shell';
import CodeBlock from '@/components/code-block';
import { guideMetadata, guidePath } from '@/lib/guides';
import { AI_BOTS, OPENAI_DOCS, ANTHROPIC_DOCS, PERPLEXITY_DOCS, GOOGLE_CRAWLERS_DOCS } from '@/lib/bots';

const SLUG = 'ai-crawlers-robots-txt';
export const metadata = guideMetadata(SLUG);

const FAQS = [
  {
    q: 'How do I block ChatGPT from using my site for training but stay in ChatGPT search?',
    a: 'Disallow GPTBot and allow OAI-SearchBot. OpenAI documents them as independent: GPTBot crawls content that may be used for training, and OAI-SearchBot surfaces sites in ChatGPT search. OpenAI says changes can take about 24 hours to apply.',
  },
  {
    q: 'Does blocking Google-Extended remove me from AI Overviews?',
    a: 'No. Google says Google-Extended status is not a ranking signal and does not affect inclusion in Search, and that disallowing it lets you stay in Search, including AI Overviews and AI Mode, while limiting training and grounding in other Google AI products. To opt out of AI Overviews and AI Mode specifically, Google points to the Search generative AI control in Search Console, or nosnippet and max-snippet rules per page.',
  },
  {
    q: 'Why is an AI crawler ignoring my robots.txt?',
    a: 'Check three things. Is the request a user initiated fetcher such as ChatGPT-User or Perplexity-User, which their vendors say may not follow robots.txt? Is it really that crawler, or someone spoofing the user agent? Verify against the vendor\'s published IP ranges. And did you write a named group that does not include the rule you expected, because named groups replace the * group?',
  },
  {
    q: 'Should I block all AI crawlers?',
    a: 'That is a business decision. Blocking search crawlers such as OAI-SearchBot, Claude-SearchBot and PerplexityBot keeps your pages out of those assistants\' search answers, which removes a source of referrals. Blocking training crawlers has no documented effect on search visibility. Many sites allow search and block training.',
  },
];

const SOURCES = [
  { title: 'RFC 9309: Robots Exclusion Protocol', url: 'https://www.rfc-editor.org/rfc/rfc9309.html' },
  { title: 'How Google interprets the robots.txt specification, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt' },
  { title: 'Overview of OpenAI crawlers, OpenAI', url: OPENAI_DOCS },
  { title: 'Does Anthropic crawl data from the web, and how can site owners block the crawler?, Claude Help Center', url: ANTHROPIC_DOCS },
  { title: 'Perplexity crawlers, Perplexity documentation', url: PERPLEXITY_DOCS },
  { title: 'Google\'s common crawlers, including Google-Extended, Google Crawling Infrastructure', url: GOOGLE_CRAWLERS_DOCS },
  { title: 'Control how your content is used for generative AI at Google, Google Search Central', url: 'https://developers.google.com/search/docs/fundamentals/gen-ai-controls' },
  { title: 'About Applebot, Apple Support', url: 'https://support.apple.com/en-us/119829' },
  { title: 'Content Independence Day, Cloudflare blog (July 2025)', url: 'https://blog.cloudflare.com/content-independence-day-no-ai-crawl-without-compensation/' },
  { title: 'New options to manage AI traffic, Cloudflare changelog (July 2026)', url: 'https://developers.cloudflare.com/changelog/post/2026-07-01-ai-traffic-options/' },
  { title: 'Say it once: introducing Bot Preference Sync, Cloudflare blog (August 2026)', url: 'https://blog.cloudflare.com/bot-preference-sync' },
  { title: 'Stay discoverable in search while disallowing AI training, Cloudflare blog (September 2026)', url: 'https://blog.cloudflare.com/accountable-mixed-use-ai-crawlers' },
  { title: 'AI Crawler and Agent access policies, Cloudflare documentation', url: 'https://developers.cloudflare.com/bots/additional-configurations/block-ai-bots/' },
];

export default function Page() {
  const rows = AI_BOTS.filter((b) => b.token !== 'Googlebot' && b.token !== 'Bingbot');
  return (
    <GuideShell
      slug={SLUG}
      minutes={9}
      faqs={FAQS}
      sources={SOURCES}
      answer="Give each AI crawler its own group in robots.txt. To stay in AI search but opt out of training, allow OAI-SearchBot, Claude-SearchBot and PerplexityBot, and disallow GPTBot, ClaudeBot, CCBot, Google-Extended and Applebot-Extended. Three things catch people out: a group that names a bot replaces the * group for that bot, user initiated fetchers such as ChatGPT-User and Perplexity-User may not follow robots.txt, and Cloudflare or any firewall decides before robots.txt is ever read."
    >
      <h2>Copy ready files for the three common choices</h2>
      <h3>Allow AI search, block AI training</h3>
      <CodeBlock
        label="robots.txt"
        code={`# AI search crawlers: allowed\nUser-agent: OAI-SearchBot\nUser-agent: Claude-SearchBot\nUser-agent: PerplexityBot\nDisallow: /admin/\nAllow: /\n\n# Training crawlers and training control tokens: blocked\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: CCBot\nUser-agent: Google-Extended\nUser-agent: Applebot-Extended\nUser-agent: meta-externalagent\nDisallow: /\n\n# Everyone else, including Googlebot and Bingbot\nUser-agent: *\nDisallow: /admin/\nAllow: /\n\nSitemap: https://example.com/sitemap.xml`}
      />
      <h3>Block every documented AI crawler</h3>
      <CodeBlock
        label="robots.txt"
        code={`User-agent: GPTBot\nUser-agent: OAI-SearchBot\nUser-agent: ChatGPT-User\nUser-agent: ClaudeBot\nUser-agent: Claude-SearchBot\nUser-agent: Claude-User\nUser-agent: PerplexityBot\nUser-agent: Perplexity-User\nUser-agent: CCBot\nUser-agent: Google-Extended\nUser-agent: Applebot-Extended\nUser-agent: meta-externalagent\nUser-agent: meta-externalfetcher\nUser-agent: Bytespider\nDisallow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: https://example.com/sitemap.xml`}
      />
      <p>
        Some of these agents say they may not follow the file, as the table below shows, and this does not remove you
        from Google or Bing, which use their main crawlers for both search and AI answers.
      </p>
      <h3>Allow everything, explicitly</h3>
      <CodeBlock label="robots.txt" code={`User-agent: *\nAllow: /\n\nSitemap: https://example.com/sitemap.xml`} />
      <p>
        An empty or missing robots.txt also allows everything. The explicit version just makes your intent obvious.
        The <a href="/robots-txt-ai-bots">robots.txt generator for AI bots</a> builds any mix of these with a click per
        bot.
      </p>

      <h2>How group matching really works</h2>
      <p>
        RFC 9309, the robots.txt standard, and Google&apos;s own documentation agree on the rules that matter most:
      </p>
      <ol>
        <li>
          <strong>A crawler obeys only the group that matches it most specifically.</strong> If a group names{' '}
          <code>OAI-SearchBot</code>, that crawler ignores the <code>User-agent: *</code> group entirely, including any{' '}
          <code>Disallow: /admin/</code> you wrote there. Repeat private paths in every named group.
        </li>
        <li>
          <strong>Several User-agent lines can share one group.</strong> The rules below them apply to each named agent.
          If the same agent appears in more than one group, RFC 9309 says the rules are combined.
        </li>
        <li>
          <strong>Inside a group, the longest matching path wins.</strong> If an Allow and a Disallow match with the same
          length, the RFC says Allow should be used.
        </li>
        <li>
          <strong>Tokens match by name, not the full user agent string.</strong> Write <code>PerplexityBot</code>, not the
          whole Mozilla string.
        </li>
        <li>
          <strong>An unreachable robots.txt is not a free pass.</strong> Under RFC 9309, if the file cannot be fetched
          because of a server error, crawlers should assume everything is disallowed.
        </li>
      </ol>

      <h2>Search bots, training bots and user fetchers</h2>
      <p>
        The major AI companies now split their crawlers by job. The table paraphrases each vendor&apos;s documentation. It
        is the same data the generator and the checker on this site use.
      </p>
      <div className="table-scroll">
        <table className="data" style={{ minWidth: 720 }}>
          <thead>
            <tr>
              <th>Token</th>
              <th>Company</th>
              <th>Job</th>
              <th>robots.txt, per vendor docs</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.token}>
                <td className="mono">{b.token}</td>
                <td>{b.company}</td>
                <td>{b.purposeLabel}</td>
                <td>{b.robots}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Which agents may ignore robots.txt by design</h2>
      <p>
        User initiated fetchers visit a page because a person asked an assistant about it. Their vendors treat them more
        like a browser than a crawler:
      </p>
      <ul>
        <li>OpenAI says that because ChatGPT-User actions are initiated by a user, robots.txt rules may not apply.</li>
        <li>Perplexity says Perplexity-User generally ignores robots.txt because a user requested the fetch.</li>
        <li>Meta says meta-externalfetcher may bypass robots.txt for the same reason.</li>
        <li>Anthropic takes a different position and says Claude-User lets site owners control these requests.</li>
      </ul>
      <p>
        If you need a hard block on any of these, robots.txt is the wrong tool. Use a firewall rule, ideally matched on
        both user agent and the vendor&apos;s published IP ranges.
      </p>

      <h2>Google-Extended and Applebot-Extended are switches, not crawlers</h2>
      <p>
        Googlebot and Applebot crawl once for everything. The tokens <code>Google-Extended</code> and{' '}
        <code>Applebot-Extended</code> never appear in your logs; they are names you address in robots.txt to say whether
        content those crawlers fetched may be used for AI training. Google says Google-Extended is not a ranking signal and
        does not affect inclusion in Search, and Apple says content stays discoverable through Spotlight, Siri and Safari
        when Applebot-Extended is disallowed.
      </p>
      <p>
        A shared training signal is also arriving. Anthropic says that since October 30, 2026 it honors a &quot;no AI
        training&quot; preference based on the IETF aipref working group draft, while a robots.txt rule that names
        ClaudeBot still takes priority. Google&apos;s crawler documentation says Google intends to support the shared
        training preference signal in early 2027. Until support is broad, named groups remain the reliable method.
      </p>

      <h2>The Cloudflare settings that override your file</h2>
      <p>
        If your site is behind Cloudflare, its bot settings run before any crawler reads robots.txt. Cloudflare has changed
        its AI crawler controls several times:
      </p>
      <ul>
        <li>
          <strong>July 2025:</strong> Cloudflare announced it would block AI crawlers by default for new domains, asking
          owners to choose at signup.
        </li>
        <li>
          <strong>July 2026:</strong> it split its AI controls into Search, Agent and Training, available on every plan,
          and announced new defaults for domains onboarding from September 15, 2026.
        </li>
        <li>
          <strong>August 2026:</strong> it introduced Bot Preference Sync, which writes your Search, Agent and Training
          choices into a managed block at the top of your robots.txt.
        </li>
        <li>
          <strong>September 2026:</strong> it added a Disallow AI Training setting and designated Googlebot, Bingbot and
          Applebot as accountable mixed use crawlers. Cloudflare warns that choosing Block for Training stops those three
          from reaching your site at all, search included.
        </li>
      </ul>
      <p>
        Cloudflare&apos;s current documentation says new domains start with Allow for Search, Agents and Training, and that
        Training actions also apply to crawlers used for both search and training. Older zones may carry earlier choices.
        Open Security, then Settings, in your own dashboard and read what is actually set; that, not any summary including
        this one, decides what crawlers get.
      </p>
      <p>
        Other platforms have similar switches. Vercel&apos;s AI bots managed ruleset, for example, is off by default but can
        be set to deny. See the <a href={guidePath('vercel-seo')}>Vercel SEO checklist</a> for that and related settings.
      </p>

      <h2>Test your rules</h2>
      <ol>
        <li>
          Fetch the live file with <code>curl -s https://yourdomain.com/robots.txt</code>. Single page app hosts sometimes
          return the app&apos;s HTML here with a 200 status, which crawlers cannot parse as rules.
        </li>
        <li>For Googlebot, open the robots.txt report in Google Search Console to see the version Google fetched.</li>
        <li>
          Run the checker below. It evaluates your live robots.txt for each major search, answer and training crawler and
          compares a normal request with one carrying crawler names, to catch firewall rules.
        </li>
        <li>Allow time. OpenAI and Perplexity both say robots.txt changes can take up to about 24 hours to apply.</li>
      </ol>
      <p>
        Being allowed is only the first step. For what decides whether an assistant actually uses your pages, read{' '}
        <a href={guidePath('how-to-rank-in-chatgpt')}>what you can control in ChatGPT search</a>, and check that your pages
        carry their text without JavaScript using the{' '}
        <a href={guidePath('view-page-as-googlebot')}>methods for viewing a page as a crawler</a>.
      </p>
    </GuideShell>
  );
}
