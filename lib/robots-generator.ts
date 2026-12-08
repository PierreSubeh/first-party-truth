// Builds a robots.txt from per bot allow/block choices. Shared by the
// generator (client) and the server rendered default output.
import { AI_BOTS, type AiBot } from './bots';

export type PresetId = 'allow-all' | 'search-not-training' | 'block-ai';

export const PRESETS: { id: PresetId; label: string; note: string }[] = [
  { id: 'allow-all', label: 'Allow all AI bots', note: 'Every AI search, answer and training crawler may fetch the site.' },
  {
    id: 'search-not-training',
    label: 'Allow AI search, block training',
    note: 'Search and user request bots may fetch pages; training crawlers and training control tokens are disallowed.',
  },
  {
    id: 'block-ai',
    label: 'Block all AI bots',
    note: 'Every AI bot is disallowed. Googlebot, Bingbot and Applebot stay allowed so the site remains in regular search.',
  },
];

export function presetChoices(id: PresetId): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const b of AI_BOTS) {
    if (id === 'allow-all') out[b.token] = true;
    else if (id === 'search-not-training') out[b.token] = b.purpose !== 'training';
    else out[b.token] = !!b.searchEngine;
  }
  return out;
}

export interface GenerateOptions {
  choices: Record<string, boolean>;
  /** Paths every crawler should stay out of, like /admin. Copied into every group. */
  privatePaths: string[];
  sitemapUrl: string;
  /** Write Allow groups for allowed bots too (clearer, and they keep working if the * group changes). */
  explicitAllow: boolean;
}

function cleanPaths(paths: string[]): string[] {
  return [...new Set(paths.map((p) => p.trim()).filter((p) => p.startsWith('/') && !/\s/.test(p)))];
}

export function generateRobots(opts: GenerateOptions): string {
  const paths = cleanPaths(opts.privatePaths);
  const blocked = AI_BOTS.filter((b) => opts.choices[b.token] === false);
  const allowed = AI_BOTS.filter((b) => opts.choices[b.token] !== false);
  const lines: string[] = [
    '# robots.txt with AI crawler rules',
    '# robots.txt is a request that well behaved crawlers follow. It is not access control,',
    '# and it does not override firewall, CDN or bot protection settings.',
    '',
  ];

  const group = (bots: AiBot[], rules: string[], comment: string) => {
    if (!bots.length) return;
    lines.push(`# ${comment}`);
    for (const b of bots) lines.push(`User-agent: ${b.token}`);
    lines.push(...rules, '');
  };

  group(blocked, ['Disallow: /'], 'Blocked AI and crawler bots');
  if (opts.explicitAllow) {
    // A named group replaces the * group for that bot, so private paths are repeated here.
    group(allowed, [...paths.map((p) => `Disallow: ${p}`), 'Allow: /'], 'Allowed bots (private paths repeated, because a named group replaces the * group)');
  }
  lines.push('# Everyone else');
  lines.push('User-agent: *');
  for (const p of paths) lines.push(`Disallow: ${p}`);
  lines.push('Allow: /', '');

  const sm = opts.sitemapUrl.trim();
  if (sm && /^https?:\/\/\S+$/i.test(sm)) lines.push(`Sitemap: ${sm}`);
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
}

export const DEFAULT_PRESET: PresetId = 'search-not-training';

export function defaultRobots(): string {
  return generateRobots({
    choices: presetChoices(DEFAULT_PRESET),
    privatePaths: [],
    sitemapUrl: 'https://example.com/sitemap.xml',
    explicitAllow: true,
  });
}
