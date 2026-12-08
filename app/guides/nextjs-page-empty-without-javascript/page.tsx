import GuideShell from '@/components/guide-shell';
import CodeBlock from '@/components/code-block';
import { guideMetadata, guidePath } from '@/lib/guides';

const SLUG = 'nextjs-page-empty-without-javascript';
export const metadata = guideMetadata(SLUG);

const FAQS = [
  {
    q: 'Does use client make a Next.js page invisible to crawlers?',
    a: 'Not by itself. Next.js documents that Client Components are used to prerender HTML on the server, so a component marked use client still appears in the first response. It disappears when the component renders nothing on the server, for example because it waits for data in useEffect, checks whether it has mounted, or is loaded with next/dynamic and ssr: false.',
  },
  {
    q: 'Is streaming with Suspense bad for SEO?',
    a: 'Next.js says streaming is server rendered and does not affect SEO, and Google renders JavaScript. The streamed content does arrive in the same HTML response. Two cautions apply: the HTTP status is fixed when streaming starts, so a missing page found later gets a 200 with a noindex tag, and crawlers that do not run JavaScript receive the content after the fallback rather than in place, which is undocumented territory for most of them.',
  },
  {
    q: 'Why does my page title look right in the browser but wrong in curl?',
    a: 'Since Next.js 15.2, metadata from generateMetadata can be streamed and appended to the body for user agents that are not on the htmlLimitedBots list. Browsers and Googlebot handle that. A curl request, or a crawler missing from the list, may see the tags in the body rather than the head, or the static fallback title. Add those crawlers to htmlLimitedBots if it matters.',
  },
  {
    q: 'How do I know which routes are static and which are dynamic?',
    a: 'Run next build. The route table at the end marks each route as static, prerendered with generateStaticParams, or dynamic. Static routes are where useSearchParams causes a client rendering bailout; dynamic routes are where loading.js and Suspense stream.',
  },
];

const SOURCES = [
  { title: 'useSearchParams, Next.js documentation', url: 'https://nextjs.org/docs/app/api-reference/functions/use-search-params' },
  { title: 'Server and Client Components, Next.js documentation', url: 'https://nextjs.org/docs/app/getting-started/server-and-client-components' },
  { title: 'Lazy loading and skipping SSR with next/dynamic, Next.js documentation', url: 'https://nextjs.org/docs/app/guides/lazy-loading' },
  { title: 'loading.js, streaming, SEO and status codes, Next.js documentation', url: 'https://nextjs.org/docs/app/api-reference/file-conventions/loading' },
  { title: 'generateMetadata and streaming metadata, Next.js documentation', url: 'https://nextjs.org/docs/app/api-reference/functions/generate-metadata' },
  { title: 'htmlLimitedBots, Next.js documentation', url: 'https://nextjs.org/docs/app/api-reference/config/next-config-js/htmlLimitedBots' },
  { title: 'Default HTML limited bot list, Next.js source on GitHub', url: 'https://github.com/vercel/next.js/blob/canary/packages/next/src/shared/lib/router/utils/html-bots.ts' },
  { title: 'The rise of the AI crawler, Vercel (December 2024)', url: 'https://vercel.com/blog/the-rise-of-the-ai-crawler' },
  { title: 'Understand the JavaScript SEO basics, Google Search Central', url: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics' },
];

export default function Page() {
  return (
    <GuideShell
      slug={SLUG}
      minutes={9}
      faqs={FAQS}
      sources={SOURCES}
      answer="The App Router renders on the server by default, so a Next.js page that reaches crawlers as a skeleton almost always has a specific cause: data fetched in useEffect, a component that renders nothing until it has mounted, next/dynamic with ssr: false around the main content, or useSearchParams on a prerendered route, which makes everything up to the nearest Suspense boundary render in the browser. Large Suspense boundaries and streamed metadata add subtler problems. Fetch data in Server Components, keep boundaries small, and confirm with curl."
    >
      <h2>Check what the server actually sends</h2>
      <p>
        Pick a sentence from the middle of the page and look for it in the raw response, then look for your loading text.
        Run this against a production build (<code>next build</code> then <code>next start</code>) or the live site,
        because the development server renders differently.
      </p>
      <CodeBlock
        label="Terminal"
        code={`URL=https://example.com/pricing\n\n# Is the real content in the HTML?\ncurl -s "$URL" | grep -c "a sentence from the middle of your page"\n\n# Is a loading fallback what crawlers get instead?\ncurl -s "$URL" | grep -ciE 'loading|skeleton|spinner'\n\n# Title and description: in the head, the body, or missing?\ncurl -s "$URL" | grep -oE '<title>[^<]*</title>|<meta name="description"[^>]*>'`}
      />
      <p>
        Vercel&apos;s analysis of crawler traffic found that the major AI crawlers it studied do not execute JavaScript, so
        whatever this command prints is what GPTBot, ClaudeBot and PerplexityBot read. Googlebot renders JavaScript later,
        but starts from the same response.
      </p>

      <h2>The traps, from most to least common</h2>
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Pattern</th>
              <th>What the first response contains</th>
              <th>Fix</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Data fetched in useEffect</td>
              <td>The empty or loading state</td>
              <td>Fetch in a Server Component and pass props</td>
            </tr>
            <tr>
              <td>Mounted checks and providers that return null</td>
              <td>Nothing below the guard</td>
              <td>Render content on the server, gate only the widget</td>
            </tr>
            <tr>
              <td>useSearchParams on a static route</td>
              <td>The nearest Suspense fallback</td>
              <td>Read searchParams in the page, or shrink the boundary</td>
            </tr>
            <tr>
              <td>next/dynamic with ssr: false</td>
              <td>The loading placeholder</td>
              <td>Keep ssr: false for browser only widgets</td>
            </tr>
            <tr>
              <td>Big Suspense or loading.js on a dynamic route</td>
              <td>Fallback first, content later in the stream</td>
              <td>Keep main content outside slow boundaries</td>
            </tr>
            <tr>
              <td>Streamed metadata</td>
              <td>Title and meta tags appended to the body</td>
              <td>Add crawlers to htmlLimitedBots</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>1. Data fetched in useEffect</h3>
      <p>
        A Client Component is prerendered on the server, but <code>useEffect</code> never runs there. If the component
        renders a loading state until an effect fetches the data, the server HTML is the loading state. Move the fetch
        into a Server Component:
      </p>
      <CodeBlock
        label="app/pricing/page.tsx"
        code={`// Server Component: runs on the server, so the plans are in the HTML\nimport PlanPicker from './plan-picker'; // 'use client' for the interactive part\n\nexport default async function Page() {\n  const plans = await getPlans();\n  return (\n    <main>\n      <h1>Pricing</h1>\n      <PlanPicker plans={plans} />\n    </main>\n  );\n}`}
      />

      <h3>2. Mounted checks and providers that render nothing</h3>
      <p>
        A common pattern for avoiding hydration warnings is <code>if (!mounted) return null</code>. Put it in a theme
        provider, an auth wrapper or a layout and everything below it is missing from the server HTML. Keep the guard
        around the small piece that truly depends on the browser, such as a theme toggle, and let the content render.
      </p>

      <h3>3. useSearchParams on a prerendered route</h3>
      <p>
        The Next.js documentation is direct about this one: if a route is prerendered, calling{' '}
        <code>useSearchParams</code> causes the Client Component tree up to the closest Suspense boundary to be rendered in
        the browser. The server HTML contains the boundary&apos;s fallback instead. If the closest boundary is a{' '}
        <code>loading.js</code> or a Suspense around the whole page, the whole page is the fallback.
      </p>
      <p>Two fixes, depending on what you need:</p>
      <ul>
        <li>
          Wrap only the small component that reads the query string in its own <code>&lt;Suspense&gt;</code>, so
          everything around it is prerendered, as the docs recommend.
        </li>
        <li>
          Or read the <code>searchParams</code> prop in the page, which makes the route render per request, and pass the
          values down as props.
        </li>
      </ul>
      <CodeBlock
        label="app/shop/page.tsx"
        code={`import { Suspense } from 'react';\nimport Filters from './filters'; // calls useSearchParams()\n\nexport default function Page() {\n  return (\n    <main>\n      <h1>Shop</h1>\n      <p>Every product description here is prerendered.</p>\n      <Suspense fallback={<div>Filters</div>}>\n        <Filters />\n      </Suspense>\n    </main>\n  );\n}`}
      />

      <h3>4. next/dynamic with ssr: false</h3>
      <p>
        Next.js documents <code>ssr: false</code> as the way to lazy load a Client Component and skip prerendering it. It
        exists for libraries that touch <code>window</code> or <code>document</code> when imported, such as maps and
        editors. Wrapped around an article, a product list or a hero section, it removes that content from the HTML.
      </p>

      <h3>5. Big Suspense boundaries and loading.js on dynamic routes</h3>
      <p>
        On a route rendered per request, a <code>loading.js</code> file or a Suspense boundary makes Next.js send the
        fallback first and stream the real content later in the same response. Browsers swap it into place with a small
        script. The content is in the HTML, but after the fallback and outside its normal position, and crawlers that do
        not run JavaScript do not document how they treat that.
      </p>
      <p>
        The status code matters more. The Next.js docs explain that streaming responses begin with a 200 status and the
        initial headers set the status for the rest of the response. If <code>notFound()</code> runs after streaming
        started, Next.js adds a <code>noindex</code> meta tag instead, and the docs warn some crawlers may label these
        soft 404s. Do existence checks before anything streams, and keep slow, secondary sections (reviews,
        recommendations) inside small boundaries while the main content renders up front.
      </p>

      <h3>6. Streamed metadata</h3>
      <p>
        Since Next.js 15.2, <code>generateMetadata</code> can stream: Next.js sends the page without waiting for it and
        appends the metadata tags to the body when it resolves. For HTML limited bots, it waits and puts the tags in the
        head. Next.js says it verified that bots which execute JavaScript, such as Googlebot, read streamed metadata
        correctly.
      </p>
      <p>
        The default HTML limited list in the Next.js source covers Google&apos;s other crawlers, Bingbot, Applebot and
        social preview bots. As of December 2026 it does not include GPTBot, OAI-SearchBot, ClaudeBot or PerplexityBot.
        Setting <code>htmlLimitedBots</code> replaces the default list, so include the ones you still want:
      </p>
      <CodeBlock
        label="next.config.ts"
        code={`import type { NextConfig } from 'next';\n\nconst config: NextConfig = {\n  // Replaces the default list: keep the defaults you rely on and add AI crawlers.\n  htmlLimitedBots:\n    /[\\w-]-Google|Google-[\\w-]|Bingbot|BingPreview|applebot|DuckDuckBot|facebookexternalhit|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-SearchBot|Claude-User|PerplexityBot|Perplexity-User/i,\n};\n\nexport default config;`}
      />
      <p>
        Next.js notes that overriding the list can lengthen response times for those bots, because they wait for
        metadata. Static metadata and metadata on prerendered routes is in the head either way.
      </p>

      <h2>Confirm the fix</h2>
      <ol>
        <li>Run <code>next build</code> and read the route table to see which routes are static and which are dynamic.</li>
        <li>Start the production server and rerun the curl checks above on each affected route.</li>
        <li>
          Run the checker below on the deployed site. It reports words and links in the HTML for the homepage and up to
          three sitemap pages, and flags thin pages.
        </li>
      </ol>
      <p>
        If the HTML is right but the pages are still missing from Google on a Vercel deployment, the{' '}
        <a href={guidePath('vercel-seo')}>Vercel SEO checklist</a> covers preview URLs, protection and canonicals. For
        other ways to inspect a page, see{' '}
        <a href={guidePath('view-page-as-googlebot')}>how to view a page as Googlebot</a>, and for React apps outside
        Next.js, the <a href={guidePath('react-seo')}>React SEO guide</a>.
      </p>
    </GuideShell>
  );
}
