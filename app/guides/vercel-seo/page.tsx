import GuideShell from '@/components/guide-shell';
import CodeBlock from '@/components/code-block';
import { guideMetadata, guidePath } from '@/lib/guides';

const SLUG = 'vercel-seo';
export const metadata = guideMetadata(SLUG);

const FAQS = [
  {
    q: 'Are Vercel preview deployments indexed by Google?',
    a: 'Not by default. Vercel says it adds an X-Robots-Tag: noindex header to preview deployments and to production deployments opened through their unique deployment URL, and new projects protect previews with Vercel Authentication. The exception is a preview served from a custom domain assigned to a Git branch, such as staging.example.com, which can be indexed unless you protect it or add the header yourself.',
  },
  {
    q: 'Why does Search Console say Blocked due to unauthorized request (401) on my Vercel site?',
    a: 'Usually because Googlebot was sent to a protected URL. Either Deployment Protection covers the production domain (the All Deployments scope does), or a canonical tag, sitemap or link points at a preview or deployment URL that Standard Protection restricts. Vercel Authentication sends unauthenticated visitors to a Vercel login, which Googlebot cannot pass.',
  },
  {
    q: 'Should I block the vercel.app domain in robots.txt?',
    a: 'No. Google says not to use robots.txt for canonicalization: a blocked URL can still be indexed without its content, and Google cannot see the redirect or canonical that would point it at the real page. Redirect the vercel.app domain to your custom domain with a 308, or at least serve a canonical that points at the custom domain.',
  },
  {
    q: 'Does Vercel Attack Mode hurt SEO?',
    a: 'Vercel says known bots such as search engine crawlers are allowed through Attack Mode without a challenge, and that it does not affect search engine indexing. Vercel\'s separate AI bots managed ruleset is a different matter: it is off by default, and if you set it to deny, AI crawlers are blocked.',
  },
];

const SOURCES = [
  { title: 'Environments, including preview deployment indexing FAQ, Vercel documentation', url: 'https://vercel.com/docs/deployments/environments' },
  { title: 'Deployment Protection, Vercel documentation', url: 'https://vercel.com/docs/deployment-protection' },
  { title: 'Vercel Authentication, Vercel documentation', url: 'https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication' },
  { title: 'System environment variables, Vercel documentation', url: 'https://vercel.com/docs/environment-variables/system-environment-variables' },
  { title: 'Deploying and redirecting domains, Vercel documentation', url: 'https://vercel.com/docs/domains/working-with-domains/deploying-and-redirecting' },
  { title: 'vercel.json redirects and has conditions, Vercel documentation', url: 'https://vercel.com/docs/project-configuration/vercel-json' },
  { title: 'Attack Mode, Vercel documentation', url: 'https://vercel.com/docs/vercel-firewall/attack-challenge-mode' },
  { title: 'Bot Management, Vercel documentation', url: 'https://vercel.com/docs/bot-management' },
  { title: 'How to specify a canonical URL, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls' },
  { title: 'Page indexing report, Search Console Help', url: 'https://support.google.com/webmasters/answer/7440203' },
];

export default function Page() {
  return (
    <GuideShell
      slug={SLUG}
      minutes={8}
      faqs={FAQS}
      sources={SOURCES}
      answer="Most Vercel indexing problems come from the URL Google is sent to, not from the code. Preview and unique deployment URLs carry an X-Robots-Tag: noindex header and are protected by default, so a canonical, sitemap or link that points at one sends Googlebot to a noindex page or a Vercel login. The project's vercel.app domain and your custom domain serve the same pages and compete. And Deployment Protection set to All Deployments locks Googlebot out of production. Make one custom domain the only address in canonicals and sitemaps, redirect the others to it, and verify that domain in Search Console."
    >
      <h2>Know which Vercel URL is which</h2>
      <p>
        A single Vercel project answers on several hostnames. They are treated differently by default, and only one of
        them should be the address Google indexes.
      </p>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>URL</th>
              <th>Example</th>
              <th>Default behavior</th>
              <th>What Google should do</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Production custom domain</td>
              <td className="mono">example.com</td>
              <td>Public, no noindex header from Vercel</td>
              <td>Index this one</td>
            </tr>
            <tr>
              <td>Project production domain</td>
              <td className="mono">my-site.vercel.app</td>
              <td>Serves the same production pages</td>
              <td>Follow a redirect or canonical to the custom domain</td>
            </tr>
            <tr>
              <td>Unique deployment URL</td>
              <td className="mono">my-site-a1b2c3-team.vercel.app</td>
              <td>X-Robots-Tag: noindex; restricted under Standard Protection</td>
              <td>Never see it</td>
            </tr>
            <tr>
              <td>Preview deployment</td>
              <td className="mono">my-site-git-feature-team.vercel.app</td>
              <td>X-Robots-Tag: noindex; Vercel Authentication on new projects</td>
              <td>Never see it</td>
            </tr>
            <tr>
              <td>Custom domain on a Git branch</td>
              <td className="mono">staging.example.com</td>
              <td>No noindex header added by Vercel</td>
              <td>Never see it, so protect it or add noindex</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>The checklist</h2>
      <h3>1. Check what your production domain actually returns</h3>
      <CodeBlock
        label="Terminal"
        code={`# Expect HTTP 200 and no x-robots-tag: noindex\ncurl -sI https://example.com/ | grep -iE '^HTTP|x-robots-tag|^server|location'\n\n# The canonical should name https://example.com, not a vercel.app host\ncurl -s https://example.com/ | grep -io '<link[^>]*canonical[^>]*>'`}
      />
      <p>
        If the production domain itself sends <code>X-Robots-Tag: noindex</code>, it comes from your own code or config,
        not Vercel&apos;s preview default. Look in <code>vercel.json</code> headers, <code>next.config</code> headers,
        middleware and the robots settings in your page metadata.
      </p>

      <h3>2. Make sure Deployment Protection leaves production public</h3>
      <p>
        Vercel documents several protection scopes. Standard Protection, the recommended default, protects every domain
        except production domains. All Deployments protects every URL, including your production domain. With Vercel
        Authentication, visitors without access are sent to a Vercel login. Googlebot cannot log in, and Search Console
        reports the result as Blocked due to unauthorized request (401).
      </p>
      <p>
        Open Project Settings, then Deployment Protection, and confirm the scope. If a site must stay private, keep it
        protected and accept that it will not be indexed. Do not try to let Googlebot through a protection layer by user
        agent; the string is trivially spoofed.
      </p>

      <h3>3. Stop building canonicals from VERCEL_URL</h3>
      <p>
        This is the most common Vercel specific SEO bug. Vercel documents <code>VERCEL_URL</code> as the domain of the
        generated deployment URL, a unique <code>*.vercel.app</code> host, and notes it cannot be used with Standard
        Deployment Protection. Code like this ships a canonical, Open Graph URL and sitemap that point every page at a
        noindex, protected address:
      </p>
      <CodeBlock
        label="Don't"
        code={`// Every deployment gets a different, protected host\nconst siteUrl = \`https://\${process.env.VERCEL_URL}\`;`}
      />
      <p>
        Use a fixed production URL instead. Vercel also provides <code>VERCEL_PROJECT_PRODUCTION_URL</code>, which it
        documents as the shortest production custom domain, or the vercel.app domain if there is none, set even in
        previews. An explicit environment variable you control is clearer still:
      </p>
      <CodeBlock
        label="lib/site.ts"
        code={`export const SITE_URL =\n  process.env.SITE_URL ??\n  (process.env.VERCEL_PROJECT_PRODUCTION_URL\n    ? \`https://\${process.env.VERCEL_PROJECT_PRODUCTION_URL}\`\n    : 'http://localhost:3000');`}
      />

      <h3>4. Redirect the vercel.app domain to your custom domain</h3>
      <p>
        Google lists redirects and canonical tags as its two strongest canonical signals, and says they stack. Do both. In Project Settings,
        Domains, Vercel lets you edit a domain and pick another domain in the project to redirect to, which is how you send{' '}
        <code>www</code> to the apex or the reverse. For the vercel.app host, a host based redirect in{' '}
        <code>vercel.json</code> also works:
      </p>
      <CodeBlock
        label="vercel.json"
        code={`{\n  "redirects": [\n    {\n      "source": "/:path*",\n      "has": [{ "type": "host", "value": "my-site.vercel.app" }],\n      "destination": "https://example.com/:path*",\n      "permanent": true\n    }\n  ]\n}`}
      />
      <p>
        Vercel notes that <code>has</code> conditions work once deployed but not in <code>vercel dev</code>. Test with{' '}
        <code>curl -sI https://my-site.vercel.app/</code> afterwards and look for a 308 to your domain.
      </p>

      <h3>5. Protect branch domains like staging.example.com</h3>
      <p>
        Vercel says it does not add the noindex header to a preview served from a custom domain assigned to a Git branch.
        That domain is public and indexable unless you protect it. Either cover it with Deployment Protection or add an{' '}
        <code>X-Robots-Tag: noindex</code> header for that host only.
      </p>

      <h3>6. Check the firewall and bot rules</h3>
      <p>
        Vercel says Attack Mode lets known bots such as search engine crawlers through without a challenge, and that its
        bot protection ruleset excludes verified bots such as Google&apos;s crawler. Its AI bots managed ruleset is off by
        default; if someone on the team set it to deny, AI crawlers are blocked before they reach robots.txt. Custom WAF
        rules can block crawlers too, so review them if a crawler reports errors.
      </p>

      <h3>7. Verify the right property in Search Console</h3>
      <p>
        Add a Domain property for your custom domain, verified by DNS, so it covers <code>www</code>, the apex and every
        protocol. Submit the sitemap from that domain. If you verified only the vercel.app address while testing, that
        property tells you nothing about the domain you want indexed.
      </p>

      <h3>8. Then check rendering</h3>
      <p>
        With the URLs sorted, make sure the pages carry their content in the HTML. Next.js on Vercel renders on the
        server by default, but several patterns still produce an empty first response; the{' '}
        <a href={guidePath('nextjs-page-empty-without-javascript')}>Next.js empty page guide</a> covers them.
      </p>

      <h2>Symptoms and where to look</h2>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>What you see</th>
              <th>Likely cause</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Excluded by noindex tag, on a URL ending in vercel.app</td>
              <td>A canonical, sitemap or internal link points at a deployment or preview URL</td>
            </tr>
            <tr>
              <td>Blocked due to unauthorized request (401)</td>
              <td>Deployment Protection covers the URL Google tried</td>
            </tr>
            <tr>
              <td>Duplicate, Google chose different canonical than user</td>
              <td>vercel.app and custom domain both serve the site, or www and apex both resolve</td>
            </tr>
            <tr>
              <td>Pages on staging.example.com appear in Google</td>
              <td>Branch domain is public and has no noindex</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        For problems that are not specific to Vercel, see{' '}
        <a href={guidePath('website-not-showing-up-on-google')}>why a website is not showing up on Google</a> and the{' '}
        <a href={guidePath('crawled-currently-not-indexed')}>guide to the two Not indexed statuses</a>. The checker below
        flags Vercel Deployment Protection, noindex headers and canonicals that point at another host.
      </p>
    </GuideShell>
  );
}
