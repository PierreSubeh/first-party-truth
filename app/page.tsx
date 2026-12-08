import type { Metadata } from 'next';
import ScannerClient from './scanner-client';
import { FAMILY } from '@/lib/family';
import { SITE_URL } from '@/lib/site';
import { TOOLS } from '@/lib/tools';
import { getGuide, guidePath } from '@/lib/guides';
import CheckerCta from '@/components/checker-cta';

const TITLE = 'First Party Truth: Free AI Visibility Checker, llms.txt Generator and Indexing Guides';
const DESCRIPTION =
  'Free tools to see your site the way Google and AI crawlers see it, plain guides to getting indexed, and the open standards underneath: corrections.txt, offers.txt and Dark Share.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: { title: TITLE, description: DESCRIPTION, url: SITE_URL, siteName: 'First Party Truth', type: 'website' },
};

const HOME_GUIDES = [
  'website-not-showing-up-on-google',
  'crawled-currently-not-indexed',
  'how-to-rank-in-chatgpt',
  'react-seo',
  'lovable-seo',
  'view-page-as-googlebot',
];

const FAQ = [
  {
    q: 'Are the tools free, and do you keep the domains I check?',
    a: 'Yes, they are free, with no account. No list of checked domains is stored or published. A result is held in server memory for up to 10 minutes so repeat checks do not hit your site again, then discarded.',
  },
  {
    q: 'Will the checker get my site into Google or ChatGPT?',
    a: 'No tool can promise that. The checker shows whether crawlers can fetch and read your pages, which is a precondition, and explains how to fix what blocks them. Whether Google indexes a page, or an assistant cites it, is decided by those companies.',
  },
  {
    q: 'What is First Party Truth?',
    a: 'A family of open standards that let an organization publish machine readable statements about itself at predictable locations on its own domain: corrections.txt for false claims made about it, offers.txt for the truth about its promotions, and the Open Origin Codes for how customers actually found it. Every specification is free to implement without permission or fee.',
  },
  {
    q: 'Why does the web need these standards?',
    a: 'AI engines and agents increasingly answer on behalf of organizations, using secondhand data: coupon aggregators guessing at discount codes, stale directories asserting closures, third parties of every kind speaking for businesses that never got a say. There is no standard channel for the organization itself to state the facts in a form machines can read. These standards are that channel.',
  },
  {
    q: 'Do AI engines actually read these files?',
    a: 'Honestly, no engine has committed to reading any of them, and the standards are designed on that assumption. Each one works through paths that already exist. The human readable pages are ordinary crawlable pages built to be retrieved for the exact queries where the errors appear, corrections use a structured data vocabulary engines already parse, the registries publish open feeds and APIs, and this hub runs a live MCP server that any AI assistant can connect to today. Consumption is engineered, not requested.',
  },
  {
    q: 'Who controls the standards, and what do they cost?',
    a: 'They were invented in July 2026 by Pierre Subeh and are published under CC BY 4.0. There are no certification fees, no paid tiers, no pay to play placement, and no data sales. Registry data is dedicated to the public domain. The project affiliations and interests are published in full on the disclosure page.',
  },
  {
    q: 'How does an organization adopt them?',
    a: 'Scan your domain with the standards scanner on this page to see which standards you already meet. Each gap links to a generator that produces the file and the page for you, with no account required and nothing to install.',
  },
];

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

export default function Home() {
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <section className="institution-hero">
        <div className="wrap">
          <div className="hero-grid">
            <div className="seal" aria-hidden="true">
              <span className="seal-mark">FPT</span>
              <span className="seal-year">MMXXVI</span>
            </div>
            <div className="hero-copy">
              <span className="kicker">Free tools · Plain guides · Open standards</span>
              <h1 className="display">See your site the way Google and AI crawlers see it.</h1>
            </div>
          </div>
          <p className="lede" style={{ marginTop: 34 }}>
            Free tools and plain guides for getting a website indexed by Google and read by the crawlers behind ChatGPT,
            Claude and Perplexity, most of which do not run JavaScript. Underneath them sit open standards that let any
            organization publish machine readable facts about itself.
          </p>
          <div className="btn-row">
            <a className="btn primary" href="/ai-visibility-checker">
              Check my site
            </a>
            <a className="btn" href="/guides">
              Read the guides
            </a>
            <a className="btn" href="#standards">
              The open standards
            </a>
          </div>
        </div>
      </section>

      <section className="band tint" id="tools">
        <div className="wrap">
          <span className="section-label">Free tools</span>
          <h2 className="section-title">Three instruments. Free, with no account.</h2>
          <div className="tool-grid">
            {TOOLS.map((t, i) => (
              <a className="guide-card" href={t.path} key={t.path}>
                <span className="folio">No. {String(i + 1).padStart(2, '0')}</span>
                <span className="gc-title">{t.name}</span>
                <p>{t.blurb}</p>
              </a>
            ))}
          </div>
          <div style={{ maxWidth: 760 }}>
            <CheckerCta />
          </div>
        </div>
      </section>

      <section className="band" id="guides">
        <div className="wrap">
          <span className="section-label">Guides</span>
          <h2 className="section-title">Answers to what people actually search, sourced to the vendors.</h2>
          <div className="guide-list">
            {HOME_GUIDES.map((slug) => {
              const g = getGuide(slug);
              return (
                <a className="guide-card" href={guidePath(slug)} key={slug}>
                  <span className="gc-title">{g.h1}</span>
                  <p>{g.blurb}</p>
                </a>
              );
            })}
          </div>
          <div className="btn-row" style={{ marginTop: 28 }}>
            <a className="btn" href="/guides">
              All guides
            </a>
          </div>
        </div>
      </section>

      <section className="band tint" id="standards">
        <div className="wrap">
          <span className="section-label">The open standards · Established July 2026</span>
          <h2 className="section-title">Underneath the tools: a pen for the organization being described.</h2>
          <p className="lede" style={{ marginTop: 18 }}>
            Being readable is the first step. The second is being described correctly. AI engines describe businesses,
            recommend discounts and route customers using secondhand data. First Party Truth is a family of open standards
            that let any organization publish machine readable truth about itself: what is false, what is on offer, and
            where customers really come from. Free to implement, forever.
          </p>
        </div>
      </section>

      <section className="band" id="scan-tool">
        <div className="wrap">
          <span className="section-label">The standards scanner</span>
          <h2 className="section-title">Point it at any domain. It reports which standards it publishes.</h2>
          <p className="lede" style={{ marginTop: 18, marginBottom: 36 }}>
            The scanner fetches the well known locations on a live domain and reports its coverage across all three
            standards. Nothing is stored, no account is required, and every gap comes with the tool that closes it.
          </p>
          <ScannerClient />
        </div>
      </section>

      <section className="band tint" id="register">
        <div className="wrap">
          <span className="section-label">The register of standards</span>
          <h2 className="section-title">Three specifications. One principle: the organization speaks first.</h2>
          <div style={{ marginTop: 44 }}>
            <div className="register-entry">
              <div className="folio">No. 01</div>
              <div>
                <h3>{FAMILY.corrections.name}</h3>
                <div className="std-file">CORRECTIONS/1.0 · /.well-known/corrections.json · /corrections</div>
                <p>
                  A standing, machine readable corrections desk. When an AI states something false about your
                  organization, you publish the claim, the correction, and the evidence at a known location, and
                  the record enters a public registry that anyone can read or cite.
                </p>
                <div className="entry-links">
                  <a href={FAMILY.corrections.url}>Open the standard</a>
                  <a href={`${FAMILY.corrections.url}/spec`}>Specification</a>
                  <a href={`${FAMILY.corrections.url}/wizard`}>File a correction</a>
                  <a href={`${FAMILY.corrections.url}/registry`}>Public registry</a>
                </div>
              </div>
            </div>

            <div className="register-entry">
              <div className="folio">No. 02</div>
              <div>
                <h3>{FAMILY.offers.name}</h3>
                <div className="std-file">OFFERS/1.0 · /.well-known/offers.json · /offers</div>
                <p>
                  The canonical truth about your promotions: live offers with real expiry dates, a ledger of dead
                  codes that debunks the ones circulating falsely, and the Zero-Promo Assertion, a machine
                  readable way for a brand to state that no public discount code exists.
                </p>
                <div className="entry-links">
                  <a href={FAMILY.offers.url}>Open the standard</a>
                  <a href={`${FAMILY.offers.url}/spec`}>Specification</a>
                  <a href={`${FAMILY.offers.url}/generator`}>Generate your file</a>
                  <a href={`${FAMILY.offers.url}/agents`}>Agent documentation</a>
                </div>
              </div>
            </div>

            <div className="register-entry">
              <div className="folio">No. 03</div>
              <div>
                <h3>{FAMILY.darkshare.name}</h3>
                <div className="std-file">OOC/1 · one question · fourteen origin codes · one score</div>
                <p>
                  Word of mouth, group chats, podcasts, and AI assistants drive revenue that last click
                  attribution files under direct. Dark Share prices what the analytics cannot see, using one
                  frozen question and one open taxonomy so that two companies finally produce comparable numbers.
                </p>
                <div className="entry-links">
                  <a href={FAMILY.darkshare.url}>Open the standard</a>
                  <a href={`${FAMILY.darkshare.url}/spec`}>Specification</a>
                  <a href={`${FAMILY.darkshare.url}/calculator`}>Compute your score</a>
                  <a href={`${FAMILY.darkshare.url}/codes`}>The fourteen codes</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="band tint">
        <div className="wrap">
          <div className="plaque" style={{ maxWidth: 760 }}>
            <span className="plaque-label">The charter</span>
            <div className="plaque-text">
              These standards exist so that the organization being described can be the first party to describe
              itself, in a form machines can read, at no cost, without anyone's permission.
            </div>
          </div>
          <div style={{ marginTop: 46 }}>
            <div className="charter-article">
              <div className="art-no">Article I</div>
              <div>
                <h3>Free means free</h3>
                <p>
                  Every specification is CC BY 4.0. No certification fees, no pay to play, no data sales, no
                  premium tier. If anyone ever charges you to conform to these standards, they are not these
                  standards.
                </p>
              </div>
            </div>
            <div className="charter-article">
              <div className="art-no">Article II</div>
              <div>
                <h3>Verified means verified</h3>
                <p>
                  Nothing enters a public registry without domain control verification. Every published statistic
                  ships with its methodology. Every correction requires evidence. Trust is the product, and it is
                  not spent cheaply.
                </p>
              </div>
            </div>
            <div className="charter-article">
              <div className="art-no">Article III</div>
              <div>
                <h3>Facts, not reputation management</h3>
                <p>
                  The standards carry objectively verifiable facts: hours, prices, codes, origins. They refuse,
                  by design and by validator, to carry opinion disputes, review complaints, or spin.
                </p>
              </div>
            </div>
            <div className="charter-article">
              <div className="art-no">Article IV</div>
              <div>
                <h3>Machines are first class readers</h3>
                <p>
                  Every standard ships with an open API, a machine readable description, and a live MCP server
                  that AI assistants can connect to today. Publication without consumption is how standards die,
                  so consumption is built, not requested.
                </p>
              </div>
            </div>
            <div className="charter-article">
              <div className="art-no">Article V</div>
              <div>
                <h3>Radical disclosure</h3>
                <p>
                  The project's affiliations, conflicts, and finances are published plainly on the{' '}
                  <a href="/disclosure" style={{ color: 'var(--accent)' }}>disclosure page</a>. An honesty
                  project that hides its own interests would deserve the treatment it gets.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <span className="section-label">Questions</span>
          <h2 className="section-title">What people ask before adopting.</h2>
          <div style={{ marginTop: 40 }}>
            {FAQ.map((f) => (
              <div className="faq-item" key={f.q}>
                <h3>{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="machines">
        <div className="wrap">
          <span className="m-label">For machines</span>
          <p>
            Agents are expected visitors here. Connect an AI assistant to the family MCP server and it can run the
            visibility check, read any domain's corrections and promo truth, search the public registry, and compute
            a Dark Share directly. The tools are also plain HTTP endpoints, described in OpenAPI.
          </p>
          <div className="m-links">
            <a href="/agents">Agent documentation</a>
            <a href="/openapi.json">OpenAPI description</a>
            <a href="/api/preflight?domain=example.com">Visibility check API</a>
            <a href="/api/llms-txt?domain=example.com">llms.txt API</a>
            <a href={`${FAMILY.corrections.url}/api/registry.json`}>Corrections registry API</a>
            <a href={`${FAMILY.offers.url}/api/registry.json`}>Offers registry API</a>
            <a href={`${FAMILY.darkshare.url}/taxonomy.json`}>OOC taxonomy</a>
          </div>
        </div>
      </section>
    </main>
  );
}
