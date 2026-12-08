import GuideShell from '@/components/guide-shell';
import CodeBlock from '@/components/code-block';
import { guideMetadata, guidePath } from '@/lib/guides';

const SLUG = 'website-not-showing-up-on-google';
export const metadata = guideMetadata(SLUG);

const FAQS = [
  {
    q: 'How long does it take a new website to show up on Google?',
    a: 'Google says it can take a few weeks for it to notice a new site, and that crawling a URL after you ask can take anywhere from a few days to a few weeks. Indexing is never instant and is not guaranteed. A site with no links from other sites usually takes longer to be found.',
  },
  {
    q: 'How do I check if my website is indexed on Google?',
    a: 'Search for site:yourdomain.com for a rough view, but Google notes that the site: operator does not necessarily return every indexed URL. For a definite answer about one page, verify the site in Google Search Console and use URL Inspection, which reports whether that URL is on Google.',
  },
  {
    q: 'Do I have to pay or submit my site to appear on Google?',
    a: 'No. Google says it finds most sites automatically and does not accept payment to crawl a site more often or rank it higher. Submitting a sitemap in Search Console helps Google find your URLs, but it is free and optional.',
  },
  {
    q: 'My site shows up when I search the exact domain but not for my business name. Why?',
    a: 'Being indexed and ranking are different. A new site with little content and no links from elsewhere can be indexed yet rank below established pages for any word other than its own domain. That part depends on content, links and competition, not a technical fix.',
  },
];

const SOURCES = [
  { title: 'Get your website on Google, Google Search Central', url: 'https://developers.google.com/search/docs/fundamentals/get-on-google' },
  { title: 'site: search operator, Google Search Central', url: 'https://developers.google.com/search/docs/monitor-debug/search-operators/all-search-site' },
  { title: 'URL Inspection tool, Search Console Help', url: 'https://support.google.com/webmasters/answer/9012289' },
  { title: 'Page indexing report, Search Console Help', url: 'https://support.google.com/webmasters/answer/7440203' },
  { title: 'Verify your site ownership, Search Console Help', url: 'https://support.google.com/webmasters/answer/9008080' },
  { title: 'Sitemaps report, Search Console Help', url: 'https://support.google.com/webmasters/answer/7451001' },
  { title: 'Block Search indexing with noindex, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/block-indexing' },
  { title: 'Manual actions report, Search Console Help', url: 'https://support.google.com/webmasters/answer/9044175' },
  { title: 'How Google Search works, Google Search Central', url: 'https://developers.google.com/search/docs/fundamentals/how-search-works' },
  { title: 'Ask Google to recrawl your URLs, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl' },
  { title: 'Google Search Essentials', url: 'https://developers.google.com/search/docs/essentials' },
];

export default function Page() {
  return (
    <GuideShell
      slug={SLUG}
      minutes={8}
      faqs={FAQS}
      sources={SOURCES}
      answer="Most new sites that do not show up on Google fall into one of five cases: Google has not found the site yet, something tells Google to stay out (noindex, robots.txt, a login or firewall), Google cannot read the content, the site is indexed under a different host than the one you search, or Google has chosen not to index thin or duplicate pages. URL Inspection in Search Console tells you which case you are in."
    >
      <h2>First, find out what Google actually has</h2>
      <p>
        Search for <code>site:yourdomain.com</code>. If you see pages, Google has indexed at least part of the site and
        your problem is ranking or specific pages. If you see nothing, keep going, but do not treat it as proof: Google
        says the site: operator does not necessarily return every indexed URL.
      </p>
      <p>
        The reliable check is Google Search Console. Add a Domain property, verify it with a DNS record, and paste your
        homepage URL into URL Inspection. It answers three questions directly: is the URL on Google, when was it last
        crawled, and if it is not indexed, why.
      </p>

      <h2>The checklist, in the order that saves the most time</h2>
      <h3>1. Is anything telling Google to stay out?</h3>
      <p>These are the blockers that stop a site completely, and they are all visible from a terminal:</p>
      <CodeBlock
        label="Terminal"
        code={`SITE=https://example.com\n\n# Status code and indexing header (look for 200 and no noindex)\ncurl -sI "$SITE/" | grep -iE '^HTTP|x-robots-tag'\n\n# A robots meta tag left over from development\ncurl -s "$SITE/" | grep -io '<meta[^>]*robots[^>]*>'\n\n# robots.txt rules for Googlebot and everyone else\ncurl -s "$SITE/robots.txt"`}
      />
      <ul>
        <li>
          <strong>noindex.</strong> A <code>&lt;meta name=&quot;robots&quot; content=&quot;noindex&quot;&gt;</code> tag or an{' '}
          <code>X-Robots-Tag: noindex</code> header keeps pages out of the index. Site builders often add one while a
          site is in draft, and some hosts add it to preview deployments.
        </li>
        <li>
          <strong>robots.txt.</strong> A <code>Disallow: /</code> in the group that applies to Googlebot blocks crawling.
          Remember that a group naming Googlebot replaces the <code>User-agent: *</code> group for Googlebot.
        </li>
        <li>
          <strong>A login or password.</strong> Google's Get your website on Google page lists a login page as one of the
          most common reasons it gets an error crawling a site. Search Console reports this as Blocked due to
          unauthorized request (401). Open the site in a private window to check.
        </li>
        <li>
          <strong>A firewall or bot protection.</strong> Google's Page indexing documentation notes that protection
          systems can block Googlebot because it makes more requests than a person. Check the Crawl Stats report for
          errors and your CDN logs for blocked Googlebot requests.
        </li>
      </ul>

      <h3>2. Can Google read the content?</h3>
      <p>
        Google renders JavaScript, but it still needs to get real content out of the page. Google's own checklist warns
        that sites built on specialized technology rather than HTML can be hard to crawl, and recommends using text, not
        only images or video. In URL Inspection, run Test live URL and open View tested page. The screenshot and rendered
        HTML show what Google got.
      </p>
      <p>
        Sites generated as single page apps are the usual problem here: the server sends an empty shell and the page only
        exists after scripts run. See the <a href={guidePath('react-seo')}>React SEO guide</a> for the fixes, or the{' '}
        <a href={guidePath('lovable-seo')}>Lovable SEO guide</a> if the site was built there.
      </p>

      <h3>3. Did Google find the site at all?</h3>
      <p>
        Google discovers pages mainly by following links. Its help page lists &quot;your site isn't linked to by other
        sites&quot; and &quot;you've just launched a new site&quot; as frequent reasons for being missed. Two things help:
      </p>
      <ul>
        <li>
          Submit <code>/sitemap.xml</code> in the Sitemaps report and add a <code>Sitemap:</code> line to robots.txt.
          The sitemap should list only live, canonical pages on your production domain.
        </li>
        <li>
          Get a few genuine links: your social profiles, a business directory you actually belong to, a partner or
          supplier page. Google's spam policies prohibit buying links, so do not.
        </li>
      </ul>

      <h3>4. Are you searching for the host Google indexed?</h3>
      <p>
        A site reachable at several addresses splits its signals. Common pairs are <code>www</code> and non{' '}
        <code>www</code>, or a custom domain and the platform address such as <code>vercel.app</code>,{' '}
        <code>netlify.app</code> or <code>lovable.app</code>. Pick one, redirect the others to it with a 301, and make
        every canonical tag and sitemap URL use that host. If you verified only the platform address in Search Console,
        add the custom domain as well.
      </p>
      <p>
        Vercel users have extra traps here, including canonicals built from preview URLs. The{' '}
        <a href={guidePath('vercel-seo')}>Vercel SEO checklist</a> covers them.
      </p>

      <h3>5. Has Google looked and passed?</h3>
      <p>
        If URL Inspection says the page was crawled and not indexed, the block is gone and Google has made a quality or
        duplication call. The <a href={guidePath('crawled-currently-not-indexed')}>guide to Crawled and Discovered,
        currently not indexed</a> walks through that case.
      </p>

      <h3>6. Rare, but check: manual actions and security issues</h3>
      <p>
        Search Console has a Manual actions report and a Security issues report. A brand new site almost never has either,
        but a domain you bought secondhand might carry history. It takes ten seconds to look.
      </p>

      <h2>Symptoms and likely causes</h2>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>What you see</th>
              <th>Likely cause</th>
              <th>How to confirm</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>site: shows nothing, site is weeks old</td>
              <td>Not discovered yet, or blocked</td>
              <td>URL Inspection on the homepage</td>
            </tr>
            <tr>
              <td>URL Inspection: Excluded by noindex</td>
              <td>Meta robots tag or X-Robots-Tag header</td>
              <td>curl the headers and HTML</td>
            </tr>
            <tr>
              <td>URL Inspection: Blocked due to unauthorized request (401)</td>
              <td>Login, password or deployment protection</td>
              <td>Open the URL in a private window</td>
            </tr>
            <tr>
              <td>View tested page shows a blank screen or spinner</td>
              <td>Content depends on scripts that did not render</td>
              <td>Compare view source with the rendered page</td>
            </tr>
            <tr>
              <td>Google selected canonical is another host</td>
              <td>www or platform domain duplicates</td>
              <td>Check canonical tags and redirects</td>
            </tr>
            <tr>
              <td>Indexed, but only ranks for the exact domain</td>
              <td>New site with little content or few links</td>
              <td>Performance report queries</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>What waiting really means</h2>
      <p>
        Once the blockers are fixed, the remaining delay is real. Google says it can take a few weeks to notice a new
        site, that recrawling after a request can take days to weeks, and that indexing is not guaranteed even for pages
        that meet every requirement. Request indexing once for your homepage and a few key pages after you fix something,
        then give it time rather than resubmitting.
      </p>
      <p>
        While you wait, make the waiting worth it: make sure the pages say clearly what the business does, where, and for
        whom, in text that is in the HTML. The checker below shows exactly that text as a crawler without JavaScript
        receives it, which is also what AI search crawlers such as OpenAI&apos;s OAI-SearchBot work from.
      </p>
    </GuideShell>
  );
}
