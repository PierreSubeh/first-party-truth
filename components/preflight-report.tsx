// Result view for the AI visibility checker. No hooks, so the same markup is
// rendered by the server (JavaScript disabled view) and by the client.
import type { PreflightReport, PreflightCheck } from '@/lib/preflight';

const STACK_NAMES: Record<string, string> = {
  lovable: 'Lovable',
  nextjs: 'Next.js',
  vite: 'Vite single page app',
  'create-react-app': 'Create React App',
  replit: 'Replit hosted app',
  framer: 'Framer',
  wordpress: 'WordPress',
  webflow: 'Webflow',
  wix: 'Wix',
  shopify: 'Shopify',
  squarespace: 'Squarespace',
};

const MARK: Record<PreflightCheck['status'], { text: string; cls: string }> = {
  pass: { text: 'Pass', cls: 'pass' },
  warn: { text: 'Check', cls: 'warn' },
  fail: { text: 'Fix', cls: 'fail' },
};

/** Internal guide links are made relative so they work on any deployment. */
function localHref(url: string, siteUrl: string): string {
  return url.startsWith(siteUrl) ? url.slice(siteUrl.length) || '/' : url;
}

function Readout({ c, siteUrl }: { c: PreflightCheck; siteUrl: string }) {
  const m = MARK[c.status];
  return (
    <div className="readout">
      <div className="r-spec">{c.label}</div>
      <div className="r-detail">
        {c.detail}
        {c.fix && c.status !== 'pass' ? (
          <div className="r-fix">
            <b>Fix</b>
            {c.fix}
          </div>
        ) : null}
        {c.guide && c.status !== 'pass' ? (
          <a className="r-guide" href={localHref(c.guide.url, siteUrl)}>
            Guide: {c.guide.title}
          </a>
        ) : null}
      </div>
      <div className={`r-mark ${m.cls}`}>{m.text}</div>
    </div>
  );
}

function sourceText(source: string): string {
  switch (source) {
    case 'specific':
      return 'Named group';
    case 'wildcard':
      return 'User-agent: * group';
    case 'none':
      return 'No matching group';
    case 'no-robots-file':
      return 'No robots.txt';
    default:
      return 'robots.txt unreachable';
  }
}

export default function PreflightReportView({
  report,
  siteUrl,
  shareUrl,
}: {
  report: PreflightReport;
  siteUrl: string;
  shareUrl: string;
}) {
  const problems = report.checks.filter((c) => c.status !== 'pass').sort((a, b) => (a.status === b.status ? 0 : a.status === 'fail' ? -1 : 1));
  const passed = report.checks.filter((c) => c.status === 'pass');
  const stack = report.detected_stack ? STACK_NAMES[report.detected_stack] ?? report.detected_stack : 'Not identified';
  const wordsCls = report.word_count < 30 ? 'bad' : report.word_count < 120 ? 'mid' : 'ok';
  const aiSearch = report.bots.filter((b) => b.purpose === 'search' || b.purpose === 'user');
  const allowedSearch = aiSearch.filter((b) => b.allowed).length;

  return (
    <div className="report" aria-live="polite">
      <div className={`verdict-band v-${report.verdict}`}>
        <span className="v-kicker">Readability verdict</span>
        <div className="v-label">{report.verdict_label}</div>
        <div className="v-domain">
          {report.final_url} · checked {report.checked_at.replace('T', ' ').slice(0, 16)} UTC
        </div>
        {report.refusal_reason ? <p className="v-guidance">{report.refusal_reason}</p> : null}
        <p className="v-guidance">{report.guidance}</p>
      </div>

      <div className="gauge-row">
        <div className="gauge">
          <span className="g-label">Words without JS</span>
          <span className={`g-value ${wordsCls}`}>{report.word_count.toLocaleString('en-US')}</span>
        </div>
        <div className="gauge">
          <span className="g-label">Checks</span>
          <span className="g-value small">
            {report.score.pass} pass · {report.score.warn} check · {report.score.fail} fix
          </span>
        </div>
        <div className="gauge">
          <span className="g-label">Search and answer bots allowed</span>
          <span className={`g-value ${report.bots.length && allowedSearch < aiSearch.length ? 'mid' : 'ok'}`}>
            {report.bots.length ? `${allowedSearch} of ${aiSearch.length}` : 'n/a'}
          </span>
        </div>
        <div className="gauge">
          <span className="g-label">Detected stack</span>
          <span className="g-value small">{stack}</span>
        </div>
      </div>

      {problems.length ? (
        <div className="report-section">
          <h3>What to fix</h3>
          <p className="sub">Failed checks first. Each one has a plain fix and a guide that walks through it.</p>
          {problems.map((c) => (
            <Readout key={c.id} c={c} siteUrl={siteUrl} />
          ))}
        </div>
      ) : (
        <div className="report-section">
          <h3>Nothing to fix</h3>
          <p className="sub">Every check passed. Confirm how Google sees the page with URL Inspection in Search Console.</p>
        </div>
      )}

      {passed.length ? (
        <div className="report-section">
          <details className="fold">
            <summary>Passed checks ({passed.length})</summary>
            <div className="fold-body">
              {passed.map((c) => (
                <Readout key={c.id} c={c} siteUrl={siteUrl} />
              ))}
            </div>
          </details>
        </div>
      ) : null}

      <div className="report-section">
        <h3>What a fetch without JavaScript received</h3>
        <p className="sub">
          The visible text of the homepage HTML exactly as it arrived, before any script ran
          {report.no_js_text_truncated ? ', first 600 words' : ''}. Crawlers that do not render JavaScript work from this.
          {report.title ? ` Title tag: "${report.title}".` : ' No title tag.'}
        </p>
        <details className="fold">
          <summary>Show the text ({report.word_count.toLocaleString('en-US')} words)</summary>
          <div className="fold-body">
            <div className="nojs-text">{report.no_js_text || '(no visible text at all)'}</div>
          </div>
        </details>
      </div>

      {report.bots.length ? (
        <div className="report-section">
          <h3>robots.txt access, bot by bot</h3>
          <p className="sub">
            Whether robots.txt lets each crawler fetch the homepage, using per bot group matching. Status of robots.txt:{' '}
            {report.robots_txt_status || 'no response'}. Some vendors say their user initiated fetchers may not follow robots.txt.
          </p>
          <div className="table-scroll">
            <table className="data">
              <thead>
                <tr>
                  <th>Bot</th>
                  <th>Company</th>
                  <th>Purpose</th>
                  <th>Homepage</th>
                  <th>Rule applied</th>
                  <th>Docs</th>
                </tr>
              </thead>
              <tbody>
                {report.bots.map((b) => (
                  <tr key={b.token}>
                    <td className="mono">{b.token}</td>
                    <td>{b.company}</td>
                    <td>{b.purpose_label}</td>
                    <td>
                      <span className={`tag ${b.allowed ? 'ok' : 'bad'}`}>{b.allowed ? 'Allowed' : 'Blocked'}</span>
                    </td>
                    <td className="mono">
                      {b.rule ?? '(none)'}
                      <br />
                      <span style={{ color: 'var(--ink-faint)', fontSize: 11.5 }}>{sourceText(b.source)}</span>
                    </td>
                    <td>{b.docs ? <a href={b.docs} rel="noopener">Vendor docs</a> : 'None published'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {report.sampled_pages.length ? (
        <div className="report-section">
          <h3>Pages sampled from the sitemap</h3>
          <div className="table-scroll">
            <table className="data narrow">
              <thead>
                <tr>
                  <th>URL</th>
                  <th>Status</th>
                  <th>Words without JS</th>
                </tr>
              </thead>
              <tbody>
                {report.sampled_pages.map((p) => (
                  <tr key={p.url}>
                    <td className="mono">{p.url}</td>
                    <td>{p.status || p.note || 'error'}</td>
                    <td>{p.words}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div className="report-section">
        <div className="plaque disclosure-plaque">
          <span className="plaque-label">How this check works, and its limits</span>
          <p>{report.disclosure}</p>
          <p>
            Ground truth:{' '}
            {report.ground_truth.map((g, i) => (
              <span key={g.url}>
                {i ? ' and ' : ''}
                <a href={g.url} rel="noopener">
                  {g.name}
                </a>
              </span>
            ))}
            .
          </p>
          <div className="ua-line">User agent: {report.user_agent}</div>
          {report.comparison ? (
            <div className="ua-line">
              Comparison fetch ({report.comparison.status || 'no response'}, {report.comparison.words} words): {report.comparison.note}
            </div>
          ) : null}
          <div className="ua-line">Share this result: {shareUrl}</div>
        </div>
      </div>
    </div>
  );
}
