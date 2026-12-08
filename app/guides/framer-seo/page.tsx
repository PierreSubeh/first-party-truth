import GuideShell from '@/components/guide-shell';
import CodeBlock from '@/components/code-block';
import { guideMetadata, guidePath } from '@/lib/guides';

const SLUG = 'framer-seo';
export const metadata = guideMetadata(SLUG);

const FAQS = [
  {
    q: 'Is Framer good for SEO?',
    a: 'The technical basics are handled: Framer generates a sitemap and robots.txt for every published site, sets canonical tags from your connected domain, and lets you set titles, descriptions and indexing per page. Whether a Framer site ranks then depends on the same things as any site: useful text on the page, a clear domain, and links from elsewhere.',
  },
  {
    q: 'Why is my Framer page not on Google?',
    a: 'Framer\'s own troubleshooting guide points to Google Search Console, Indexing, then Pages. The usual reasons are a page with the Search engines option turned off (Excluded by noindex tag), a password protected page (401), a redirect, or Google choosing not to index a thin or duplicate page. New pages can also simply take days or longer to be crawled.',
  },
  {
    q: 'Can I edit robots.txt in Framer?',
    a: 'Framer generates one automatically. Framer says you can replace it by uploading a custom robots.txt through Static Files, on Pro and Enterprise plans. To keep a single page out of search, use the page\'s Search engines setting instead, which adds a noindex tag.',
  },
  {
    q: 'Does a Framer site need llms.txt?',
    a: 'No. Framer lets you upload one as a static file if you want it, but Google says its Search features ignore llms.txt, and no major search or answer engine has confirmed reading it.',
  },
];

const SOURCES = [
  { title: 'Troubleshooting Google indexing issues, Framer Help', url: 'https://www.framer.com/help/articles/google-is-not-indexing-my-site-what-can-i-do/' },
  { title: 'Prevent pages from being indexed by search engines, Framer Help', url: 'https://www.framer.com/help/articles/how-do-i-prevent-specific-pages-from-getting-indexed-by-search-engines/' },
  { title: 'Access your robots.txt file, Framer Help', url: 'https://www.framer.com/help/articles/how-can-i-access-the-robots-txt-file/' },
  { title: 'How to access your sitemap, Framer Help', url: 'https://www.framer.com/help/articles/how-can-i-access-the-sitemap-xml-file/' },
  { title: 'Set up a custom canonical URL, Framer Help', url: 'https://www.framer.com/help/articles/setting-up-a-custom-canonical-url-in-framer/' },
  { title: 'How to self host using a reverse proxy, Framer Help', url: 'https://www.framer.com/help/articles/how-to-self-host-using-reverse-proxy/' },
  { title: 'How to set up redirects to maintain SEO ranking, Framer Help', url: 'https://www.framer.com/help/articles/how-to-setup-redirects-to-maintain-seo-ranking/' },
  { title: 'Infinite scrolling and SEO, Framer Help', url: 'https://www.framer.com/help/articles/infinite-scrolling-and-seo/' },
  { title: 'How to connect Google Search Console to your Framer site, Framer Help', url: 'https://www.framer.com/help/articles/how-to-connect-google-search-console-to-your-framer-site/' },
  { title: 'Optimizing your website for generative AI features on Google Search, Google Search Central', url: 'https://developers.google.com/search/docs/appearance/ai-features' },
];

export default function Page() {
  return (
    <GuideShell
      slug={SLUG}
      minutes={7}
      faqs={FAQS}
      sources={SOURCES}
      answer="Framer handles the plumbing: it generates a sitemap and robots.txt for every published site, sets canonical tags from your connected domain, and gives each page its own title, description and indexing switch. What still trips Framer sites up is a page with the Search engines option turned off, password protection, a site served through a reverse proxy without a canonical URL, important text that only appears in overlays or after scrolling, and missing redirects after a move. Search Console's Pages report tells you which one applies."
    >
      <h2>What Framer does for you</h2>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Item</th>
              <th>What Framer says it does</th>
              <th>What you still decide</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Sitemap</td>
              <td>Generated at /sitemap.xml and kept up to date on publish</td>
              <td>Submitting it in Search Console</td>
            </tr>
            <tr>
              <td>robots.txt</td>
              <td>Generated for every published site</td>
              <td>Replacing it with a custom file (Pro and Enterprise)</td>
            </tr>
            <tr>
              <td>Canonical tags</td>
              <td>Built from the connected domain</td>
              <td>Setting a Canonical URL if you use a reverse proxy</td>
            </tr>
            <tr>
              <td>Indexing per page</td>
              <td>A Search engines switch that adds noindex when off</td>
              <td>Which pages should be found</td>
            </tr>
            <tr>
              <td>Redirects</td>
              <td>Rules with wildcards under Site Settings, Hosting</td>
              <td>Mapping every old URL after a migration</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        When we fetched framer.com, which is itself built in Framer, its text was in the raw HTML, unlike a default React
        single page app. Check your own site rather than taking that on trust:
      </p>
      <CodeBlock
        label="Terminal"
        code={`SITE=https://yourdomain.com\n\n# Your headline should appear in the raw HTML\ncurl -s "$SITE/" | grep -io '<h1[^>]*>[^<]*'\n\n# Look for a leftover noindex on a page you want found\ncurl -s "$SITE/about" | grep -io '<meta name="robots"[^>]*>'\n\n# The canonical should name your own domain\ncurl -s "$SITE/" | grep -io '<link rel="canonical"[^>]*>'`}
      />

      <h2>The checklist</h2>
      <h3>1. Check the Search engines option on every page that matters</h3>
      <p>
        In Page Settings, the Search engines option controls indexing. Framer says that when it is off, Framer adds{' '}
        <code>&lt;meta name=&quot;robots&quot; content=&quot;noindex&quot;&gt;</code> to the page. Pages built from a
        template, or switched off while the site was in progress, are easy to forget. Turn it on, republish, then request
        indexing in Search Console.
      </p>
      <p>
        Framer deliberately uses noindex rather than a robots.txt Disallow, and explains why: robots.txt only stops
        crawling, a blocked URL can still show up if other pages link to it, and a crawler must be able to fetch a page to
        see its noindex.
      </p>

      <h3>2. Remove password protection from public pages</h3>
      <p>
        Framer&apos;s troubleshooting table maps Blocked due to unauthorized request (401) in Search Console to a password
        protected page. If a page should be public, remove the password and republish.
      </p>

      <h3>3. Publish on your own domain, and set a canonical URL behind a proxy</h3>
      <p>
        When a domain is connected directly, Framer says it generates the correct canonical tags and you usually do not need
        to set anything. If the site is served through a reverse proxy, for example under <code>example.com/blog</code>,
        Framer cannot tell the public domain and its SEO tags may default to the project&apos;s{' '}
        <code>.framer.website</code> address. Set the Canonical URL in your site settings to the public address, then check
        the page source. Framer also warns not to proxy to a <code>*.framer.app</code> domain, because framer.app domains
        are not indexed by search engines.
      </p>

      <h3>4. Write a real title and description per page and per CMS item</h3>
      <p>
        Each page has its own title and description in Page Settings. For CMS collections, Framer lets you build them from
        fields, such as the item title, so every entry gets unique metadata instead of one repeated template line. Duplicate
        titles across many pages make it harder for search engines to tell them apart.
      </p>

      <h3>5. Keep important text out of overlays and endless scroll</h3>
      <p>
        Text inside a modal, a hover state or a tab that only renders on click may not be what a crawler reads as the page.
        Framer&apos;s own help article on infinite scrolling notes that some crawlers do not execute JavaScript, so content
        loaded as people scroll may be missed, and that Googlebot loads content within a viewport of roughly 12,000 pixels.
        Give each important item a page with its own URL and link to it.
      </p>

      <h3>6. Add redirects for every old URL after a move</h3>
      <p>
        Framer&apos;s redirects live under Site Settings, Hosting, Redirects, support wildcards and capture groups, and apply
        on publish. Two limits from Framer&apos;s documentation: redirects only cover paths within your current domain, so a
        whole domain move needs a redirect at the old domain&apos;s host, and changing a slug on the canvas or in the CMS
        does not update existing redirect rules automatically.
      </p>

      <h3>7. Connect Google Search Console and submit the sitemap</h3>
      <p>
        Framer&apos;s guide uses a URL prefix property verified with a meta tag, because you cannot upload an HTML
        verification file to a Framer site. Paste the tag into the end of the head section in your site&apos;s General
        settings, save, republish, then verify. Then submit <code>sitemap.xml</code> in the Sitemaps report.
      </p>

      <h2>Reading the Pages report on a Framer site</h2>
      <p>Framer&apos;s troubleshooting guide sorts the common Search Console reasons into expected and worth a look:</p>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Search Console reason</th>
              <th>Usual cause on Framer</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Excluded by noindex tag</td>
              <td>Search engines option turned off for that page</td>
            </tr>
            <tr>
              <td>Blocked due to unauthorized request (401)</td>
              <td>Password protected page</td>
            </tr>
            <tr>
              <td>Page with redirect</td>
              <td>A redirect rule sends the URL elsewhere</td>
            </tr>
            <tr>
              <td>Duplicate, Google chose different canonical than user</td>
              <td>Very similar pages, or a canonical pointing at another URL</td>
            </tr>
            <tr>
              <td>Discovered or Crawled, currently not indexed</td>
              <td>Not crawled yet, or crawled and judged not worth indexing for now</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        The last row is not Framer specific. The{' '}
        <a href={guidePath('crawled-currently-not-indexed')}>guide to Crawled and Discovered, currently not indexed</a>{' '}
        explains both statuses from Google&apos;s definitions, and{' '}
        <a href={guidePath('website-not-showing-up-on-google')}>why a website is not showing up on Google</a> covers new site
        delays. If you also care about AI assistants, see{' '}
        <a href={guidePath('how-to-rank-in-chatgpt')}>what you can control in ChatGPT search</a>.
      </p>
    </GuideShell>
  );
}
