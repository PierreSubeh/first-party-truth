// Registry of AI and search crawler user agent tokens.
// Every description, purpose and robots.txt statement below is taken from the
// vendor's own documentation, linked in `docs`, as read in September 2026.
// Where a vendor publishes no documentation, `docs` is null and we say so.

export type BotPurpose = 'search' | 'user' | 'training';

export interface AiBot {
  token: string;
  company: string;
  purpose: BotPurpose;
  /** Short human label for the purpose column. */
  purposeLabel: string;
  /** What the vendor says the bot is for, paraphrased from its docs. */
  description: string;
  /** What the vendor docs say about robots.txt. */
  robots: string;
  /** True when the vendor says robots.txt may not apply to this agent. */
  userInitiated?: boolean;
  /** Robots.txt token only, no separate fetcher (Google-Extended, Applebot-Extended). */
  controlToken?: boolean;
  /** Classic search engine crawler that also feeds AI features. Blocking it removes you from that search engine. */
  searchEngine?: boolean;
  /** Included in the per bot robots.txt table of the checker. */
  core: boolean;
  /** Example user agent string, only where the vendor documents one. */
  uaExample?: string;
  docs: string | null;
}

export const OPENAI_DOCS = 'https://developers.openai.com/api/docs/bots';
export const ANTHROPIC_DOCS =
  'https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler';
export const PERPLEXITY_DOCS = 'https://docs.perplexity.ai/docs/resources/perplexity-crawlers';
export const GOOGLE_CRAWLERS_DOCS = 'https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers';
export const GOOGLEBOT_DOCS = 'https://developers.google.com/search/docs/crawling-indexing/googlebot';
export const BING_DOCS = 'https://www.bing.com/webmasters/help/which-crawlers-does-bing-use-8c184ec0';
export const APPLE_DOCS = 'https://support.apple.com/en-us/119829';
export const CCBOT_DOCS = 'https://commoncrawl.org/ccbot';
export const META_DOCS = 'https://developers.facebook.com/docs/sharing/webmasters/web-crawlers';

export const AI_BOTS: AiBot[] = [
  {
    token: 'GPTBot',
    uaExample: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.4; +https://openai.com/gptbot',
    company: 'OpenAI',
    purpose: 'training',
    purposeLabel: 'Model training',
    description:
      'Crawls content that may be used to train OpenAI generative AI foundation models. Disallowing it signals that your content should not be used for training.',
    robots: 'Respects robots.txt. Independent of OAI-SearchBot.',
    core: true,
    docs: OPENAI_DOCS,
  },
  {
    token: 'OAI-SearchBot',
    uaExample: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36; compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot',
    company: 'OpenAI',
    purpose: 'search',
    purposeLabel: 'AI search',
    description:
      'Surfaces websites in ChatGPT search features. OpenAI says sites opted out of OAI-SearchBot will not be shown in ChatGPT search answers, though they can still appear as navigational links.',
    robots: 'Respects robots.txt. OpenAI notes changes can take about 24 hours to apply.',
    core: true,
    docs: OPENAI_DOCS,
  },
  {
    token: 'ChatGPT-User',
    uaExample: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot',
    company: 'OpenAI',
    purpose: 'user',
    purposeLabel: 'Fetch on user request',
    description:
      'Visits a page when a ChatGPT or Custom GPT user asks something that needs it. Not used for automatic crawling and not used to decide Search inclusion.',
    robots: 'OpenAI says robots.txt rules may not apply because a user initiates the request.',
    userInitiated: true,
    core: true,
    docs: OPENAI_DOCS,
  },
  {
    token: 'ClaudeBot',
    company: 'Anthropic',
    purpose: 'training',
    purposeLabel: 'Model training',
    description:
      'Collects web content that could contribute to training Anthropic generative AI models. Restricting it signals that future materials should be excluded from training datasets.',
    robots: 'Respects robots.txt, including Crawl-delay.',
    core: true,
    docs: ANTHROPIC_DOCS,
  },
  {
    token: 'Claude-SearchBot',
    company: 'Anthropic',
    purpose: 'search',
    purposeLabel: 'AI search',
    description:
      'Navigates the web to improve search result quality for Claude users. Anthropic says disabling it may reduce your visibility in user search results.',
    robots: 'Respects robots.txt.',
    core: true,
    docs: ANTHROPIC_DOCS,
  },
  {
    token: 'Claude-User',
    company: 'Anthropic',
    purpose: 'user',
    purposeLabel: 'Fetch on user request',
    description:
      'Retrieves pages when a Claude user asks a question. Anthropic says disabling it prevents retrieval in response to user queries.',
    robots: 'Anthropic states its bots honor robots.txt, and that Claude-User lets you control these user initiated requests.',
    userInitiated: true,
    core: true,
    docs: ANTHROPIC_DOCS,
  },
  {
    token: 'PerplexityBot',
    uaExample: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)',
    company: 'Perplexity',
    purpose: 'search',
    purposeLabel: 'AI search',
    description:
      'Surfaces and links websites in Perplexity search results. Perplexity says it is not used to crawl content for AI foundation models.',
    robots: 'Respects robots.txt. Perplexity notes changes can take up to 24 hours.',
    core: true,
    docs: PERPLEXITY_DOCS,
  },
  {
    token: 'Perplexity-User',
    uaExample: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)',
    company: 'Perplexity',
    purpose: 'user',
    purposeLabel: 'Fetch on user request',
    description:
      'Visits a page when a Perplexity user asks a question, to answer it and link the page. Not used for crawling or training.',
    robots: 'Perplexity says this fetcher generally ignores robots.txt because a user requested the fetch.',
    userInitiated: true,
    core: true,
    docs: PERPLEXITY_DOCS,
  },
  {
    token: 'Google-Extended',
    company: 'Google',
    purpose: 'training',
    purposeLabel: 'Gemini training and grounding',
    description:
      'A robots.txt control token, not a separate crawler. It governs whether content Google crawls may be used to train future Gemini models and for grounding in Gemini Apps and Vertex AI. Google says it does not affect inclusion or ranking in Google Search.',
    robots: 'Control token honored in robots.txt. Crawling itself is done by existing Google user agents.',
    controlToken: true,
    core: true,
    docs: GOOGLE_CRAWLERS_DOCS,
  },
  {
    token: 'Googlebot',
    company: 'Google',
    purpose: 'search',
    purposeLabel: 'Search engine',
    description:
      'Crawls for Google Search. Google documents that AI Overviews and AI Mode draw on pages indexed for Search, so Googlebot access is the control for those features too. Googlebot renders JavaScript.',
    robots: 'Respects robots.txt. Blocking it removes pages from Google Search.',
    searchEngine: true,
    core: true,
    docs: GOOGLEBOT_DOCS,
  },
  {
    token: 'Bingbot',
    company: 'Microsoft',
    purpose: 'search',
    purposeLabel: 'Search engine',
    description: 'The standard crawler for Bing search. Bing Webmaster Tools and IndexNow are the documented ways to tell Bing about new or changed URLs.',
    robots: 'Respects robots.txt. Blocking it removes pages from Bing.',
    searchEngine: true,
    core: true,
    docs: BING_DOCS,
  },
  {
    token: 'Applebot',
    company: 'Apple',
    purpose: 'search',
    purposeLabel: 'Search engine',
    description:
      'Powers search features in Spotlight, Siri and Safari. Apple says Applebot may render pages in a browser. If robots.txt does not mention Applebot but mentions Googlebot, Applebot follows the Googlebot rules.',
    robots: 'Respects robots.txt. Falls back to Googlebot rules when not named.',
    searchEngine: true,
    core: false,
    docs: APPLE_DOCS,
  },
  {
    token: 'Applebot-Extended',
    company: 'Apple',
    purpose: 'training',
    purposeLabel: 'Model training',
    description:
      'A robots.txt control token. Disallowing it opts content out of training Apple foundation models, while Applebot can still crawl for Spotlight, Siri and Safari.',
    robots: 'Control token honored in robots.txt.',
    controlToken: true,
    core: true,
    docs: APPLE_DOCS,
  },
  {
    token: 'CCBot',
    uaExample: 'CCBot/2.0 (https://commoncrawl.org/faq/)',
    company: 'Common Crawl',
    purpose: 'training',
    purposeLabel: 'Open dataset (widely used for training)',
    description:
      'Builds the Common Crawl open web archive, which is commonly used as training data by third parties. Common Crawl warns that other crawlers sometimes falsely identify as CCBot.',
    robots: 'Respects robots.txt.',
    core: true,
    docs: CCBOT_DOCS,
  },
  {
    token: 'meta-externalagent',
    uaExample: 'meta-externalagent/1.1',
    company: 'Meta',
    purpose: 'training',
    purposeLabel: 'Model training and indexing',
    description:
      'Crawls the web for use cases such as training foundation AI models or improving products by indexing content directly.',
    robots: 'Meta says to add a Disallow for the crawler to block it.',
    core: true,
    docs: META_DOCS,
  },
  {
    token: 'meta-externalfetcher',
    uaExample: 'meta-externalfetcher/1.1',
    company: 'Meta',
    purpose: 'user',
    purposeLabel: 'Fetch on user request',
    description: 'Fetches individual links at a user request, including for agentic AI features.',
    robots: 'Meta says it may bypass robots.txt because the fetch was requested by a user.',
    userInitiated: true,
    core: false,
    docs: META_DOCS,
  },
  {
    token: 'Bytespider',
    company: 'ByteDance',
    purpose: 'training',
    purposeLabel: 'Not documented by vendor',
    description:
      'A crawler that identifies itself as operated by ByteDance. We found no official ByteDance documentation describing its purpose or its robots.txt behavior.',
    robots: 'No vendor documentation found. Use a firewall rule if you need a hard block.',
    core: true,
    docs: null,
  },
];

export const CORE_BOTS = AI_BOTS.filter((b) => b.core);

export function purposeText(p: BotPurpose): string {
  return p === 'search' ? 'Search and answers' : p === 'user' ? 'Answers on user request' : 'Training';
}
