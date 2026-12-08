import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About',
  description: 'Why the First Party Truth project exists, what its free tools do, and how its open standards are governed.',
  alternates: { canonical: '/about' },
};

export default function About() {
  return (
    <main className="spec-doc">
      <div className="wrap-narrow">
        <h1>About First Party Truth</h1>
        <p className="spec-meta">A family of open standards for the machine mediated web · Est. July 2026</p>

        <h2>The thesis</h2>
        <p>
          The web is being read to people by machines. AI engines answer questions about organizations using
          whatever they scraped: coupon aggregators guessing at discount codes, stale directories asserting
          closures, third parties of every kind speaking for organizations that never got a say. The missing
          layer is first party truth: structured, evidenced, machine readable statements published by the
          organization itself, at predictable locations, under open standards that engines, agents, and
          journalists can rely on.
        </p>
        <p>
          The heritage is robots.txt, security.txt, and ads.txt: small files with strict semantics that changed
          the web's behavior without asking anyone's permission. First Party Truth applies that pattern to the
          three places where machine mediation causes real problems: what is said about you (corrections.txt), what
          you are offering (offers.txt), and how customers actually found you (Dark Share and the Open Origin Codes).
        </p>
        <h2>The free tools and guides</h2>
        <p>
          None of that matters if machines cannot read the site in the first place. So the project also publishes free
          tools, the <a href="/ai-visibility-checker">AI visibility checker</a>, the{' '}
          <a href="/llms-txt-generator">llms.txt generator</a> and the{' '}
          <a href="/robots-txt-ai-bots">robots.txt generator for AI bots</a>, and plain <a href="/guides">guides</a> to
          getting indexed by Google and read by AI crawlers. The guides cite each vendor&apos;s own documentation. The
          tools check readability; they cannot promise indexing, ranking or citation, and they say so.
        </p>

        <h2>Governance</h2>
        <p>
          Each specification is versioned, published under CC BY 4.0, and free to implement without permission or
          fee. Backwards incompatible changes require a major version. Registry data is public domain. The
          project seeks maintainers for each specification and institutional stewards as adoption grows; the
          specifications are written so that any credible standards body could steward them without breaking
          existing adopters.
        </p>

        <h2>Inventor</h2>
        <p>
          The family was invented in July 2026 by <a href="https://www.pierresubeh.com">Pierre Subeh</a>. The
          project's affiliations and interests are stated plainly on the{' '}
          <a href="/disclosure">radical disclosure page</a>.
        </p>

        <h2>Contact</h2>
        <p>
          Implementations, stewardship, press: <a href="mailto:hello@xfirm.io">hello@xfirm.io</a>
        </p>
      </div>
    </main>
  );
}
