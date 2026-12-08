// robots.txt evaluation following RFC 9309 and Google's documented behavior:
// groups are selected by case insensitive product token, all groups naming the
// same token are merged, the wildcard group applies only when no group names
// the token, and the longest matching path pattern wins (Allow wins a tie).

export interface RobotsRule {
  type: 'allow' | 'disallow';
  pattern: string;
}

export interface RobotsGroup {
  agents: string[];
  rules: RobotsRule[];
}

export interface ParsedRobots {
  groups: RobotsGroup[];
  sitemaps: string[];
}

export function parseRobots(text: string): ParsedRobots {
  const groups: RobotsGroup[] = [];
  const sitemaps: string[] = [];
  let current: RobotsGroup | null = null;
  let lastWasAgent = false;

  for (const rawLine of text.replace(/^﻿/, '').split(/\r\n|\r|\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();

    if (key === 'user-agent') {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    if (key === 'sitemap') {
      if (value) sitemaps.push(value);
      continue;
    }
    if (key === 'allow' || key === 'disallow') {
      lastWasAgent = false;
      if (!current) continue; // rules before any user-agent line are ignored
      if (!value) continue; // an empty Disallow means nothing is disallowed
      current.rules.push({ type: key, pattern: value });
      continue;
    }
    // Other keys (crawl-delay and friends) are ignored: they neither end nor start a group.
  }
  return { groups, sitemaps };
}

function agentMatches(agentValue: string, token: string): boolean {
  // Only the product token part counts: "googlebot/2.1" names googlebot.
  const name = agentValue.split(/[\/\s]/)[0];
  return name === token.toLowerCase();
}

function patternToRegex(pattern: string): RegExp {
  const anchored = pattern.endsWith('$');
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const escaped = body
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${escaped}${anchored ? '$' : ''}`);
}

export interface RobotsDecision {
  allowed: boolean;
  /** The group that applied: a named group, the * group, or none at all. */
  source: 'specific' | 'wildcard' | 'none';
  /** The winning rule as written, like "Disallow: /". Null when no rule matched. */
  rule: string | null;
  /** When a fallback token was used (Applebot follows Googlebot rules). */
  via?: string;
}

export function evaluateRobots(parsed: ParsedRobots, token: string, path = '/', fallbackToken?: string): RobotsDecision {
  let matched = parsed.groups.filter((g) => g.agents.some((a) => agentMatches(a, token)));
  let source: RobotsDecision['source'] = 'specific';
  let via: string | undefined;

  if (!matched.length && fallbackToken) {
    const fb = parsed.groups.filter((g) => g.agents.some((a) => agentMatches(a, fallbackToken)));
    if (fb.length) {
      matched = fb;
      via = fallbackToken;
    }
  }
  if (!matched.length) {
    matched = parsed.groups.filter((g) => g.agents.includes('*'));
    source = matched.length ? 'wildcard' : 'none';
  }

  if (path === '/robots.txt') return { allowed: true, source, rule: null, via };

  let best: RobotsRule | null = null;
  for (const group of matched) {
    for (const rule of group.rules) {
      let re: RegExp;
      try {
        re = patternToRegex(rule.pattern);
      } catch {
        continue;
      }
      if (!re.test(path)) continue;
      if (
        !best ||
        rule.pattern.length > best.pattern.length ||
        (rule.pattern.length === best.pattern.length && rule.type === 'allow' && best.type === 'disallow')
      ) {
        best = rule;
      }
    }
  }

  if (!best) return { allowed: true, source, rule: null, via };
  return {
    allowed: best.type === 'allow',
    source,
    rule: `${best.type === 'allow' ? 'Allow' : 'Disallow'}: ${best.pattern}`,
    via,
  };
}
