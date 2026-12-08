// The free tools on this site: one place for paths, names and blurbs, used by
// the home page, the guides index, the sitemap, llms.txt and /agents.
export interface ToolMeta {
  path: string;
  name: string;
  blurb: string;
  /** Public HTTP API behind the tool, if any. */
  api?: string;
}

export const TOOLS: ToolMeta[] = [
  {
    path: '/ai-visibility-checker',
    name: 'AI visibility checker',
    blurb:
      'See the exact text a crawler without JavaScript receives from your site, robots.txt access for each major AI and search crawler, and a fix for every problem.',
    api: '/api/preflight?domain=example.com',
  },
  {
    path: '/llms-txt-generator',
    name: 'llms.txt generator',
    blurb: 'Draft an llms.txt file from your sitemap or a list of URLs, with an honest note on what the file does and does not do.',
    api: '/api/llms-txt?domain=example.com',
  },
  {
    path: '/robots-txt-ai-bots',
    name: 'robots.txt for AI bots',
    blurb: 'Allow or block GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot and the rest, with every user agent sourced from vendor documentation.',
  },
];
