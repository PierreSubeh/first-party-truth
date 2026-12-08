import GuideShell from '@/components/guide-shell';
import CodeBlock from '@/components/code-block';
import { guideMetadata, guidePath } from '@/lib/guides';

const SLUG = 'crawled-currently-not-indexed';
export const metadata = guideMetadata(SLUG);

const FAQS = [
  {
    q: 'Is Crawled, currently not indexed a penalty?',
    a: 'No. It is not a manual action and it is not listed as an error. Google fetched the page and chose not to add it to the index for now. Manual actions appear in their own report in Search Console. The status usually points to a page Google does not see as distinct or useful enough, or one it could not render properly.',
  },
  {
    q: 'How long does Discovered, currently not indexed last?',
    a: 'There is no fixed time. Google says it usually means a crawl was rescheduled to avoid overloading the site, and that after a URL is known it can take up to a few weeks to crawl some or all of a site. If a URL stays in this state for months while the rest of the site is crawled normally, weak internal linking or too many low value URLs are more likely causes than server capacity.',
  },
  {
    q: 'Should I click Request indexing for every affected URL?',
    a: 'No. Google says there is a quota for individual URL submissions and that requesting a recrawl multiple times for the same URL will not get it crawled faster. For Crawled, currently not indexed, Google says there is no need to resubmit the URL at all. Fix the cause first, then request indexing once for your most important pages.',
  },
  {
    q: 'Will IndexNow fix these statuses?',
    a: 'Not for Google. The IndexNow list of participating search engines includes Bing, Yandex, Seznam, Naver, Yep, the Internet Archive and Amazonbot, but not Google. For Google, the sitemap, internal links and URL Inspection are the documented discovery paths.',
  },
];

const SOURCES = [
  { title: 'Page indexing report, Search Console Help', url: 'https://support.google.com/webmasters/answer/7440203' },
  { title: 'URL Inspection tool, Search Console Help', url: 'https://support.google.com/webmasters/answer/9012289' },
  { title: 'Crawl Stats report, Search Console Help', url: 'https://support.google.com/webmasters/answer/9679690' },
  { title: 'Crawl budget management for large sites, Google Crawling Infrastructure', url: 'https://developers.google.com/crawling/docs/crawl-budget' },
  { title: 'Ask Google to recrawl your URLs, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl' },
  { title: 'How HTTP status codes affect Google crawlers', url: 'https://developers.google.com/crawling/docs/troubleshooting/http-status-codes' },
  { title: 'How to specify a canonical URL, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls' },
  { title: 'Creating helpful, reliable, people first content, Google Search Central', url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content' },
  { title: 'Understand the JavaScript SEO basics, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics' },
  { title: 'How Google Search works, Google Search Central', url: 'https://developers.google.com/search/docs/fundamentals/how-search-works' },
  { title: 'IndexNow participating search engines', url: 'https://www.indexnow.org/searchengines.json' },
];

export default function Page() {
  return (
    <GuideShell
      slug={SLUG}
      minutes={8}
      faqs={FAQS}
      sources={SOURCES}
      answer="Discovered, currently not indexed means Google knows the URL but has not crawled it yet; Google says it usually rescheduled the crawl to avoid overloading your site. Crawled, currently not indexed means Google fetched the page and decided not to index it for now. The first is a crawling problem, fixed with capacity, fewer junk URLs and better internal links. The second is an indexing decision, fixed by making the page render, stand alone and be worth indexing."
    >
      <h2>Two statuses, two different problems</h2>
      <p>
        Both statuses sit in the Not indexed section of the Page indexing report, and both look like Google is ignoring
        you. They happen at different stages of the pipeline, so the fixes do not overlap much.
      </p>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Status</th>
              <th>What Google did</th>
              <th>Google's own description</th>
              <th>Where to look first</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Discovered, currently not indexed</td>
              <td>Found the URL, has not fetched it</td>
              <td>Google wanted to crawl it but expected that to overload the site, so it rescheduled. The last crawl date is empty.</td>
              <td>Crawl Stats, server response time, URL inventory, internal links</td>
            </tr>
            <tr>
              <td>Crawled, currently not indexed</td>
              <td>Fetched the page, chose not to index it</td>
              <td>It may or may not be indexed in the future, and there is no need to resubmit it.</td>
              <td>URL Inspection rendered HTML, duplication, how much unique content the page has</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        One status is about crawl scheduling. The other is about what Google found when it did crawl.
      </p>

      <h2>Step zero: inspect one affected URL</h2>
      <p>
        Pick a URL you care about from the examples table and open it in URL Inspection. Three things in that report
        answer most of the question:
      </p>
      <ol>
        <li>
          <strong>The crawl date.</strong> Empty means Google never fetched it. That matches Discovered. A date means it
          was fetched, so the problem is what it saw.
        </li>
        <li>
          <strong>The Google selected canonical.</strong> If Google picked a different URL as canonical, your page is
          being treated as a duplicate of that one, whatever the status label says.
        </li>
        <li>
          <strong>Test live URL, then View tested page.</strong> This shows the rendered HTML and a screenshot. If the
          screenshot is a spinner or the HTML has no body text, Google saw an empty page.
        </li>
      </ol>
      <p>
        You can also check the raw response yourself. This shows the status code, any <code>X-Robots-Tag</code> header,
        and a rough count of words in the HTML before JavaScript runs:
      </p>
      <CodeBlock
        label="Terminal"
        code={`URL=https://example.com/some-page\ncurl -sI "$URL" | grep -iE '^HTTP|x-robots-tag|location'\ncurl -s "$URL" | sed -e 's/<script[^>]*>.*<\\/script>//g' -e 's/<[^>]*>/ /g' | wc -w`}
      />
      <p>
        On sites built as single page apps, a page that returns a few dozen words in raw HTML and relies on JavaScript
        for the rest is the first thing to rule out. Google does render JavaScript, but it queues pages for rendering and
        indexes what the rendered HTML contains. If the rendered HTML is thin, Google is judging a thin page.
      </p>

      <h2>Fixing Discovered, currently not indexed</h2>
      <h3>1. Rule out a capacity problem</h3>
      <p>
        Open Settings, then Crawl stats. Look at host status, average response time and the breakdown of responses.
        Google documents that 5xx and 429 responses make its crawlers temporarily slow down. A slow or error prone server
        tells Google to back off, and the URLs it has not reached yet wait in the Discovered state.
      </p>
      <p>
        Serverless apps with cold starts, free tier hosts that sleep, and rate limits or bot protection that throttle
        Googlebot all show up here. Fix those before anything else.
      </p>
      <h3>2. Shrink the pile of URLs Google has to consider</h3>
      <p>
        Google's crawl budget guide lists a large share of URLs in Discovered, currently not indexed as one sign that a
        site needs crawl budget attention. The usual cause is URL sprawl: filter and sort parameters, calendar pages that
        go on forever, session IDs, tag pages with one post each, and the same page at several URLs.
      </p>
      <ul>
        <li>Remove junk URLs from the sitemap. The sitemap should list only canonical, indexable 200 pages.</li>
        <li>Stop linking to parameter variants from crawlable navigation, or point them at one canonical URL.</li>
        <li>Return a real 404 or 410 for pages that no longer exist instead of a soft 404 that says not found with a 200.</li>
      </ul>
      <h3>3. Link to the page from pages Google already crawls</h3>
      <p>
        A URL that only appears in a sitemap, with no internal links, sends a weak signal. Link to new pages from your
        homepage, a hub page or related articles, using real <code>&lt;a href&gt;</code> links in the server HTML.
        Navigation that only exists in JavaScript click handlers does not count as a link to a crawler.
      </p>
      <h3>4. Accept that small new sites wait</h3>
      <p>
        Google's own help for missing pages says it can take time for Google to find and crawl new sites, and up to a few
        weeks to crawl a site once the URLs are known. If your site is a few weeks old, has a handful of pages and a clean
        Crawl Stats report, the honest fix is time plus a few links from other sites.
      </p>

      <h2>Fixing Crawled, currently not indexed</h2>
      <h3>1. Make sure Google saw the content</h3>
      <p>
        Use View tested page in URL Inspection. If the rendered HTML is missing the main text, fix rendering first: server
        render or prerender the route so the words arrive in the first response. The{' '}
        <a href={guidePath('react-seo')}>React SEO guide</a> and the{' '}
        <a href={guidePath('nextjs-page-empty-without-javascript')}>Next.js empty page guide</a> cover the common causes.
      </p>
      <h3>2. Look for duplicates Google is quietly merging</h3>
      <p>
        Pages built from one template with a city name or product variant swapped in often end up here. So do the same
        page on a <code>www</code> and non <code>www</code> host, or on a custom domain and a <code>vercel.app</code>{' '}
        address. Consolidate near duplicates into one stronger page, set a canonical that points at the version you want,
        and redirect alternate hosts.
      </p>
      <h3>3. Give the page a reason to exist</h3>
      <p>
        Google's Page indexing report says plainly that it does not guarantee every page will be indexed. Pages with a
        few sentences of generic text, auto generated summaries, or content that repeats what the site already says
        elsewhere are the typical cases. Ask whether the page answers something no other page on your site answers. If
        not, merge it or improve it. Google's helpful content questions are a useful checklist here.
      </p>
      <h3>4. Check the signals that contradict each other</h3>
      <ul>
        <li>A canonical tag pointing at a different URL than the one in your sitemap.</li>
        <li>Internal links pointing at a redirecting or parameter version of the URL.</li>
        <li>A <code>noindex</code> that was removed recently but is still in Google's last crawl.</li>
      </ul>
      <h3>5. Then ask once</h3>
      <p>
        After a real change, request indexing for the most important URLs in URL Inspection, or use Validate Fix on the
        issue in the Page indexing report. Google says there is a quota for individual URL requests and that asking
        repeatedly will not speed anything up.
      </p>

      <h2>What not to do</h2>
      <ul>
        <li>
          Do not pay for indexing. Google's How Search Works page says Google does not accept payment to crawl a site
          more often or rank it higher.
        </li>
        <li>
          Do not block the URLs in robots.txt to hide them. Google's report notes that a robots.txt block also prevents
          Google from seeing a <code>noindex</code>.
        </li>
      </ul>
      <p>
        If you are not sure whether the problem is rendering or content, start by looking at the raw HTML. The checker
        below shows exactly what a crawler without JavaScript receives, and the{' '}
        <a href={guidePath('website-not-showing-up-on-google')}>new site checklist</a> covers the blockers that stop
        pages before they ever reach these two statuses.
      </p>
    </GuideShell>
  );
}
