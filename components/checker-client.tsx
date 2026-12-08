'use client';

import { useEffect, useRef, useState } from 'react';
import type { PreflightReport } from '@/lib/preflight';
import PreflightReportView from './preflight-report';

function cleanDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/[/?#].*$/, '')
    .replace(/\.$/, '');
}

export default function CheckerClient({
  initialUrl,
  siteUrl,
  serverReport,
  serverError,
}: {
  initialUrl: string;
  siteUrl: string;
  serverReport?: PreflightReport | null;
  serverError?: string | null;
}) {
  const [value, setValue] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<PreflightReport | null>(serverReport ?? null);
  const [error, setError] = useState<string | null>(serverError ?? null);
  const started = useRef(false);

  async function run(raw: string) {
    const domain = cleanDomain(raw);
    if (!domain) return;
    setBusy(true);
    setError(null);
    setReport(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('url', domain);
      url.searchParams.delete('view');
      window.history.replaceState(null, '', url.toString());
    } catch {
      /* history unavailable */
    }
    try {
      const res = await fetch(`/api/preflight?domain=${encodeURIComponent(domain)}`);
      const data = await res.json();
      if (!res.ok) setError(data.error || 'The check failed. Try again.');
      else setReport(data as PreflightReport);
    } catch {
      setError('The check did not finish. The site may be slow to respond; try again.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (initialUrl && !serverReport && !serverError) void run(initialUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const domainForShare = report?.domain ?? cleanDomain(value);
  const shareUrl = `${siteUrl}/ai-visibility-checker?url=${encodeURIComponent(domainForShare)}`;

  return (
    <div className="instrument" id="checker">
      <div className="instrument-head">
        <span>AI visibility checker</span>
        <span>{busy ? 'Reading' : report ? 'Reading complete' : 'Ready'}</span>
      </div>
      <div className="instrument-body">
        <form
          className="checker-form"
          action="/ai-visibility-checker"
          method="get"
          onSubmit={(e) => {
            e.preventDefault();
            void run(value);
          }}
        >
          <input
            type="text"
            name="url"
            className="instrument-input"
            aria-label="Website to check"
            placeholder="example.com"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            required
          />
          <noscript>
            <input type="hidden" name="view" value="html" />
          </noscript>
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? 'Checking' : 'Check site'}
          </button>
        </form>
        <div className="instrument-hint">
          Homepage plus up to 3 sitemap pages · no JavaScript executed · nothing stored · results cached 10 minutes
        </div>
      </div>
      {busy ? (
        <div className="instrument-status">
          Fetching {cleanDomain(value)} without JavaScript, reading robots.txt and sampling the sitemap. This takes 5 to 30 seconds.
        </div>
      ) : null}
      {error ? <div className="instrument-status err">{error}</div> : null}
      {report ? <PreflightReportView report={report} siteUrl={siteUrl} shareUrl={shareUrl} /> : null}
    </div>
  );
}
