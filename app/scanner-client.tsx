'use client';

import { useState } from 'react';
import { FAMILY } from '@/lib/family';

interface SpecResult {
  grade: string;
  file_found?: boolean;
  page_status?: number;
  records?: number | null;
  no_active_codes?: boolean | null;
  live_offers?: number | null;
  retired_codes?: number | null;
  note?: string;
}

interface ScanResult {
  domain: string;
  scanned_at: string;
  corrections: SpecResult;
  offers: SpecResult;
  ooc: SpecResult;
  error?: string;
}

function gradeLabel(grade: string): { label: string; cls: string } {
  switch (grade) {
    case 'adopted':
      return { label: 'Adopted', cls: 'pass' };
    case 'file-invalid':
      return { label: 'Invalid file', cls: 'fail' };
    case 'page-only':
      return { label: 'Page only', cls: 'na' };
    case 'not-detectable':
      return { label: 'Survey side', cls: 'na' };
    default:
      return { label: 'Not adopted', cls: 'fail' };
  }
}

export default function ScannerClient() {
  const [domain, setDomain] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function scan() {
    const d = domain.trim();
    if (!d) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`/api/scan?domain=${encodeURIComponent(d)}`);
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Scan failed.');
      else setResult(data);
    } catch {
      setError('Scan failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const rows = result
    ? ([
        {
          key: 'corrections',
          spec: FAMILY.corrections,
          r: result.corrections,
          detail:
            result.corrections.grade === 'adopted'
              ? `${result.corrections.records} correction record(s) on file`
              : 'No machine readable corrections desk',
          cta: 'Create a corrections desk',
          ctaUrl: `${FAMILY.corrections.url}/wizard`,
        },
        {
          key: 'offers',
          spec: FAMILY.offers,
          r: result.offers,
          detail:
            result.offers.grade === 'adopted'
              ? result.offers.no_active_codes
                ? 'Asserts no active public codes, with authority'
                : `${result.offers.live_offers ?? 0} live offer(s), ${result.offers.retired_codes ?? 0} retired code(s)`
              : 'No promo truth file. Coupon sites and AI answers speak for this brand unchallenged.',
          cta: 'Generate an offers file',
          ctaUrl: `${FAMILY.offers.url}/generator`,
        },
        {
          key: 'ooc',
          spec: FAMILY.darkshare,
          r: result.ooc,
          detail: 'Not crawlable by design. Adopt by standardizing the post purchase question.',
          cta: 'Compute your Dark Share',
          ctaUrl: `${FAMILY.darkshare.url}/calculator`,
        },
      ] as const)
    : [];

  return (
    <div className="instrument" style={{ maxWidth: 880 }}>
      <div className="instrument-head">
        <span>First Party Truth · Domain instrument</span>
        <span>{result ? 'READING COMPLETE' : busy ? 'READING' : 'READY'}</span>
      </div>
      <div className="instrument-body">
        <div style={{ display: 'flex', gap: 10 , flexWrap: 'wrap' }}>
          <input
            type="text"
            className="instrument-input"
            aria-label="Domain to scan"
            placeholder="example.com"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && scan()}
          />
          <button className="btn primary" onClick={scan} disabled={busy}>
            {busy ? 'Reading' : 'Read domain'}
          </button>
        </div>
        {error ? <div className="verdict fail">{error}</div> : null}
        {result ? (
          <div style={{ marginTop: 26, borderTop: '1px solid var(--hairline-dark)' }}>
            {rows.map(({ key, spec, r, detail, cta, ctaUrl }) => {
              const g = gradeLabel(r.grade);
              return (
                <div className="readout" key={key}>
                  <div className="r-spec">
                    {spec.name}
                    <small>{spec.tagline}</small>
                  </div>
                  <div className="r-detail">
                    {detail}
                    {r.grade !== 'adopted' ? (
                      <div style={{ marginTop: 10 }}>
                        <a className="btn" style={{ padding: '8px 14px', fontSize: 12.5 }} href={ctaUrl}>
                          {cta}
                        </a>
                      </div>
                    ) : null}
                  </div>
                  <div className={`r-mark ${g.cls}`}>{g.label}</div>
                </div>
              );
            })}
            <div
              style={{
                padding: '14px 20px',
                fontFamily: 'var(--mono)',
                fontSize: 11.5,
                color: 'var(--ink-faint)',
                borderTop: '1px solid var(--hairline)',
              }}
            >
              Read {result.domain} at {result.scanned_at}. Live well known locations only. Nothing is stored.
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
