import type { Metadata } from 'next';
import { Newsreader, Inter, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { SITE_URL } from '@/lib/site';
import { Analytics } from '@vercel/analytics/next';
import { FAMILY } from '@/lib/family';
import { TOOLS } from '@/lib/tools';

const serif = Newsreader({ subsets: ['latin'], variable: '--font-serif', style: ['normal', 'italic'] });
const sans = Inter({ subsets: ['latin'], variable: '--font-sans' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-mono' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'First Party Truth · Free tools, guides and open standards for being read by machines',
    template: '%s · First Party Truth',
  },
  description:
    'Free tools and plain guides for getting a website indexed by Google and read by AI crawlers, plus open standards that let organizations publish machine readable truth about themselves: corrections.txt, offers.txt and Dark Share.',
  alternates: { canonical: './' },
  openGraph: {
    title: 'First Party Truth',
    description:
      'Free tools and plain guides for getting a website indexed by Google and read by AI crawlers, plus open standards for machine readable first party facts.',
    url: SITE_URL,
    siteName: 'First Party Truth',
    type: 'website',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'First Party Truth',
      url: SITE_URL,
      description:
        'Free tools and guides for making websites readable to search engines and AI crawlers, and a family of open standards that let organizations publish machine readable truth about themselves: corrections.txt, offers.txt and Dark Share.',
      founder: {
        '@type': 'Person',
        name: 'Pierre Subeh',
        url: 'https://www.pierresubeh.com',
      },
      sameAs: [FAMILY.corrections.url, FAMILY.offers.url, FAMILY.darkshare.url],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'First Party Truth',
      url: SITE_URL,
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <header className="site-header">
          <div className="wrap inner">
            <a className="wordmark" href="/">
              First Party <span>Truth</span>
            </a>
            <nav className="site-nav" aria-label="Main">
              <a className="nav-tool" href="/ai-visibility-checker">Checker</a>
              <a href="/#tools">Free tools</a>
              <a href="/guides">Guides</a>
              <a href="/#standards">Standards</a>
              <a href="/agents">Agents</a>
              <a href="/about">About</a>
            </nav>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <div className="wrap">
            <div className="cols">
              <div>
                <h4>First Party Truth</h4>
                <p style={{ color: 'var(--ink-soft)', fontSize: 14.5, maxWidth: 380 }}>
                  The web's machines increasingly speak for organizations that never got a say. First Party Truth
                  is a family of open standards that give every organization a machine readable voice: corrections,
                  offers, origins. Free to implement, forever. No certification fees. No pay to play.
                </p>
              </div>
              <div>
                <h4>Free tools</h4>
                {TOOLS.map((t) => (
                  <a href={t.path} key={t.path}>
                    {t.name}
                  </a>
                ))}
                <h4 style={{ marginTop: 28 }}>Guides</h4>
                <a href="/guides/website-not-showing-up-on-google">Not showing up on Google</a>
                <a href="/guides/how-to-rank-in-chatgpt">Ranking in ChatGPT search</a>
                <a href="/guides">All guides</a>
              </div>
              <div>
                <h4>Standards</h4>
                <a href={FAMILY.corrections.url}>corrections.txt</a>
                <a href={FAMILY.offers.url}>offers.txt</a>
                <a href={FAMILY.darkshare.url}>Dark Share and OOC/1</a>
              </div>
              <div>
                <h4>Project</h4>
                <a href="/#scan-tool">Standards scanner</a>
                <a href="/agents">For AI agents</a>
                <a href="/disclosure">Radical disclosure</a>
                <a href="/about">About and governance</a>
              </div>
            </div>
            <div className="made">
              First Party Truth standards are open specifications, free to implement without permission or fee.
              Invented by <a href="https://www.pierresubeh.com">Pierre Subeh</a>. The code is open source under the MIT license: <a href="https://github.com/PierreSubeh/first-party-truth">view it on GitHub</a>.
            </div>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
