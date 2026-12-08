import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Radical Disclosure',
  description:
    'The affiliations, interests, and promises of the First Party Truth project, stated plainly.',
  alternates: { canonical: '/disclosure' },
};

export default function Disclosure() {
  return (
    <main className="spec-doc">
      <div className="wrap-narrow">
        <h1>Radical disclosure</h1>
        <p className="spec-meta">Updated December 2026 · This page states the project's interests plainly, so nobody has to dig for them.</p>

        <h2>Who runs this</h2>
        <p>
          First Party Truth and its specifications (corrections.txt, offers.txt, Dark Share and the Open Origin
          Codes) were invented and are maintained by Pierre Subeh, founder of X Firm, a publicity and marketing
          firm. That means the inventor of these marketing standards runs a marketing company. You should know
          that, and weigh it.
        </p>

        <h2>How the project relates to X Firm</h2>
        <ul>
          <li>
            X Firm clients may adopt these standards, and X Firm may sell implementation services around them.
            Any registry record belonging to an X Firm client is flagged as such in the registry data.
          </li>
          <li>
            The standards themselves are open, free, and identical for everyone. No client of any firm receives
            different treatment in any registry, validator, or published study.
          </li>
          <li>The founder does not ghost author records for third parties. Publishers author their own records.</li>
        </ul>

        <h2>What the project will not do, stated as promises</h2>
        <ul>
          <li>No certification fees, ever. Conformance is free and self declared, verified only by open tooling.</li>
          <li>No pay to play. Placement in registries and studies cannot be bought, by anyone, at any price.</li>
          <li>No data sales. Registry data is public domain; aggregate benchmark data is open access.</li>
          <li>No advertising on any standards property, including the free tools and guides on this site.</li>
        </ul>

        <h2>Money</h2>
        <p>
          The project currently generates no revenue and is funded by its inventor. If that changes (sponsorship,
          grants, a foundation), this page changes first, before any announcement.
        </p>

        <h2>Measurement and privacy</h2>
        <p>
          The four sites count page views and tool uses with Vercel Web Analytics, which sets no cookies and does
          not store IP addresses. For tools and the MCP server we record only which tool ran, its outcome (for
          example ready or not ready), and the name an MCP client reports for itself. We never record the domains,
          URLs or codes you check. Adoption numbers we publish come from these counts and from the public
          registries, and are reported raw. The source code for all four sites is public, so anyone can confirm this.
        </p>

        <h2>Disputes</h2>
        <p>
          Any organization named in any registry record or published study can dispute it at{' '}
          <a href="mailto:hello@xfirm.io">hello@xfirm.io</a>. Disputes are acknowledged within 48 hours, logged
          publicly, and resolved by evidence. Records that fail their evidence are removed and the removal is
          logged too.
        </p>
      </div>
    </main>
  );
}
