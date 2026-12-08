import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/site';
import { GUIDES, GUIDE_DATE, LAST_CHECKED, getGuide, guidePath } from '@/lib/guides';
import { TOOLS } from '@/lib/tools';
import JsonLd from '@/components/json-ld';
import CheckerCta from '@/components/checker-cta';

const TITLE = 'Guides: Getting Your Site Indexed by Google and Read by AI Crawlers';
const DESCRIPTION =
  'Plain guides to why a site is not on Google, the Search Console statuses that stall new pages, and how React, Next.js, Vercel, Lovable and Framer sites can be read by Google and AI crawlers.';
const PATH = '/guides';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: TITLE, description: DESCRIPTION, url: `${SITE_URL}${PATH}`, siteName: 'First Party Truth', type: 'website' },
};

const GROUPS: { label: string; title: string; slugs: string[] }[] = [
  {
    label: 'Google indexing',
    title: 'When the site is missing from Google',
    slugs: ['website-not-showing-up-on-google', 'crawled-currently-not-indexed', 'view-page-as-googlebot'],
  },
  {
    label: 'AI search',
    title: 'ChatGPT, Claude, Perplexity and their crawlers',
    slugs: ['how-to-rank-in-chatgpt', 'ai-crawlers-robots-txt'],
  },
  {
    label: 'Platforms and frameworks',
    title: 'Fixes for the tools sites are built with',
    slugs: ['react-seo', 'nextjs-page-empty-without-javascript', 'vercel-seo', 'lovable-seo', 'framer-seo'],
  },
];

export default function GuidesIndex() {
  // Every registered guide appears once; anything not placed in a group lands in the last one.
  const placed = new Set(GROUPS.flatMap((g) => g.slugs));
  const extra = GUIDES.filter((g) => !placed.has(g.slug)).map((g) => g.slug);
  const groups = GROUPS.map((g, i) => (i === GROUPS.length - 1 ? { ...g, slugs: [...g.slugs, ...extra] } : g));

  const collection = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: TITLE,
    description: DESCRIPTION,
    url: `${SITE_URL}${PATH}`,
    dateModified: GUIDE_DATE,
    publisher: { '@id': `${SITE_URL}/#organization` },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: GUIDES.map((g, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${SITE_URL}${guidePath(g.slug)}`,
        name: g.title,
      })),
    },
  };
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE_URL}${PATH}` },
    ],
  };

  let n = 0;
  return (
    <main>
      <JsonLd data={collection} />
      <JsonLd data={breadcrumbs} />

      <section className="institution-hero" style={{ paddingBottom: 56 }}>
        <div className="wrap">
          <span className="kicker">Guides · Sourced from vendor documentation · Last checked {LAST_CHECKED}</span>
          <h1 className="display">Get found by Google, readable to AI crawlers</h1>
          <p className="lede">
            Practical guides for the questions people actually search: why a site is not on Google, what the Search Console
            statuses mean, and how sites built with React, Next.js, Vercel, Lovable and Framer can be read by crawlers that
            do not run JavaScript. Every claim about Google, OpenAI, Anthropic or Perplexity links to their own pages.
          </p>
        </div>
      </section>

      {groups.map((group, gi) => (
        <section className={`band${gi % 2 === 0 ? ' tint' : ''}`} key={group.label}>
          <div className="wrap">
            <span className="section-label">{group.label}</span>
            <h2 className="section-title">{group.title}</h2>
            <div className="guide-list">
              {group.slugs.map((slug) => {
                const g = getGuide(slug);
                n += 1;
                return (
                  <a className="guide-card" href={guidePath(slug)} key={slug}>
                    <span className="folio">No. {String(n).padStart(2, '0')}</span>
                    <span className="gc-title">{g.h1}</span>
                    <p>{g.blurb}</p>
                  </a>
                );
              })}
            </div>
          </div>
        </section>
      ))}

      <section className={`band${groups.length % 2 === 0 ? ' tint' : ''}`}>
        <div className="wrap">
          <span className="section-label">Free tools</span>
          <h2 className="section-title">Check the site, then write the files.</h2>
          <div className="tool-grid">
            {TOOLS.map((t) => (
              <a className="guide-card" href={t.path} key={t.path}>
                <span className="gc-title">{t.name}</span>
                <p>{t.blurb}</p>
              </a>
            ))}
          </div>
          <div style={{ maxWidth: 760 }}>
            <CheckerCta heading="Not sure which guide applies? Start with what crawlers receive." />
          </div>
        </div>
      </section>
    </main>
  );
}
