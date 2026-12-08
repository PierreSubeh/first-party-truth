import GuideShell from '@/components/guide-shell';
import CodeBlock from '@/components/code-block';
import { guideMetadata, guidePath } from '@/lib/guides';

const SLUG = 'view-page-as-googlebot';
export const metadata = guideMetadata(SLUG);

const FAQS = [
  {
    q: 'Does changing my user agent to Googlebot show me exactly what Google sees?',
    a: 'No. It shows what your server sends to a request that claims to be Googlebot. Google itself warns that the Googlebot user agent is often spoofed, and sites that verify crawlers by reverse DNS or IP address will treat your request as an ordinary visitor. It also does not run Google\'s rendering step. URL Inspection in Search Console is the only view that comes from Google.',
  },
  {
    q: 'Can I see how Google renders a page on a site I do not own?',
    a: 'Partly. The Rich Results Test works on any public URL and its code explorer shows the rendered source. URL Inspection only works for properties you have verified in Search Console.',
  },
  {
    q: 'What is the difference between View crawled page and View tested page?',
    a: 'View crawled page in URL Inspection shows the version Google stored when it last crawled the URL, including the HTML and response headers. View tested page appears after you run Test live URL and shows a fresh fetch, including a screenshot. Google notes that a screenshot is only available in the live test.',
  },
  {
    q: 'Why does view source look empty when the page looks fine in my browser?',
    a: 'View source shows the HTML the server sent. The page you see in the browser, and the Elements panel in DevTools, show the DOM after JavaScript ran. If the two differ a lot, the content is built by JavaScript, and crawlers that do not run it see the view source version.',
  },
];

const SOURCES = [
  { title: 'Googlebot, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/googlebot' },
  { title: 'Google\'s common crawlers and their user agents, Google Crawling Infrastructure', url: 'https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers' },
  { title: 'URL Inspection tool, Search Console Help', url: 'https://support.google.com/webmasters/answer/9012289' },
  { title: 'Rich Results Test, Search Console Help', url: 'https://support.google.com/webmasters/answer/7445569' },
  { title: 'Disable JavaScript, Chrome DevTools', url: 'https://developer.chrome.com/docs/devtools/javascript/disable' },
  { title: 'Override the user agent string, Chrome DevTools', url: 'https://developer.chrome.com/docs/devtools/device-mode/override-user-agent' },
  { title: 'Understand the JavaScript SEO basics, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics' },
  { title: 'The rise of the AI crawler, Vercel (December 2024)', url: 'https://vercel.com/blog/the-rise-of-the-ai-crawler' },
];

export default function Page() {
  return (
    <GuideShell
      slug={SLUG}
      minutes={8}
      faqs={FAQS}
      sources={SOURCES}
      answer="To see what a crawler that does not run JavaScript receives, fetch the page with curl or turn off JavaScript in Chrome DevTools and reload. That is what AI crawlers such as GPTBot, ClaudeBot and PerplexityBot work from. To see what Google itself rendered, use URL Inspection in Google Search Console: Test live URL, then View tested page, for the rendered HTML and a screenshot. Changing your user agent to Googlebot only shows what your server sends to that string; it does not make you Googlebot."
    >
      <h2>Two different questions</h2>
      <p>
        &quot;What does Googlebot see&quot; usually means one of two things, and the tools are different for each.
      </p>
      <ul>
        <li>
          <strong>What is in the HTML before any JavaScript runs?</strong> This is everything a crawler that skips
          JavaScript will ever read. Vercel&apos;s analysis of crawler traffic found that the major AI crawlers it studied,
          including GPTBot and ClaudeBot, do not render JavaScript. It is also Google&apos;s first look at a page.
        </li>
        <li>
          <strong>What did Google render and index?</strong> Google documents that it queues pages for rendering, runs
          the JavaScript in a headless Chromium, and indexes the rendered result. Only Google&apos;s own tools show that.
        </li>
      </ul>

      <h2>Method 1: curl, the raw response</h2>
      <p>
        curl fetches a URL and prints exactly what the server sent, with no JavaScript, no cookies and no cache. It is the
        closest thing to a crawler&apos;s first fetch you can run from your own machine.
      </p>
      <CodeBlock
        label="Terminal"
        code={`URL=https://example.com/\n\n# Status, redirects and indexing headers\ncurl -sIL "$URL" | grep -iE '^HTTP|^location|x-robots-tag'\n\n# Title, H1 and robots meta in the raw HTML\ncurl -s "$URL" | grep -ioE '<title>[^<]*|<h1[^>]*>[^<]*|<meta[^>]*robots[^>]*>'\n\n# Rough count of visible words before JavaScript\ncurl -s "$URL" | sed -e 's/<script[^>]*>.*<\\/script>//g' -e 's/<[^>]*>/ /g' | wc -w\n\n# Size of the HTML in bytes (Googlebot reads the first 2MB, uncompressed)\ncurl -s "$URL" -o /dev/null -w '%{size_download}\\n'`}
      />
      <p>
        Google&apos;s Googlebot documentation says that, when crawling for Search, Googlebot fetches the first 2MB of a
        supported file type, applied to the uncompressed data, and sends only what it downloaded for indexing. A page
        that inlines megabytes of data before its main content can lose that content.
      </p>

      <h2>Method 2: Chrome with JavaScript turned off</h2>
      <p>This shows the same raw HTML, but laid out, so you can see at a glance what is missing.</p>
      <ol>
        <li>Open the page in Chrome and open DevTools.</li>
        <li>Press Command Shift P on a Mac or Control Shift P on Windows and Linux to open the Command Menu.</li>
        <li>Type javascript, choose Disable JavaScript, and press Enter.</li>
        <li>Reload the page. JavaScript stays off in that tab while DevTools is open.</li>
      </ol>
      <p>
        A blank page, a spinner or a layout with no text means crawlers without JavaScript get nothing useful. Run Enable
        JavaScript from the same menu to turn it back on.
      </p>

      <h2>Method 3: view source versus the Elements panel</h2>
      <p>
        Right click the page and choose View Page Source, or put <code>view-source:</code> in front of the URL. That is
        the server HTML. The Elements panel in DevTools shows the live DOM after scripts ran. Search both for a sentence
        from the middle of your page. If it is in Elements but not in view source, JavaScript put it there.
      </p>

      <h2>Method 4: send a crawler user agent</h2>
      <p>
        Some sites and CDNs answer crawlers differently from people, on purpose or by accident: a firewall rule, a
        prerendering service, a bot challenge. Sending a crawler&apos;s user agent shows what your server returns to that
        string. In Chrome, open the Network conditions panel in DevTools, untick the default user agent and paste a custom
        one. From a terminal:
      </p>
      <CodeBlock
        label="Terminal"
        code={`URL=https://example.com/\n\n# Googlebot Smartphone, as documented by Google (version number varies)\ncurl -s -A "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" "$URL" | wc -c\n\n# A plain browser, for comparison\ncurl -s -A "Mozilla/5.0" "$URL" | wc -c`}
      />
      <p>
        Two caveats. Google warns that the Googlebot user agent is often spoofed and recommends verifying real Googlebot by
        reverse DNS or IP range, so well run sites may treat your request as an impostor. And a matching response proves
        only that your server does not discriminate by user agent; it does not show Google&apos;s rendering. Use this
        method to find differences, not to confirm what Google indexed.
      </p>

      <h2>Method 5: URL Inspection in Google Search Console</h2>
      <p>This is the only view that comes from Google. It needs a verified Search Console property.</p>
      <ol>
        <li>Paste the full URL into the inspection bar at the top of Search Console.</li>
        <li>
          The first result is the indexed version. Click View crawled page to see the HTML and HTTP response Google stored
          at its last crawl.
        </li>
        <li>
          Click Test live URL for a fresh fetch. When it finishes, click View tested page. The HTML tab is the rendered
          HTML, the Screenshot tab shows what Google&apos;s renderer saw, and More info lists resources that failed to load
          and JavaScript console messages.
        </li>
      </ol>
      <p>
        Google notes there is a daily limit on live tests per property, and that the live test can differ from the indexed
        version. For a site you do not own, the Rich Results Test runs a similar fetch on any public URL, lets you choose a
        smartphone or desktop crawler, and its code explorer shows the rendered source.
      </p>

      <h2>Which method answers which question</h2>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Method</th>
              <th>Runs JavaScript</th>
              <th>Comes from Google</th>
              <th>Best for</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>curl</td>
              <td>No</td>
              <td>No</td>
              <td>Status codes, headers, raw text, page size</td>
            </tr>
            <tr>
              <td>Chrome with JavaScript off</td>
              <td>No</td>
              <td>No</td>
              <td>Seeing at a glance what AI crawlers miss</td>
            </tr>
            <tr>
              <td>View source vs Elements</td>
              <td>Compares both</td>
              <td>No</td>
              <td>Finding which content JavaScript adds</td>
            </tr>
            <tr>
              <td>Crawler user agent</td>
              <td>No</td>
              <td>No</td>
              <td>Spotting firewall or prerender differences</td>
            </tr>
            <tr>
              <td>URL Inspection</td>
              <td>Yes</td>
              <td>Yes</td>
              <td>What Google crawled, rendered and indexed</td>
            </tr>
            <tr>
              <td>Rich Results Test</td>
              <td>Yes</td>
              <td>Yes</td>
              <td>Rendered source for any public URL</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>What to look for once you can see it</h2>
      <ul>
        <li>The main text of the page, not just navigation and a footer.</li>
        <li>
          Links as <code>&lt;a href</code> elements with real paths. Google says it can generally only follow those, and
          not URLs that change only after a <code>#</code>.
        </li>
        <li>A unique <code>&lt;title&gt;</code>, a meta description and a canonical link in the head.</li>
        <li>No <code>noindex</code> in a robots meta tag or an <code>X-Robots-Tag</code> header.</li>
        <li>A 200 status on real pages and a 404 on pages that do not exist.</li>
      </ul>
      <p>
        If the raw HTML is empty, the <a href={guidePath('react-seo')}>React SEO guide</a> and the{' '}
        <a href={guidePath('nextjs-page-empty-without-javascript')}>Next.js empty page guide</a> cover the fixes. If Google
        renders the page fine but still does not index it, see the{' '}
        <a href={guidePath('crawled-currently-not-indexed')}>guide to Crawled, currently not indexed</a>. The checker below
        runs the curl checks for you and reads robots.txt for each major crawler.
      </p>
    </GuideShell>
  );
}
