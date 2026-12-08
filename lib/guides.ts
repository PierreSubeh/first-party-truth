// Guide registry: one place for slugs, titles, descriptions and dates, used by
// the guide pages, the guides index, the sitemap, llms.txt and the checker's
// fix links.
import type { Metadata } from 'next';
import { SITE_URL } from './site';

export interface GuideMeta {
  slug: string;
  /** The <title> tag. */
  title: string;
  /** The visible H1. */
  h1: string;
  description: string;
  /** One line for cards and link lists. */
  blurb: string;
  datePublished: string;
  dateModified: string;
  related: string[];
}

export const GUIDE_DATE = '2026-12-08';
export const LAST_CHECKED = 'December 2026';

export const GUIDES: GuideMeta[] = [
  {
    slug: 'crawled-currently-not-indexed',
    title: 'Crawled, Currently Not Indexed vs Discovered, Currently Not Indexed: Fixes',
    h1: 'Crawled, Currently Not Indexed vs Discovered, Currently Not Indexed: What They Mean and How to Fix Them',
    description:
      'What the two most confusing Google Search Console statuses actually mean, according to Google, and a practical order of fixes for each one.',
    blurb: 'The two Search Console statuses that stall new pages, explained from Google\'s own definitions.',
    datePublished: GUIDE_DATE,
    dateModified: GUIDE_DATE,
    related: ['website-not-showing-up-on-google', 'view-page-as-googlebot', 'react-seo'],
  },
  {
    slug: 'website-not-showing-up-on-google',
    title: 'Why Is My Website Not Showing Up on Google? A Checklist for New Sites',
    h1: 'Why Is My Website Not Showing Up on Google? A Checklist for New Sites',
    description:
      'A step by step checklist for a site that does not appear in Google: indexing checks, blockers like noindex and 401s, rendering problems, and what waiting really means.',
    blurb: 'Work through the real causes in order, from noindex leftovers to empty JavaScript shells.',
    datePublished: GUIDE_DATE,
    dateModified: GUIDE_DATE,
    related: ['crawled-currently-not-indexed', 'vercel-seo', 'view-page-as-googlebot'],
  },
  {
    slug: 'react-seo',
    title: 'React SEO: How to Make a React or Vite App Readable to Google and AI Crawlers',
    h1: 'React SEO: How to Make a React or Vite App Readable to Google and AI Crawlers',
    description:
      'Why a default React and Vite single page app ships an empty HTML shell, and the prerendering, server rendering and routing fixes that work, including a prompt for Replit Agent, Bolt or any coding agent.',
    blurb: 'Prerendering, static generation and the hash routing trap in React, Vite, Replit and Bolt apps.',
    datePublished: GUIDE_DATE,
    dateModified: GUIDE_DATE,
    related: ['lovable-seo', 'nextjs-page-empty-without-javascript', 'view-page-as-googlebot'],
  },
  {
    slug: 'lovable-seo',
    title: 'Lovable SEO: Why Your Site Looks Empty to Crawlers and How to Fix It',
    h1: 'Lovable SEO: Why Your Site Looks Empty to Crawlers and How to Fix It',
    description:
      'How Lovable apps are served to crawlers since the May 2026 change to server rendering, what still goes wrong, a copy and paste prompt for the Lovable agent, and how to verify.',
    blurb: 'What changed in May 2026, what it does not fix, and a prompt you can paste into Lovable.',
    datePublished: GUIDE_DATE,
    dateModified: GUIDE_DATE,
    related: ['react-seo', 'website-not-showing-up-on-google', 'how-to-rank-in-chatgpt'],
  },
  {
    slug: 'how-to-rank-in-chatgpt',
    title: 'How to Rank in ChatGPT Search: What You Can Control',
    h1: 'How to Rank in ChatGPT Search: What You Can Control (and Why There Is No Submit Button)',
    description:
      'There is no form to submit a website to ChatGPT, Claude or Perplexity. What you control is crawler access, readable HTML and discovery. Here is how each works, from the vendors\' own docs.',
    blurb: 'No submit button exists. Access, readability and discovery are the levers you actually hold.',
    datePublished: GUIDE_DATE,
    dateModified: GUIDE_DATE,
    related: ['ai-crawlers-robots-txt', 'view-page-as-googlebot', 'website-not-showing-up-on-google'],
  },
  {
    slug: 'view-page-as-googlebot',
    title: 'How to View a Page as Googlebot or an AI Crawler (Test Without JavaScript)',
    h1: 'How to View a Page as Googlebot or an AI Crawler (Test Without JavaScript)',
    description:
      'Five ways to see what crawlers receive: curl, Chrome with JavaScript disabled, view source versus the rendered DOM, user agent overrides, and Google Search Console URL Inspection.',
    blurb: 'curl, DevTools and URL Inspection: see the HTML crawlers get before JavaScript runs.',
    datePublished: GUIDE_DATE,
    dateModified: GUIDE_DATE,
    related: ['react-seo', 'nextjs-page-empty-without-javascript', 'crawled-currently-not-indexed'],
  },
  {
    slug: 'vercel-seo',
    title: 'Vercel SEO Checklist: Preview URLs, Deployment Protection 401 and Search Console',
    h1: 'Vercel SEO Checklist: Preview URL Canonicals, Deployment Protection 401 and Search Console Setup',
    description:
      'The Vercel specific reasons pages do not get indexed: preview and vercel.app URLs, noindex headers, Deployment Protection returning 401 to Googlebot, canonicals, and verifying the right host.',
    blurb: 'Preview URLs, protection 401s and canonical hosts: the Vercel specific indexing traps.',
    datePublished: GUIDE_DATE,
    dateModified: GUIDE_DATE,
    related: ['nextjs-page-empty-without-javascript', 'website-not-showing-up-on-google', 'crawled-currently-not-indexed'],
  },
  {
    slug: 'ai-crawlers-robots-txt',
    title: 'How to Allow or Block AI Crawlers in robots.txt (GPTBot, ClaudeBot, PerplexityBot)',
    h1: 'How to Allow or Block AI Crawlers in robots.txt (GPTBot, ClaudeBot, PerplexityBot)',
    description:
      'Copy ready robots.txt rules to allow AI search while blocking training, how group matching really works, which bots ignore robots.txt by design, and Cloudflare AI crawler settings.',
    blurb: 'Search versus training bots, group matching rules, and the Cloudflare settings that override your file.',
    datePublished: GUIDE_DATE,
    dateModified: GUIDE_DATE,
    related: ['how-to-rank-in-chatgpt', 'view-page-as-googlebot', 'website-not-showing-up-on-google'],
  },
  {
    slug: 'nextjs-page-empty-without-javascript',
    title: 'Next.js Page Empty Without JavaScript: use client, Suspense and searchParams Traps',
    h1: 'Next.js Page Empty Without JavaScript: use client, Suspense and searchParams Traps',
    description:
      'Why a Next.js App Router page can reach crawlers as a loading skeleton: useSearchParams bailouts, oversized Suspense boundaries, client only data fetching and streamed metadata.',
    blurb: 'useSearchParams bailouts, Suspense fallbacks and streamed metadata in the App Router.',
    datePublished: GUIDE_DATE,
    dateModified: GUIDE_DATE,
    related: ['vercel-seo', 'view-page-as-googlebot', 'react-seo'],
  },
  {
    slug: 'framer-seo',
    title: 'Framer SEO: What Framer Handles and What You Still Need to Check',
    h1: 'Framer SEO: What Framer Handles and What You Still Need to Check',
    description:
      'A practical Framer SEO checklist from Framer\'s own help center: page settings, custom domains, sitemap and robots.txt, hidden overlay content, redirects and Search Console.',
    blurb: 'Framer handles sitemaps and canonicals, but page settings, overlays and domains still trip sites up.',
    datePublished: GUIDE_DATE,
    dateModified: GUIDE_DATE,
    related: ['website-not-showing-up-on-google', 'crawled-currently-not-indexed', 'how-to-rank-in-chatgpt'],
  },
];

export function getGuide(slug: string): GuideMeta {
  const g = GUIDES.find((x) => x.slug === slug);
  if (!g) throw new Error(`Unknown guide ${slug}`);
  return g;
}

export const guidePath = (slug: string) => `/guides/${slug}`;

export function guideMetadata(slug: string): Metadata {
  const g = getGuide(slug);
  const url = `${SITE_URL}${guidePath(slug)}`;
  return {
    title: { absolute: g.title },
    description: g.description,
    alternates: { canonical: guidePath(slug) },
    openGraph: {
      title: g.title,
      description: g.description,
      url,
      siteName: 'First Party Truth',
      type: 'article',
      publishedTime: g.datePublished,
      modifiedTime: g.dateModified,
    },
  };
}
