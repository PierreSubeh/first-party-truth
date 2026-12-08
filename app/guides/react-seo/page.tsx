import GuideShell from '@/components/guide-shell';
import CodeBlock from '@/components/code-block';
import { guideMetadata, guidePath } from '@/lib/guides';

const SLUG = 'react-seo';
export const metadata = guideMetadata(SLUG);

const FAQS = [
  {
    q: 'Is React bad for SEO?',
    a: 'React itself is not the problem. The problem is the default way many React apps are shipped: as a single page app whose server response is an empty HTML shell. Google can render that shell, but crawlers that do not run JavaScript, including the AI crawlers in Vercel\'s analysis, receive almost nothing. React rendered on the server or prerendered at build time is as readable as any static site.',
  },
  {
    q: 'Do I need Next.js for SEO?',
    a: 'No. You need the words in the HTML response. Next.js is one way to get there. React Router in framework mode, Astro, TanStack Start and a Vite prerender script are others. The React team itself recommends starting new apps with a framework, partly for this reason.',
  },
  {
    q: 'Does Google index client rendered React apps?',
    a: 'Often, yes. Google documents that Googlebot queues pages for rendering and runs JavaScript in a headless Chromium when resources allow. It also says server rendering or prerendering is still a great idea, because not all bots can run JavaScript. Indexing a client rendered app works best when every route has a real URL, real links and content that loads without user interaction.',
  },
  {
    q: 'Is react-helmet or the React 19 title tag enough?',
    a: 'Only if the HTML is generated on the server or at build time. In a client rendered app those tags are added by JavaScript in the browser, so a crawler that does not run JavaScript still sees the title and description from the static index.html. Pair them with prerendering or server rendering.',
  },
];

const SOURCES = [
  { title: 'Understand the JavaScript SEO basics, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics' },
  { title: 'Dynamic rendering as a workaround, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/javascript/dynamic-rendering' },
  { title: 'Make your links crawlable, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/links-crawlable' },
  { title: 'The rise of the AI crawler, Vercel (December 2024)', url: 'https://vercel.com/blog/the-rise-of-the-ai-crawler' },
  { title: 'Creating a React App, react.dev', url: 'https://react.dev/learn/creating-a-react-app' },
  { title: '<title> component reference, react.dev', url: 'https://react.dev/reference/react-dom/components/title' },
  { title: 'Pre-Rendering, React Router documentation', url: 'https://reactrouter.com/how-to/pre-rendering' },
  { title: 'Server-Side Rendering and Pre-Rendering, Vite documentation', url: 'https://vite.dev/guide/ssr' },
  { title: 'Googlebot, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/googlebot' },
];

export default function Page() {
  return (
    <GuideShell
      slug={SLUG}
      minutes={9}
      faqs={FAQS}
      sources={SOURCES}
      answer="A default React app built with Vite sends every visitor the same HTML file: an empty root element and a script tag. The words only exist after that script runs. Googlebot runs it in a separate rendering step, but Vercel's analysis of crawler traffic found that GPTBot, ClaudeBot and PerplexityBot do not execute JavaScript at all. The fix is to put the text in the HTML response: prerender your routes at build time or render them on the server, give every page a real URL, and use real links."
    >
      <h2>Why a React app looks empty to crawlers</h2>
      <p>
        When you build a Vite and React app the usual way, the server sends this to everyone, whatever URL they ask for:
      </p>
      <CodeBlock
        label="What the server sends"
        code={`<!doctype html>\n<html lang="en">\n  <head>\n    <title>Vite + React</title>\n    <script type="module" src="/assets/index-a1b2c3.js"></script>\n  </head>\n  <body>\n    <div id="root"></div>\n  </body>\n</html>`}
      />
      <p>
        A browser downloads the script, runs it, and React builds the page inside <code>#root</code>. A crawler that does
        not run JavaScript stops at the empty <code>div</code>. It sees one title, no headings, no text and no links,
        for every route on the site.
      </p>

      <h2>Check your app in thirty seconds</h2>
      <p>Fetch a page the way a crawler without JavaScript does, then count the words that arrive:</p>
      <CodeBlock
        label="Terminal"
        code={`URL=https://example.com/pricing\n\n# Words in the raw HTML, with scripts removed\ncurl -s "$URL" | sed -e 's/<script[^>]*>.*<\\/script>//g' -e 's/<[^>]*>/ /g' | wc -w\n\n# Is the body just an empty mount point?\ncurl -s "$URL" | grep -o '<div id="root"></div>'`}
      />
      <p>
        If a page that shows hundreds of words in your browser returns a few dozen here, crawlers that skip JavaScript are
        reading a blank page. The <a href={guidePath('view-page-as-googlebot')}>guide to viewing a page as Googlebot</a>{' '}
        covers more ways to see the same thing, including in Chrome.
      </p>

      <h2>Does Google index React apps?</h2>
      <p>
        Yes, with a delay and some conditions. Google documents three phases for JavaScript apps: crawling, rendering and
        indexing. After the first fetch, a page waits in a render queue. Google says it may stay there for a few seconds,
        but it can take longer. Then a headless Chromium runs the JavaScript and Google indexes the rendered HTML.
      </p>
      <p>
        The same page says that server rendering or prerendering is still a great idea, because it makes sites faster
        for users and crawlers, and because not all bots can run JavaScript.
      </p>

      <h2>What AI crawlers see</h2>
      <p>
        In December 2024 Vercel published an analysis of crawler traffic across its network. It found that none of the
        major AI crawlers it studied render JavaScript. Claude&apos;s crawlers, for example, fetched JavaScript files but
        did not execute them. The exceptions were Googlebot, which Gemini relies on, and Applebot, which renders through a
        browser based crawler.
      </p>
      <p>
        In practice this means the text an OpenAI, Anthropic or Perplexity crawler collects from a client rendered React
        page is whatever is in the raw HTML. For a default Vite app, that is the title and not much else.
      </p>

      <h2>The fixes, in order of how much they change</h2>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Approach</th>
              <th>What crawlers receive</th>
              <th>Good for</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Prerender at build time</td>
              <td>Full HTML for every listed route</td>
              <td>Marketing pages, docs, blogs, anything that is the same for every visitor</td>
            </tr>
            <tr>
              <td>Server rendering with a framework</td>
              <td>Full HTML for every request</td>
              <td>Pages that change often or depend on data per request</td>
            </tr>
            <tr>
              <td>Dynamic rendering</td>
              <td>HTML rendered only for bots</td>
              <td>A stopgap. Google calls it a workaround, not a long term solution</td>
            </tr>
            <tr>
              <td>Leave it client rendered</td>
              <td>An empty shell</td>
              <td>Dashboards and app screens behind a login, which should not be indexed anyway</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>1. Prerender the routes that should be found</h3>
      <p>
        Prerendering runs your app once per route at build time and saves the result as HTML. Visitors still get a fully
        interactive React app after it loads; crawlers get the finished page immediately. If your app uses React Router,
        its framework mode can do this with one setting:
      </p>
      <CodeBlock
        label="react-router.config.ts"
        code={`import type { Config } from '@react-router/dev/config';\n\nexport default {\n  ssr: false,\n  // Prerender every static path in routes.ts.\n  // Add dynamic paths like /blog/:slug as an array or function.\n  prerender: true,\n} satisfies Config;`}
      />
      <p>
        Vite&apos;s own documentation describes the same idea for any framework: if the routes and their data are known
        ahead of time, render them to static HTML with the server rendering logic. Astro and Next.js static export are
        other routes to the same result.
      </p>

      <h3>2. Or move to a framework that renders on the server</h3>
      <p>
        The React documentation now recommends starting new apps with a framework such as Next.js or React Router, and
        notes that these frameworks can still deploy as static sites. If the app is growing, moving the public pages to
        one of them fixes this problem for good rather than patching it. If you go with Next.js, read the{' '}
        <a href={guidePath('nextjs-page-empty-without-javascript')}>Next.js empty page guide</a> as well, because the App
        Router has its own ways to end up with an empty first response.
      </p>

      <h3>3. Give every page a real URL and a real link</h3>
      <p>
        Hash routes such as <code>/#/pricing</code> are one URL as far as a crawler is concerned. Google&apos;s JavaScript
        guide says not to use fragments to load different page content and recommends the History API instead, which is
        what <code>createBrowserRouter</code> in React Router uses. Google also says it can generally only follow links
        that are <code>&lt;a&gt;</code> elements with an <code>href</code>. React Router&apos;s <code>&lt;Link&gt;</code>{' '}
        renders one. A <code>div</code> or <code>button</code> with an <code>onClick</code> that calls{' '}
        <code>navigate()</code> does not.
      </p>

      <h3>4. Set a unique title and description per route, in the HTML</h3>
      <p>
        React 19 lets any component render <code>&lt;title&gt;</code> and <code>&lt;meta&gt;</code>, and React places them
        in the document head. Libraries like react-helmet do something similar. In a client rendered app, though, these run
        in the browser, so crawlers without JavaScript keep seeing the title from <code>index.html</code>. Once the route is
        prerendered or server rendered, the same tags land in the HTML file itself.
      </p>

      <h3>5. Make robots.txt, the sitemap and missing pages return the right thing</h3>
      <ul>
        <li>
          Many single page app hosts send <code>index.html</code> for any unknown path. If <code>robots.txt</code> or{' '}
          <code>sitemap.xml</code> does not exist as a real file, crawlers get your app shell with a 200 status instead. Put
          both in the <code>public</code> folder and check they load as text and XML.
        </li>
        <li>
          The same fallback turns every mistyped URL into a 200 page. Google&apos;s JavaScript guide calls this a soft 404
          risk and suggests either redirecting to a URL that returns a real 404 or adding a <code>noindex</code> to error
          pages.
        </li>
      </ul>

      <h3>6. Treat dynamic rendering as a stopgap</h3>
      <p>
        Some hosts and services detect crawlers by user agent and send them a rendered copy. Google documents this as
        dynamic rendering and describes it as a workaround. It also means testing tools that are not on the allow list
        see something different from real crawlers, which makes problems harder to spot. Prerendering gives every visitor
        the same HTML.
      </p>

      <h2>A prompt for Replit Agent, Bolt, Cursor or Claude Code</h2>
      <p>
        If an agent built the app, it can usually make these changes. Paste this, adjusted to your routes, and review the
        diff before you publish:
      </p>
      <CodeBlock
        label="Prompt"
        code={`This React app is a client rendered single page app, so crawlers that do not run JavaScript see an empty <div id="root">. Please:\n\n1. Prerender every public route (/, /pricing, /about, /blog and each /blog/:slug) to static HTML at build time, or move these routes to server rendering. Keep the app interactive after load.\n2. Use path based routing (createBrowserRouter or equivalent), never hash routes like /#/pricing.\n3. Make every navigation item a real <a href> link (React Router <Link> is fine). No onClick navigation on divs or buttons.\n4. Give each route its own <title>, meta description and canonical URL in the generated HTML.\n5. Add public/robots.txt and a generated public/sitemap.xml that list only real, canonical URLs on the production domain.\n6. Make unknown URLs return a 404 status, not the app shell with 200.\n\nWhen done, show me the output of: curl -s https://<my-domain>/pricing | grep -c "<h1"`}
      />

      <h2>Confirm the fix</h2>
      <ol>
        <li>Rerun the curl word count on two or three routes. The text you see in the browser should now be in the output.</li>
        <li>
          In Google Search Console, run URL Inspection, then Test live URL, then View tested page, and compare the HTML tab
          with what you expect.
        </li>
        <li>
          Run the checker below on your domain. It reads the homepage and up to three sitemap pages without JavaScript and
          reports how many words and links each one carries.
        </li>
      </ol>
      <p>
        If pages render correctly but still are not indexed, the cause is elsewhere. Start with the{' '}
        <a href={guidePath('crawled-currently-not-indexed')}>guide to Crawled and Discovered, currently not indexed</a>. If
        the app was built in Lovable, the <a href={guidePath('lovable-seo')}>Lovable SEO guide</a> covers what that
        platform does for you.
      </p>
    </GuideShell>
  );
}
