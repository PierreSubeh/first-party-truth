'use client';

import { useMemo, useState } from 'react';
import { AI_BOTS, type BotPurpose } from '@/lib/bots';
import { PRESETS, presetChoices, generateRobots, DEFAULT_PRESET, type PresetId } from '@/lib/robots-generator';
import CopyButton from './copy-button';

const GROUPS: { purpose: BotPurpose; title: string }[] = [
  { purpose: 'search', title: 'Search engines and AI search' },
  { purpose: 'user', title: 'Fetches on user request' },
  { purpose: 'training', title: 'Training crawlers and training control tokens' },
];

export default function RobotsGenerator() {
  const [preset, setPreset] = useState<PresetId | 'custom'>(DEFAULT_PRESET);
  const [choices, setChoices] = useState<Record<string, boolean>>(() => presetChoices(DEFAULT_PRESET));
  const [paths, setPaths] = useState('');
  const [sitemap, setSitemap] = useState('https://example.com/sitemap.xml');
  const [explicitAllow, setExplicitAllow] = useState(true);

  const output = useMemo(
    () => generateRobots({ choices, privatePaths: paths.split(/[\n,]+/), sitemapUrl: sitemap, explicitAllow }),
    [choices, paths, sitemap, explicitAllow],
  );

  const engineBlocked = AI_BOTS.filter((b) => b.searchEngine && choices[b.token] === false);

  return (
    <div className="instrument">
      <div className="instrument-head">
        <span>robots.txt generator</span>
        <span>{preset === 'custom' ? 'Custom' : 'Preset'}</span>
      </div>
      <div className="instrument-body">
        <div className="preset-row" role="group" aria-label="Presets">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`btn${preset === p.id ? ' active' : ''}`}
              aria-pressed={preset === p.id}
              onClick={() => {
                setPreset(p.id);
                setChoices(presetChoices(p.id));
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="instrument-hint" style={{ marginTop: 0 }}>
          {preset === 'custom' ? 'Custom selection.' : PRESETS.find((p) => p.id === preset)?.note}
        </p>

        <div className="two-col" style={{ gap: 36, marginTop: 18 }}>
          <div>
            {GROUPS.map((g) => (
              <div key={g.purpose}>
                <span className="group-title">{g.title}</span>
                <div className="bot-toggles">
                  {AI_BOTS.filter((b) => b.purpose === g.purpose).map((b) => (
                    <label className="bot-toggle" key={b.token}>
                      <input
                        type="checkbox"
                        checked={choices[b.token] !== false}
                        onChange={(e) => {
                          setPreset('custom');
                          setChoices((c) => ({ ...c, [b.token]: e.target.checked }));
                        }}
                      />
                      <span className="bt-name">
                        {b.token}
                        <span className="bt-meta">
                          {b.company} · {b.purposeLabel}
                          {b.userInitiated ? ' · may not follow robots.txt' : ''}
                        </span>
                      </span>
                      <span className={`tag ${choices[b.token] !== false ? 'ok' : 'bad'}`}>
                        {choices[b.token] !== false ? 'Allow' : 'Block'}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div>
            <div className="field" style={{ marginTop: 22 }}>
              <label htmlFor="rg-paths">Private paths for every crawler</label>
              <textarea id="rg-paths" rows={3} placeholder={'/admin\n/api'} value={paths} onChange={(e) => setPaths(e.target.value)} />
              <div className="hint">One per line. Repeated in every group, because a bot with its own group ignores the * group.</div>
            </div>
            <div className="field">
              <label htmlFor="rg-sitemap">Sitemap URL</label>
              <input id="rg-sitemap" type="url" value={sitemap} onChange={(e) => setSitemap(e.target.value)} />
            </div>
            <label className="bot-toggle" style={{ borderTop: '1px solid var(--hairline)' }}>
              <input type="checkbox" checked={explicitAllow} onChange={(e) => setExplicitAllow(e.target.checked)} />
              <span className="bt-name" style={{ fontWeight: 400, fontFamily: 'var(--sans)', fontSize: 14 }}>
                Write explicit Allow groups for allowed bots
              </span>
              <span />
            </label>
            {engineBlocked.length ? (
              <div className="verdict fail" style={{ fontSize: 13 }}>
                You are blocking {engineBlocked.map((b) => b.token).join(', ')}. That removes the site from those search engines, not
                only from AI features.
              </div>
            ) : null}
            <div className="code-wrap" style={{ marginTop: 18 }}>
              <span className="code-label">robots.txt</span>
              <textarea className="gen-output" readOnly value={output} aria-label="Generated robots.txt" spellCheck={false} />
              <CopyButton text={output} />
            </div>
            <p className="instrument-hint">Save as robots.txt at the root of your domain, then check it with the AI visibility checker.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
