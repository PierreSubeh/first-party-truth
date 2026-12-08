'use client';

import { useState } from 'react';
import CopyButton from './copy-button';

interface Result {
  site: string;
  source: string;
  pages: { url: string; title: string; description: string }[];
  skipped: { url: string; reason: string }[];
  notes: string[];
  llms_txt: string;
}

const EXAMPLE = `# Example Company

> One or two sentences on what the site is and who it serves.

## Pages

- [Pricing](https://example.com/pricing): Plans and what each includes
- [About](https://example.com/about): Who runs the company

## Optional

- [Privacy policy](https://example.com/privacy)
`;

export default function LlmsGenerator() {
  const [mode, setMode] = useState<'sitemap' | 'urls'>('sitemap');
  const [domain, setDomain] = useState('');
  const [urls, setUrls] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [text, setText] = useState(EXAMPLE);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const res =
        mode === 'sitemap'
          ? await fetch(`/api/llms-txt?domain=${encodeURIComponent(domain.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, ''))}`)
          : await fetch('/api/llms-txt', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ urls: urls.split(/\s+/).filter(Boolean) }),
            });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'The site could not be read.');
      } else {
        setResult(data);
        setText(data.llms_txt);
      }
    } catch {
      setError('The request did not finish. Large or slow sites can time out; try pasting fewer URLs.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="instrument">
      <div className="instrument-head">
        <span>llms.txt generator</span>
        <span>{busy ? 'Reading' : result ? 'Draft ready' : 'Ready'}</span>
      </div>
      <div className="instrument-body">
        <div className="preset-row" role="group" aria-label="Source">
          <button type="button" className={`btn${mode === 'sitemap' ? ' active' : ''}`} aria-pressed={mode === 'sitemap'} onClick={() => setMode('sitemap')}>
            Read my sitemap
          </button>
          <button type="button" className={`btn${mode === 'urls' ? ' active' : ''}`} aria-pressed={mode === 'urls'} onClick={() => setMode('urls')}>
            Paste URLs
          </button>
        </div>
        <form
          action="/api/llms-txt"
          method="get"
          onSubmit={(e) => {
            e.preventDefault();
            void run();
          }}
        >
          {mode === 'sitemap' ? (
            <div className="checker-form">
              <input
                className="instrument-input"
                type="text"
                name="domain"
                aria-label="Domain"
                placeholder="example.com"
                inputMode="url"
                autoCapitalize="none"
                spellCheck={false}
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                required
              />
              <noscript>
                <input type="hidden" name="format" value="text" />
              </noscript>
              <button className="btn primary" type="submit" disabled={busy}>
                {busy ? 'Reading' : 'Generate'}
              </button>
            </div>
          ) : (
            <div>
              <div className="field" style={{ marginBottom: 12 }}>
                <label htmlFor="llms-urls">URLs on one site, one per line (up to 40)</label>
                <textarea id="llms-urls" rows={6} value={urls} onChange={(e) => setUrls(e.target.value)} placeholder={'https://example.com/\nhttps://example.com/pricing'} />
              </div>
              <button className="btn primary" type="submit" disabled={busy}>
                {busy ? 'Reading' : 'Generate'}
              </button>
            </div>
          )}
        </form>
        <div className="instrument-hint">Reads titles and meta descriptions from public pages. Up to 40 pages. Results cached 10 minutes, then discarded.</div>
      </div>
      {error ? <div className="instrument-status err">{error}</div> : null}
      <div className="report-section" style={{ borderTop: '1px solid var(--hairline-dark)' }}>
        {result ? (
          <p className="sub">
            {result.pages.length} page(s) from {result.site}
            {result.skipped.length ? `, ${result.skipped.length} skipped (${result.skipped.slice(0, 3).map((s) => s.reason).join('; ')})` : ''}.{' '}
            {result.notes.join(' ')} Edit the draft below: an llms.txt is meant to be short and curated, not a copy of the sitemap.
          </p>
        ) : (
          <p className="sub">Example of the format. Generate a draft from your site, then edit it by hand.</p>
        )}
        <div className="code-wrap" style={{ marginTop: 8 }}>
          <span className="code-label">llms.txt</span>
          <textarea className="gen-output" value={text} onChange={(e) => setText(e.target.value)} aria-label="llms.txt draft" spellCheck={false} />
          <CopyButton text={text} />
        </div>
      </div>
    </div>
  );
}
