import GuideShell from '@/components/guide-shell';
import CodeBlock from '@/components/code-block';
import { guideMetadata, guidePath } from '@/lib/guides';

const SLUG = 'lovable-seo';
export const metadata = guideMetadata(SLUG);

const FAQS = [
  {
    q: 'Is Lovable good for SEO?',
    a: 'The technical base is better than it used to be. Lovable says apps created from May 13, 2026 use server rendering, and older apps are prerendered for verified crawlers. What Lovable cannot decide for you is the content, the titles, the domain you build on and whether other sites link to you. Those still decide whether a page ranks.',
  },
  {
    q: 'Why does view source on my Lovable site show almost nothing?',
    a: 'If the app was created before May 13, 2026 (June 22, 2026 on Enterprise plans), it is probably still a React and Vite single page app. For those apps, Lovable serves prerendered HTML to verified crawlers only, so your browser, curl and most testing tools see the empty app shell. URL Inspection in Google Search Console shows what Google receives. Upgrading the project to TanStack Start gives every visitor full HTML.',
  },
  {
    q: 'Do I need an llms.txt file on Lovable?',
    a: 'No. Lovable\'s documentation says it does not require llms.txt and its review does not treat a missing file as a problem. Google says its Search features ignore llms.txt. If you already have one, Lovable keeps serving it.',
  },
  {
    q: 'Will my lovable.app address show up on Google?',
    a: 'A publicly published lovable.app address can be indexed. Lovable says branded workspace URLs, unpublished projects and projects with restricted access never appear in search, and recommends connecting a custom domain to build search presence. Once you have one, point canonical tags and the sitemap at it so the two addresses do not compete.',
  },
];

const SOURCES = [
  { title: 'Optimize your app for SEO and AI search, Lovable documentation', url: 'https://docs.lovable.dev/features/seo-aeo' },
  { title: 'Understand the JavaScript SEO basics, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics' },
  { title: 'Make your links crawlable, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/links-crawlable' },
  { title: 'How to specify a canonical URL, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls' },
  { title: 'Optimizing your website for generative AI features on Google Search, Google Search Central', url: 'https://developers.google.com/search/docs/appearance/ai-features' },
  { title: 'URL Inspection tool, Search Console Help', url: 'https://support.google.com/webmasters/answer/9012289' },
  { title: 'The rise of the AI crawler, Vercel (December 2024)', url: 'https://vercel.com/blog/the-rise-of-the-ai-crawler' },
];

export default function Page() {
  return (
    <GuideShell
      slug={SLUG}
      minutes={8}
      faqs={FAQS}
      sources={SOURCES}
      answer="Lovable says apps created from May 13, 2026 (June 22, 2026 on Enterprise plans) use TanStack Start with server rendering, so every request returns full HTML. Older React and Vite apps get prerendered HTML only when a verified crawler such as Googlebot or an AI search crawler asks. Everyone else, including your browser's view source and most testing tools, sees the empty app shell. In both cases the usual remaining problems are generic titles, a missing or broken sitemap, building on a lovable.app address instead of your own domain, and navigation that is not made of real links."
    >
      <h2>First, find out which kind of Lovable app you have</h2>
      <p>
        Lovable changed how apps are served in 2026. What crawlers receive depends on when the project was created and
        whether it has been upgraded, so start here.
      </p>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Project</th>
              <th>Verified crawlers get</th>
              <th>Your browser and testing tools get</th>
              <th>What to do</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Created from May 13, 2026 (June 22, 2026 on Enterprise), TanStack Start</td>
              <td>Server rendered HTML</td>
              <td>The same server rendered HTML</td>
              <td>Work through the checklist below</td>
            </tr>
            <tr>
              <td>Older React and Vite project</td>
              <td>Prerendered HTML, on request</td>
              <td>The empty single page app shell</td>
              <td>Consider the upgrade, then the checklist</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        A quick way to tell: fetch a page from a terminal and look for your own headline in the response.
      </p>
      <CodeBlock
        label="Terminal"
        code={`curl -s https://yourdomain.com/ | grep -io '<h1[^>]*>[^<]*'\n# Nothing back? You are seeing the app shell, not prerendered HTML.`}
      />

      <h2>Why your site looks empty in some tools and fine in others</h2>
      <p>
        For older React and Vite apps, Lovable&apos;s documentation says prerendering is only served to verified crawlers.
        It lists search engines such as Google and Bing, AI search crawlers such as those of ChatGPT, Perplexity, Claude
        and Gemini, social preview bots and verified SEO tools. Unverified bots and link checkers see the regular single
        page app.
      </p>
      <p>
        That has two consequences. First, an empty result in a generic SEO tool or in the checker on this site does not
        prove that Google sees an empty page. Second, the reverse is also true: anything that is not on Lovable&apos;s
        verified list, including smaller search engines and new AI crawlers, gets the shell. For ground truth on Google, use
        URL Inspection in Search Console and open the tested page&apos;s HTML.
      </p>

      <h2>Option one: upgrade an older project to TanStack Start</h2>
      <p>
        Lovable says you can upgrade an existing project to TanStack Start for full server rendering, that the upgrade
        runs in your existing project, and that your published site stays unchanged until you publish again. If you stay
        on React and Vite, prerendering for verified crawlers continues automatically.
      </p>
      <p>
        The upgrade is the more complete fix because every visitor, verified or not, gets the same HTML. Test the upgraded
        preview carefully before publishing, especially forms, logins and anything that reads from a database.
      </p>

      <h2>The checklist that applies to every Lovable app</h2>
      <h3>1. Replace the generic titles and descriptions</h3>
      <p>
        Lovable&apos;s documentation says new projects start with generic metadata. Give each important route its own
        title and meta description, and its own Open Graph title, description and image, so shared links do not show a
        generic preview. Duplicate titles across routes are one of the findings Lovable&apos;s own review looks for.
      </p>
      <h3>2. Make sure there is a sitemap, and that it is correct</h3>
      <p>
        Lovable creates a <code>robots.txt</code> with every new project, but not always a sitemap. The problems its review
        flags include a missing sitemap, invalid XML, placeholder routes, relative URLs and URLs on another host. The
        sitemap should list every public page with an absolute URL on your production domain, and nothing else.
      </p>
      <h3>3. Build on your own domain</h3>
      <p>
        Lovable says unpublished projects, projects with restricted website access and branded workspace URLs never appear
        in search, and recommends a custom domain to build search presence. After you connect one, make it the only
        address in canonical tags and the sitemap. Google describes a canonical tag as a strong signal about which of
        several duplicate URLs to index, so a site reachable at both <code>yourapp.lovable.app</code> and{' '}
        <code>yourdomain.com</code> should say clearly which one is primary.
      </p>
      <h3>4. Use real links for navigation</h3>
      <p>
        Google says it can generally only follow links that are <code>&lt;a&gt;</code> elements with an{' '}
        <code>href</code>. Generated interfaces sometimes navigate with buttons and click handlers. Those pages may be
        reachable for people and invisible to crawlers that discover pages by following links.
      </p>
      <h3>5. Put the important words on the page, not behind clicks</h3>
      <p>
        Text that only appears after someone opens a modal, switches a tab or scrolls a carousel may not be in the HTML a
        crawler reads. Your services, location, prices and contact details belong in plain text on a page with its own URL.
      </p>
      <h3>6. Connect Google Search Console</h3>
      <p>
        Lovable&apos;s SEO and AI tab can connect Search Console, verify the site with a tag it adds to your HTML, and
        submit your sitemap. Publish your latest changes first, because Google reads the sitemap from the live site. After
        connecting a custom domain, Lovable says to run its review again so the new domain is verified too.
      </p>
      <h3>7. Skip llms.txt unless you want one</h3>
      <p>
        Lovable does not require llms.txt and does not count a missing file against you. If you want one anyway, the{' '}
        <a href="/llms-txt-generator">llms.txt generator</a> drafts it from your sitemap.
      </p>

      <h2>A prompt to paste into Lovable</h2>
      <p>Adjust the routes and business details, then review each change before publishing:</p>
      <CodeBlock
        label="Prompt"
        code={`Please make this site easy for search engines and AI crawlers to read:\n\n1. Give every public route (/, /services, /about, /contact and each blog post) a unique <title> under 60 characters and a meta description under 160 characters that says what the page offers and where.\n2. Add matching Open Graph title, description and image per route.\n3. Generate /sitemap.xml with absolute URLs on https://yourdomain.com only. No placeholder routes, no lovable.app URLs.\n4. Set a canonical URL on every page pointing at its https://yourdomain.com address.\n5. Make every menu item and button that changes page a real <a href> link.\n6. Make sure the business name, services, service area and contact details appear as plain text on the home page, not only inside images, tabs or modals.\n\nThen run the SEO and AI search review and show me any findings that are still failing.`}
      />

      <h2>How to confirm it worked</h2>
      <ol>
        <li>
          For a server rendered app, rerun the curl command above on a few routes. Each should return its own headline and
          title.
        </li>
        <li>
          For an older app, use URL Inspection in Search Console, then Test live URL, then View tested page. That shows what
          a verified crawler receives.
        </li>
        <li>
          Run the free checker below. On a server rendered app it should report real text and links. On an older app it may
          still report a thin page, for the reason explained above; the checker says so when it detects Lovable.
        </li>
      </ol>
      <p>
        Lovable apps share most of their structure with other React apps, so the{' '}
        <a href={guidePath('react-seo')}>React SEO guide</a> is useful background. If the site is live, technically fine
        and still missing from Google, work through{' '}
        <a href={guidePath('website-not-showing-up-on-google')}>why a website is not showing up on Google</a>. For ChatGPT
        and other assistants, see <a href={guidePath('how-to-rank-in-chatgpt')}>what you can control in ChatGPT search</a>.
      </p>
    </GuideShell>
  );
}
