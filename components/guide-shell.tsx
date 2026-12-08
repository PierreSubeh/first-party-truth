import type { ReactNode } from 'react';
import { SITE_URL } from '@/lib/site';
import { getGuide, guidePath, LAST_CHECKED } from '@/lib/guides';
import JsonLd from './json-ld';
import CheckerCta from './checker-cta';

export interface Faq {
  q: string;
  a: string;
}

export interface Source {
  title: string;
  url: string;
}

export default function GuideShell({
  slug,
  answer,
  minutes,
  faqs,
  sources,
  children,
}: {
  slug: string;
  answer: string;
  minutes: number;
  faqs: Faq[];
  sources: Source[];
  children: ReactNode;
}) {
  const g = getGuide(slug);
  const url = `${SITE_URL}${guidePath(slug)}`;
  const related = g.related.map(getGuide);

  const article = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: g.h1.length > 110 ? g.title : g.h1,
    description: g.description,
    url,
    mainEntityOfPage: url,
    datePublished: g.datePublished,
    dateModified: g.dateModified,
    inLanguage: 'en',
    author: { '@type': 'Organization', name: 'First Party Truth', url: SITE_URL },
    publisher: { '@type': 'Organization', '@id': `${SITE_URL}/#organization`, name: 'First Party Truth', url: SITE_URL },
    citation: sources.map((s) => s.url),
  };
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE_URL}/guides` },
      { '@type': 'ListItem', position: 3, name: g.title, item: url },
    ],
  };
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };

  return (
    <main className="spec-doc guide">
      <JsonLd data={article} />
      <JsonLd data={breadcrumbs} />
      <JsonLd data={faqLd} />
      <div className="wrap-narrow">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true">/</span>
          <a href="/guides">Guides</a>
          <span aria-hidden="true">/</span>
          <span>{g.slug.replace(/-/g, ' ')}</span>
        </nav>
        <span className="kicker">Guide</span>
        <h1>{g.h1}</h1>
        <p className="spec-meta" style={{ marginBottom: 0 }}>
          Last checked {LAST_CHECKED} · {minutes} minute read · First Party Truth
        </p>
        <p className="guide-lede">{g.description}</p>
        <div className="answer-box">
          <span className="plaque-label">Short answer</span>
          <p>{answer}</p>
        </div>

        {children}

        <CheckerCta />

        <h2>Questions</h2>
        {faqs.map((f) => (
          <div className="faq-item" key={f.q}>
            <h3 style={{ marginTop: 0 }}>{f.q}</h3>
            <p>{f.a}</p>
          </div>
        ))}

        <h2>Sources</h2>
        <p>Every source below was opened and read in {LAST_CHECKED}. Vendor pages change, so check the date on the page itself.</p>
        <ul className="source-list">
          {sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} rel="noopener">
                {s.title}
              </a>
            </li>
          ))}
        </ul>

        <h2>Related guides</h2>
        <div className="guide-list">
          {related.map((r) => (
            <a className="guide-card" href={guidePath(r.slug)} key={r.slug}>
              <span className="gc-title">{r.h1}</span>
              <p>{r.blurb}</p>
            </a>
          ))}
          <a className="guide-card" href="/guides">
            <span className="gc-title">All guides</span>
            <p>Every guide on making sites readable to Google and AI crawlers.</p>
          </a>
        </div>
      </div>
    </main>
  );
}
